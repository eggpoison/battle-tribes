import { Entity } from "../../../../shared/src/entities";
import { boxIsFlipped } from "../../../../shared/src/boxes";
import { ServerComponentType } from "../../../../shared/src/components";
import { Settings } from "../../../../shared/src/settings";
import { _point, assert, lerp, Mutable, Point, randAngle, slerp } from "../../../../shared/src/utils";
import { EntityRenderObject, recalculateRenderObjectVertexData } from "../EntityRenderObject";
import { Matrix3x2, matrixMultiplyInPlace } from "./matrices";
import { RenderPart, getRenderPartEntity, renderParentIsHitbox } from "../render-parts/render-parts";
import { renderLayerIsChunkRendered, updateChunkRenderedEntity } from "./webgl/chunked-entity-rendering";
import { entityExists, getEntities, getEntityRenderObject } from "../world";
import { getHitboxVelocity, Hitbox } from "../hitboxes";
import { TransformComponentArray } from "../entity-components/server-components/TransformComponent";
import { playerInstance } from "../player";
import { EntitySnapshot } from "../networking/snapshot-processing";
import { currentSnapshot, nextSnapshot } from "../networking/snapshots";
import { getEntityServerComponentTypes, getServerComponentData } from "../entity-components/component-types";
import { getRenderPartShakeAmount } from "../render-parts/render-part-shake-amounts";

/* ------------------------ */
/* Matrix Utility Functions */
/* ------------------------ */
// @Location should all be in the matrices file

const rotateMatrix = (matrix: Matrix3x2, rotation: number): void => {
   const sin = Math.sin(rotation);
   const cos = Math.cos(rotation);

   const negSin = -sin;

   const b00 = matrix[0];
   const b01 = matrix[1];
   const b10 = matrix[2];
   const b11 = matrix[3];
   const b20 = matrix[4];
   const b21 = matrix[5];

   matrix[0] = b00 * cos + b01 * sin;
   matrix[1] = b00 * negSin + b01 * cos;
   matrix[2] = b10 * cos + b11 * sin;
   matrix[3] = b10 * negSin + b11 * cos;
   matrix[4] = b20 * cos + b21 * sin;
   matrix[5] = b20 * negSin + b21 * cos;
}

export function getMatrixPosition(matrix: Matrix3x2): void {
   (_point as Mutable<Point>).x = matrix[4];
   (_point as Mutable<Point>).y = matrix[5];
}

export function getRenderPartRenderPosition(renderPart: RenderPart): void {
   const matrix = renderPart.modelMatrix;
   (_point as Mutable<Point>).x = matrix[4];
   (_point as Mutable<Point>).y = matrix[5];
}

const scaleMatrix = (matrix: Matrix3x2, sx: number, sy: number): void => {
   matrix[0] *= sx;
   matrix[1] *= sx;
   matrix[2] *= sy;
   matrix[3] *= sy;
   // matrix[4] *= sx;
   // matrix[5] *= sy;
}

export function translateMatrix(matrix: Matrix3x2, tx: number, ty: number): void {
   matrix[4] += tx;
   matrix[5] += ty;
}

const overrideWithRotationMatrix = (matrix: Matrix3x2, rotation: number): void => {
   const sin = Math.sin(rotation);
   const cos = Math.cos(rotation);

   matrix[0] = cos;
   matrix[1] = -sin;
   matrix[2] = sin;
   matrix[3] = cos;
   matrix[4] = 0;
   matrix[5] = 0;
}

export function markDirtyRenderObject(renderObject: EntityRenderObject): void {
   // if (renderObject.isDirty) {
   //    return;
   // }
   renderObject.isDirty = true;
   
   // if (renderObject.isClientInterp) {
   //    dirtyClientInterpEntities.push(entity);
   // } else {
   //    dirtyServerInterpEntities.push(entity);
   // }
}

export function unmarkDirtyRenderObject(renderObject: EntityRenderObject): void {
   renderObject.isDirty = false;

   // if (!renderObject.isDirty) {
   //    return;
   // }

   // // Don't need to set renderPartsAreDirty to false cuz the entity is being destroyed anyway when this is called
   
   // if (renderObject.isClientInterp) {
   //    const idx = dirtyClientInterpEntities.indexOf(entity);
   //    assert(idx !== -1);

   //    // Swap with last element then remove last element
   //    const lastEntity = dirtyClientInterpEntities[dirtyClientInterpEntities.length - 1];
   //    dirtyClientInterpEntities[idx] = lastEntity;
   //    dirtyClientInterpEntities.pop();
   // } else {
   //    const idx = dirtyServerInterpEntities.indexOf(entity);
   //    assert(idx !== -1);

   //    // Swap with last element then remove last element
   //    const lastEntity = dirtyServerInterpEntities[dirtyServerInterpEntities.length - 1];
   //    dirtyServerInterpEntities[idx] = lastEntity;
   //    dirtyServerInterpEntities.pop();
   // }
}

export function markFilthyRenderObject(renderObject: EntityRenderObject): void {
   renderObject.isDirty = true;
   renderObject.isFilthy = true;
}

export function unmarkFilthyRenderObject(renderObject: EntityRenderObject): void {
   renderObject.isDirty = false;
   renderObject.isFilthy = false;
}

const recalculateRenderPartModelMatrix = (renderPart: RenderPart): void => {
   const matrix = renderPart.modelMatrix;

   // Rotation
   overrideWithRotationMatrix(matrix, renderPart.angle);
   
   // Scale
   const scale = renderPart.scale;
   if ((renderPart.scale * renderPart.flipXMultiplier) !== 1) {
      scaleMatrix(matrix, scale * renderPart.flipXMultiplier, scale);
   }
   
   // @Speed: Can probably get rid of this flip multiplication by doing the translation before scaling
   let tx = renderPart.offsetX * renderPart.flipXMultiplier;
   let ty = renderPart.offsetY;

   // Shake
   const shakeAmount = getRenderPartShakeAmount(renderPart);
   if (shakeAmount > 0) {
      const direction = randAngle();
      tx += shakeAmount * Math.sin(direction);
      ty += shakeAmount * Math.cos(direction);
   }
   
   // Translation
   translateMatrix(matrix, tx, ty);
}

// @SPEED @GARBAGE
const getHitboxDataFromEntityData = (hitbox: Hitbox, entityData: EntitySnapshot): Hitbox => {
   const serverComponentTypes = getEntityServerComponentTypes(entityData.entityType);
   const transformComponentData = getServerComponentData(entityData.componentData, serverComponentTypes, ServerComponentType.transform);
   for (const data of transformComponentData.hitboxes) {
      if (data.localID === hitbox.localID) {
         return data;
      }
   }
   throw new Error();
}

const matrixMultiplyByInterpolatedHitbox = (hitbox: Hitbox, modelMatrix: Matrix3x2, interp: number): void => {
   const currentEntityData = currentSnapshot.entities.get(hitbox.entity);

   // If the client manually dirtied the render object, default to just calculating it
   if (currentEntityData === undefined) {
      matrixMultiplyByCalculatedHitbox(hitbox, modelMatrix, interp);
      return;
   }
   const currentHitboxData = getHitboxDataFromEntityData(hitbox, currentEntityData);

   const nextEntityData = nextSnapshot.entities.get(hitbox.entity);
   const nextHitboxData = nextEntityData !== undefined ? getHitboxDataFromEntityData(hitbox, nextEntityData) : currentHitboxData;

   // Rotation
   const angle = slerp(currentHitboxData.box.angle, nextHitboxData.box.angle, interp);
   rotateMatrix(modelMatrix, angle);
   
   // Scale
   if (boxIsFlipped(hitbox.box)) {
      scaleMatrix(modelMatrix, -1, 1);
   }
   
   // Translation
   const x = lerp(currentHitboxData.box.posX, nextHitboxData.box.posX, interp);
   const y = lerp(currentHitboxData.box.posY, nextHitboxData.box.posY, interp);
   translateMatrix(modelMatrix, x, y);
}

const matrixMultiplyByCalculatedHitbox = (hitbox: Hitbox, modelMatrix: Matrix3x2, interp: number): void => {
   // Rotation
   // we don't want the relative angular velocity here, we want to interpolate the ACTUAL angle not the local thing.
   // @HACK? doing this check cuz it doesn't make sense for the player instance to have angular velocity cuz the angle is tightly controlled.
   // @INCOMPLETE since flat out removing .previousAngle
   // const angularVelocityTick = hitbox.entity === playerInstance ? 0 : getAngleDiff(hitbox.previousAngle, hitbox.box.angle);
   const angularVelocityTick = 0;
   // @Investigate: should it multiply by DT*DT, or just DT??
   const angle = hitbox.box.angle + (angularVelocityTick + hitbox.angularAcceleration * Settings.DT_S * Settings.DT_S) * interp;
   rotateMatrix(modelMatrix, angle);
   
   // Scale
   if (boxIsFlipped(hitbox.box)) {
      scaleMatrix(modelMatrix, -1, 1);
   }

   // Translation
   getHitboxVelocity(hitbox);
   const x = hitbox.box.posX + _point.x * interp * Settings.DT_S;
   const y = hitbox.box.posY + _point.y * interp * Settings.DT_S;
   translateMatrix(modelMatrix, x, y);
}

const cleanClientInterpHitbox = (hitbox: Hitbox, clientInterp: number): void => {
   // @HAAAAACK!
   for (const childHitbox of hitbox.children) {
      const renderParts = getHitboxRenderParts(childHitbox);
      for (const renderPart of renderParts) {
         cleanClientInterpModelMatrix(renderPart, clientInterp);
      }

      cleanClientInterpHitbox(childHitbox, clientInterp);
   }
}

const cleanClientInterpModelMatrix = (renderPart: RenderPart, clientInterp: number): void => {
   recalculateRenderPartModelMatrix(renderPart);

   // @Speed: If the thing doesn't inherit its' parents rotation, undo the rotation before the matrix is applied.
   // But would be faster to branch the whole logic based on the inheritParentRotation flag, instead of cancelling out the rotation step
   // @CLEANUP: is extremely weird for this to be done here.
   if (!renderPart.inheritParentRotation) {
      let parentRotation: number;
      if (renderParentIsHitbox(renderPart.parent)) {
         parentRotation = renderPart.parent.box.angle;
      } else {
         parentRotation = renderPart.parent.angle;
      }

      rotateMatrix(renderPart.modelMatrix, -parentRotation);
   }
   
   const parent = renderPart.parent;
   if (renderParentIsHitbox(parent)) {
      matrixMultiplyByCalculatedHitbox(parent, renderPart.modelMatrix, clientInterp);
   } else {
      matrixMultiplyInPlace(parent.modelMatrix, renderPart.modelMatrix);
   }

   // @SPEEED @Cleanup
   const entity = getRenderPartEntity(renderPart);
   const renderObject = getEntityRenderObject(entity);
   if (renderLayerIsChunkRendered(renderObject.renderLayer)) {
      updateChunkRenderedEntity(entity, renderObject, renderObject.renderLayer);
   } else {
      recalculateRenderObjectVertexData(renderObject);
   }

   // @WEIRD
   renderObject.isDirty = renderObject.isFilthy;

   for (const child of renderPart.children) {
      cleanClientInterpModelMatrix(child, clientInterp);
   }

   // @HAAAACK!!! Cuz it's not just the tree of render parts that must be treversed, have to do the whole hitbox render part amalgam
   // @SPEEED This will double up with the regular render part loop egregiously.
   if (renderParentIsHitbox(parent)) {
      cleanClientInterpHitbox(parent, clientInterp);
      // console.log("is hitbox parent. num children: " + parent.children.length)
      // for (const childHitbox of parent.children) {
      //    const renderParts = getHitboxRenderParts(childHitbox);
      //    for (const renderPart of renderParts) {
      //       console.log("SPECIAL.")
      //       cleanClientInterpModelMatrix(renderPart, clientInterp);
      //    }
      // }
   }
}

const cleanServerInterpModelMatrix = (renderPart: RenderPart, serverInterp: number): void => {
   recalculateRenderPartModelMatrix(renderPart);

   // @Speed: If the thing doesn't inherit its' parents rotation, undo the rotation before the matrix is applied.
   // But would be faster to branch the whole logic based on the inheritParentRotation flag, instead of cancelling out the rotation step
   // @CLEANUP: is extremely weird for this to be done here.
   if (!renderPart.inheritParentRotation) {
      let parentRotation: number;
      if (renderParentIsHitbox(renderPart.parent)) {
         parentRotation = renderPart.parent.box.angle;
      } else {
         parentRotation = renderPart.parent.angle;
      }

      rotateMatrix(renderPart.modelMatrix, -parentRotation);
   }
   
   const parent = renderPart.parent;
   if (renderParentIsHitbox(parent)) {
      matrixMultiplyByInterpolatedHitbox(parent, renderPart.modelMatrix, serverInterp);
   } else {
      matrixMultiplyInPlace(parent.modelMatrix, renderPart.modelMatrix);
   }

   for (const child of renderPart.children) {
      cleanServerInterpModelMatrix(child, serverInterp);
   }
}

const cleanClientInterpRenderObject = (entity: Entity, renderObject: EntityRenderObject, clientInterp: number): void => {
   for (const renderPart of renderObject.rootRenderParts) {
      cleanClientInterpModelMatrix(renderPart, clientInterp);
   }

   // Update the render data
   // @Incomplete: added above as hack
   // if (renderLayerIsChunkRendered(renderObject.renderLayer)) {
   //    updateChunkRenderedEntity(entity, renderObject, renderObject.renderLayer);
   // } else {
   //    recalculateRenderObjectVertexData(renderObject);
   // }
}

const cleanServerInterpRenderObject = (entity: Entity, renderObject: EntityRenderObject, serverInterp: number): void => {
   for (const renderPart of renderObject.rootRenderParts) {
      cleanServerInterpModelMatrix(renderPart, serverInterp);
   }

   // Update the render data
   if (renderLayerIsChunkRendered(renderObject.renderLayer)) {
      updateChunkRenderedEntity(entity, renderObject, renderObject.renderLayer);
   } else {
      recalculateRenderObjectVertexData(renderObject);
   }
}

export function getClientInterpEntities(): Entity[] {
   if (playerInstance === null) {
      return [];
   }
   
   const playerTransformComponent = TransformComponentArray.getComponent(playerInstance);
   const playerHitbox = playerTransformComponent.hitboxes[0];
   const rootEntity = playerHitbox.rootEntity;

   // Find all children from the root
   const entities = [rootEntity];
   for (let i = 0; i < entities.length; i++) {
      const currentEntity = entities[0];
      
      const transformComponent = TransformComponentArray.getComponent(currentEntity);
      for (const hitbox of transformComponent.hitboxes) {
         for (const child of hitbox.children) {
            if (!entities.includes(child.entity)) {
               entities.push(child.entity);
            }
         }
      }
   }
   return entities;
}

export function updateRenderPartMatrices(clientInterp: number, serverInterp: number): void {
   // @SPEED: Right now client rendered entities get passed through twice if they're attached to a client rendered entity. (a.k.a most of em)
   
   // Find all client interp entities 
   const clientInterpEntities = getClientInterpEntities();
   for (let i = 0; i < clientInterpEntities.length; i++) {
      const entity = clientInterpEntities[i];

      const renderObject = getEntityRenderObject(entity);
      if (renderObject.isDirty) {
         cleanClientInterpRenderObject(entity, renderObject, clientInterp);
         
         // @HACK
         // renderObject.isDirty = renderObject.isFilthy;
      }
   }
   
   const entities = getEntities();
   for (let i = 0; i < entities.length; i++) {
      const entity = entities[i];
      // @Hack? I send entity data even if the entity is removed that tick, so while we have to interpolate to that deleted data, also if currentSnapshot = nextSnapshot then it sometimes tries to interpolate a deleted entity.
      // really, currentSnapshot should never equal nextSnapshot. Also maybe they should be renamed to previousSnapshot and currentSnapshot. so its less like we're peeking into the future
      if (entityExists(entity)) {
         // @SPEED
         if (!clientInterpEntities.includes(entity)) {
            // @Speed: Would be good to not have to do this at all - and then just store the render objects instead of entities!
            const renderObject = getEntityRenderObject(entity);
            if (renderObject.isDirty) {
               cleanServerInterpRenderObject(entity, renderObject, serverInterp);
               
               renderObject.isDirty = renderObject.isFilthy;
            }
         }
      }
   }
}

/* -------------------------------- */
/* Utility functions used elsewhere */
/* -------------------------------- */

export function entityUsesClientInterp(entity: Entity): boolean {
   const transformComponent = TransformComponentArray.getComponent(entity);
   
   const entityHitbox = transformComponent.hitboxes[0];
   const rootEntity = entityHitbox.rootEntity;
   return rootEntity === playerInstance;
}

// @HACK
export function getHitboxRenderPart(hitbox: Hitbox): RenderPart {
   const renderObject = getEntityRenderObject(hitbox.entity);
   
   // Find the hitbox's render part
   // @HACK @speed
   for (const renderPart of renderObject.renderPartsByZIndex) {
      if (renderPart.parent === hitbox) {
         return renderPart;
      }
   }
   assert(false);
}

// @HACKS
export function getHitboxRenderParts(hitbox: Hitbox): RenderPart[] {
   const renderObject = getEntityRenderObject(hitbox.entity);
   
   // Find the hitbox's render part
   // @HACK @speed
   const renderParts: RenderPart[] = [];
   for (const renderPart of renderObject.renderPartsByZIndex) {
      if (renderPart.parent === hitbox) {
         renderParts.push(renderPart);
      }
   }
   return renderParts;
}

export function cleanEntityRenderParts(entity: Entity, renderObject: EntityRenderObject, clientInterp: number, serverInterp: number, clientInterpEntities: Entity[]): void {
   if (clientInterpEntities.includes(entity)) {
      for (const renderPart of renderObject.rootRenderParts) {
         cleanClientInterpModelMatrix(renderPart, clientInterp);
      }
   } else {
      for (const renderPart of renderObject.rootRenderParts) {
         cleanServerInterpModelMatrix(renderPart, serverInterp);
      }
   }
}

export function cleanEntityRenderObject(entity: Entity, renderObject: EntityRenderObject, clientInterp: number, serverInterp: number, clientInterpEntities: Entity[]): void {
   if (clientInterpEntities.includes(entity)) {
      cleanClientInterpRenderObject(entity, renderObject, clientInterp);
   } else {
      cleanServerInterpRenderObject(entity, renderObject, serverInterp);
   }
}