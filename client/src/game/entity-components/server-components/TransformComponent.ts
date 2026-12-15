import { _bounds, calculateBoxBounds, updateBox } from "../../../../../shared/src/boxes";
import { Entity, EntityType } from "../../../../../shared/src/entities";
import { _point, assert, customTickIntervalHasPassed, getAngleDiff, lerp, Point, randAngle, randInt } from "../../../../../shared/src/utils";
import { getEntityCollisionGroup } from "../../../../../shared/src/collision-groups";
import { Settings } from "../../../../../shared/src/settings";
import { PacketReader } from "../../../../../shared/src/packets";
import { TILE_PHYSICS_INFO_RECORD, TileType } from "../../../../../shared/src/tiles";
import { ServerComponentType } from "../../../../../shared/src/components";
import Chunk from "../../Chunk";
import { EntityComponentData, getCurrentLayer, getEntityAgeTicks, getEntityLayer, getEntityRenderObject, getEntityType, setEntityLayer, surfaceLayer, undergroundLayer } from "../../world";
import ServerComponentArray from "../ServerComponentArray";
import { playerInstance } from "../../player";
import { getDistanceFromPointToHitboxIncludingChildren, getHitboxByLocalID, getHitboxTile, getHitboxTileIndex, getHitboxTotalMassIncludingChildren, getHitboxVelocity, getRandomPositionInBox, getRootHitbox, Hitbox, hitboxIsPartOfParent, setHitboxVelocity, setHitboxVelocityX, setHitboxVelocityY, translateHitbox } from "../../hitboxes";
import Particle from "../../Particle";
import { createWaterSplashParticle } from "../../particles";
import { addTexturedParticleToBufferContainer, lowTexturedParticles, ParticleRenderLayer } from "../../rendering/webgl/particle-rendering";
import { playSoundOnHitbox } from "../../sound";
import { hitboxIsInWater, resolveWallCollisions } from "../../collision";
import { currentSnapshot } from "../../networking/snapshots";
import { gameUIState } from "../../../ui-state/game-ui-state";
import { getTransformComponentData } from "../component-types";
import Layer from "../../Layer";
import { readHitboxFromData, updateHitboxFromData, updatePlayerHitboxFromData } from "../../networking/packet-hitboxes";
import { playerIsLightspeed } from "../../event-handling";
import { registerServerComponentArray } from "../component-registry";
import { markDirtyRenderObject, markFilthyRenderObject, unmarkFilthyRenderObject } from "../../rendering/render-part-matrices";

export interface TransformComponentData {
   readonly traction: number;
   readonly hitboxes: readonly Hitbox[];
}

export interface TransformComponent {
   readonly chunks: Set<Chunk>;

   hitboxes: Hitbox[];
   readonly hitboxMap: Map<number, Hitbox>;

   readonly rootHitboxes: Hitbox[];

   boundingAreaMinX: number;
   boundingAreaMaxX: number;
   boundingAreaMinY: number;
   boundingAreaMaxY: number;

   traction: number;

   // @Garbage @Memory: used by extremely few entities.
   ignoredTileSpeedMultipliers: readonly TileType[];
}

declare module "../component-registry" {
   interface ServerComponentRegistry extends RegisterServerComponent<ServerComponentType.transform, typeof TransformComponentArray> {}
}

declare module "../component-registry" {
   
}

// We use this so that a component tries to override the empty array with the same empty
// array, instead of a different empty array which would cause garbage collection
const EMPTY_IGNORED_TILE_SPEED_MULTIPLIERS: TileType[] = [];

export function createTransformComponentData(hitboxes: Hitbox[]): TransformComponentData {
   return {
      traction: 1,
      hitboxes: hitboxes
   };
}

// @HACKK
export function resetIgnoredTileSpeedMultipliers(transformComponent: TransformComponent): void {
   transformComponent.ignoredTileSpeedMultipliers = EMPTY_IGNORED_TILE_SPEED_MULTIPLIERS;
}

const addHitbox = (transformComponent: TransformComponent, hitbox: Hitbox): void => {
   transformComponent.hitboxes.push(hitbox);
   transformComponent.hitboxMap.set(hitbox.localID, hitbox);

   if (hitbox.parent === null) {
      transformComponent.rootHitboxes.push(hitbox);
   } else {
      // @CLEANUP: completely unnecessary??
      const parent = hitbox.parent;
      updateBox(hitbox.box, parent.box);
   }
}

// @Hack this is a lil bit of a hack
export function findEntityHitbox(entity: Entity, localID: number): Hitbox | null {
   const transformComponent = TransformComponentArray.tryGetComponent(entity);
   if (transformComponent === null) {
      return null;
   }
   return getHitboxByLocalID(transformComponent.hitboxes, localID);
}
   
export function removeHitboxFromEntity(transformComponent: TransformComponent, hitbox: Hitbox, idx: number): void {
   transformComponent.hitboxes.splice(idx, 1);
   transformComponent.hitboxMap.delete(hitbox.localID);

   if (hitbox.parent === null) {
      const idx = transformComponent.rootHitboxes.indexOf(hitbox);
      assert(idx !== -1);
      transformComponent.rootHitboxes.splice(idx, 1);
   }
}

const addToChunk = (entity: Entity, chunk: Chunk, layer: Layer): void => {
   chunk.addEntity(entity);

   const chunkIndex = layer.getChunkIndex(chunk);
   const collisionGroup = getEntityCollisionGroup(getEntityType(entity));
   const collisionChunk = layer.getCollisionChunkByIndex(collisionGroup, chunkIndex);
   collisionChunk.push(entity);
}

const removeFromChunk = (entity: Entity, chunk: Chunk, layer: Layer): void => {
   chunk.removeEntity(entity);

   const chunkIndex = layer.getChunkIndex(chunk);
   const collisionGroup = getEntityCollisionGroup(getEntityType(entity));
   const collisionChunk = layer.getCollisionChunkByIndex(collisionGroup, chunkIndex);
   
   const idx = collisionChunk.indexOf(entity);
   assert(idx !== -1);
   collisionChunk.splice(idx, 1);
}

/** Recalculates which chunks the game object is contained in */
const updateContainingChunks = (transformComponent: TransformComponent, entity: Entity): void => {
   const layer = getEntityLayer(entity);
   const containingChunks = new Set<Chunk>();
   
   // Find containing chunks
   for (const hitbox of transformComponent.hitboxes) {
      calculateBoxBounds(hitbox.box);
      const minChunkX = Math.max(Math.min(Math.floor(_bounds.minX / Settings.CHUNK_UNITS), Settings.WORLD_SIZE_CHUNKS - 1), 0);
      const maxChunkX = Math.max(Math.min(Math.floor(_bounds.maxX / Settings.CHUNK_UNITS), Settings.WORLD_SIZE_CHUNKS - 1), 0);
      const minChunkY = Math.max(Math.min(Math.floor(_bounds.minY / Settings.CHUNK_UNITS), Settings.WORLD_SIZE_CHUNKS - 1), 0);
      const maxChunkY = Math.max(Math.min(Math.floor(_bounds.maxY / Settings.CHUNK_UNITS), Settings.WORLD_SIZE_CHUNKS - 1), 0);
      
      for (let chunkX = minChunkX; chunkX <= maxChunkX; chunkX++) {
         for (let chunkY = minChunkY; chunkY <= maxChunkY; chunkY++) {
            const chunk = layer.getChunk(chunkX, chunkY);
            containingChunks.add(chunk);
         }
      }
   }

   // Find all chunks which aren't present in the new chunks and remove them
   for (const chunk of transformComponent.chunks) {
      if (!containingChunks.has(chunk)) {
         removeFromChunk(entity, chunk, layer);
         transformComponent.chunks.delete(chunk);
      }
   }

   // Add all new chunks
   for (const chunk of containingChunks) {
      if (!transformComponent.chunks.has(chunk)) {
         addToChunk(entity, chunk, layer);
         transformComponent.chunks.add(chunk);
      }
   }
}

const cleanHitboxIncludingChildrenTransform = (hitbox: Hitbox): void => {
   if (hitbox.parent === null) {
      hitbox.box.angle = hitbox.box.relativeAngle;
   } else {
      updateBox(hitbox.box, hitbox.parent.box);
      // @Cleanup: maybe should be done in the updatebox function?? if it become updateHitbox??
      getHitboxVelocity(hitbox.parent);
      const parentVelocity = _point;
      // @Speed: updating the box already sets its position, so we only need to set its previousPosition.
      setHitboxVelocity(hitbox, parentVelocity.x, parentVelocity.y);
   }

   for (const childHitbox of hitbox.children) {
      cleanHitboxIncludingChildrenTransform(childHitbox);
   }

   const renderObject = getEntityRenderObject(hitbox.entity);
   markDirtyRenderObject(renderObject);
}

export function cleanEntityTransform(entity: Entity): void {
   const transformComponent = TransformComponentArray.getComponent(entity);
   
   for (const rootHitbox of transformComponent.rootHitboxes) {
      cleanHitboxIncludingChildrenTransform(rootHitbox);
   }

   transformComponent.boundingAreaMinX = Number.MAX_SAFE_INTEGER;
   transformComponent.boundingAreaMaxX = Number.MIN_SAFE_INTEGER;
   transformComponent.boundingAreaMinY = Number.MAX_SAFE_INTEGER;
   transformComponent.boundingAreaMaxY = Number.MIN_SAFE_INTEGER;

   for (const hitbox of transformComponent.hitboxes) {
      calculateBoxBounds(hitbox.box);
      const minX = _bounds.minX;
      const maxX = _bounds.maxX;
      const minY = _bounds.minY;
      const maxY = _bounds.maxY;

      // Update bounding area
      if (minX < transformComponent.boundingAreaMinX) {
         transformComponent.boundingAreaMinX = minX;
      }
      if (maxX > transformComponent.boundingAreaMaxX) {
         transformComponent.boundingAreaMaxX = maxX;
      }
      if (minY < transformComponent.boundingAreaMinY) {
         transformComponent.boundingAreaMinY = minY;
      }
      if (maxY > transformComponent.boundingAreaMaxY) {
         transformComponent.boundingAreaMaxY = maxY;
      }
   }

   updateContainingChunks(transformComponent, entity);
}

const tickHitboxAngularPhysics = (hitbox: Hitbox): void => {
   // @Cleanup useless/pointless if it doesn't get dirtied in this func?
   if (hitbox.box.relativeAngle === hitbox.previousRelativeAngle && hitbox.angularAcceleration === 0) {
      return;
   }

   // We don't use the getAngularVelocity function as that multplies it by the tps (it's the instantaneous angular velocity)
   let angularVelocityTick = getAngleDiff(hitbox.previousRelativeAngle, hitbox.box.relativeAngle);
   // @Hack??
   angularVelocityTick *= 0.98;
   
   const newRelativeAngle = hitbox.box.relativeAngle + angularVelocityTick + hitbox.angularAcceleration * Settings.DT_S * Settings.DT_S;

   hitbox.previousRelativeAngle = hitbox.box.relativeAngle;
   hitbox.box.relativeAngle = newRelativeAngle;
}

// @Cleanup: Passing in hitbox really isn't the best, ideally hitbox should self-contain all the necessary info... but is that really good? + memory efficient?
export function applyAccelerationFromGround(hitbox: Hitbox, accelerationX: number, accelerationY: number): void {
   const transformComponent = TransformComponentArray.getComponent(hitbox.entity);

   const tile = getHitboxTile(hitbox);
   const tilePhysicsInfo = TILE_PHYSICS_INFO_RECORD[tile.type];
      
   let tileMoveSpeedMultiplier = tilePhysicsInfo.moveSpeedMultiplier;
   if (transformComponent.ignoredTileSpeedMultipliers.includes(tile.type) || (tile.type === TileType.water && !hitboxIsInWater(hitbox))) {
      tileMoveSpeedMultiplier = 1;
   }
   
   // Calculate the desired velocity based on acceleration
   const friction = tilePhysicsInfo.friction;
   const desiredVelocityX = accelerationX * friction * tileMoveSpeedMultiplier;
   const desiredVelocityY = accelerationY * friction * tileMoveSpeedMultiplier;

   getHitboxVelocity(hitbox);
   const currentVelocity = _point;
   
   // Apply velocity with traction (blend towards desired velocity)
   hitbox.accelX += (desiredVelocityX - currentVelocity.x) * transformComponent.traction;
   hitbox.accelY += (desiredVelocityY - currentVelocity.y) * transformComponent.traction;
}

const applyHitboxKinematics = (hitbox: Hitbox): void => {
   if (isNaN(hitbox.box.posX) || isNaN(hitbox.box.posY)) {
      throw new Error("Position was NaN.");
   }

   const layer = getEntityLayer(hitbox.entity);
   const tileIndex = getHitboxTileIndex(hitbox);
   const tile = layer.getTile(tileIndex);

   // @Incomplete: here goes fish suit exception
   // Apply river flow to external velocity
   if (hitboxIsInWater(hitbox)) {
      const flowDirection = layer.getRiverFlowDirection(tileIndex);
      if (flowDirection > 0) {
         applyAccelerationFromGround(hitbox, 240 * Settings.DT_S * Math.sin(flowDirection - 1), 240 * Settings.DT_S * Math.cos(flowDirection - 1));
      }
   }

   const tilePhysicsInfo = TILE_PHYSICS_INFO_RECORD[tile.type];
   const tileFriction = tilePhysicsInfo.friction;

   let dx = hitbox.box.posX - hitbox.previousPosX;
   let dy = hitbox.box.posY - hitbox.previousPosY;
      
   // Air friction
   // @Bug? the tile's friction shouldn't affect air friction?
   dx *= 1 - tileFriction * Settings.DT_S * 2;
   dy *= 1 - tileFriction * Settings.DT_S * 2;

   // Ground friction
   const velocityMagnitudeSq = dx * dx + dy * dy;
   if (velocityMagnitudeSq > 0) {
      const velocityMagnitude = Math.sqrt(velocityMagnitudeSq);
      if (tileFriction * Settings.DT_S >= velocityMagnitude) {
         // Do this so that floating point demons don't make it != 0
         dx = 0;
         dy = 0;
      } else {
         const mult = tileFriction / velocityMagnitude * Settings.DT_S;
         dx -= dx * mult;
         dy -= dy * mult;
      }
   }
   
   // Verlet integration update:
   // new position = current position + (damped implicit velocity) + acceleration * (dt^2)
   const newX = hitbox.box.posX + dx + hitbox.accelX * Settings.DT_S * Settings.DT_S;
   const newY = hitbox.box.posY + dy + hitbox.accelY * Settings.DT_S * Settings.DT_S;

   hitbox.previousPosX = hitbox.box.posX;
   hitbox.previousPosY = hitbox.box.posY;

   hitbox.box.posX = newX;
   hitbox.box.posY = newY;

   hitbox.accelX = 0;
   hitbox.accelY = 0;

   // Mark entity's position as updated
   cleanEntityTransform(hitbox.entity);
}

const collideWithVerticalWorldBorder = (hitbox: Hitbox, tx: number): void => {
   const rootHitbox = getRootHitbox(hitbox);
   translateHitbox(rootHitbox, tx, 0);
   setHitboxVelocityX(rootHitbox, 0);
}

const collideWithHorizontalWorldBorder = (hitbox: Hitbox, ty: number): void => {
   const rootHitbox = getRootHitbox(hitbox);
   translateHitbox(rootHitbox, 0, ty);
   setHitboxVelocityY(rootHitbox, 0);
}

const resolveAndCleanBorderCollisions = (entity: Entity, transformComponent: TransformComponent): void => {
   const EPSILON = 0.0001;
   
   let hasCorrected = false;
   for (const hitbox of transformComponent.hitboxes) {
      calculateBoxBounds(hitbox.box);
      
      // Left border
      const minX = _bounds.minX;
      if (minX < 0) {
         collideWithVerticalWorldBorder(hitbox, -minX + EPSILON);
         hasCorrected = true;
      }

      // Right border
      const maxX = _bounds.maxX;
      if (maxX > Settings.WORLD_UNITS) {
         collideWithVerticalWorldBorder(hitbox, Settings.WORLD_UNITS - maxX - EPSILON);
         hasCorrected = true;
      }

      // Bottom border
      const minY = _bounds.minY;
      if (minY < 0) {
         hasCorrected = true;
         collideWithHorizontalWorldBorder(hitbox, -minY + EPSILON);
      }

      // Top border
      const maxY = _bounds.maxY;
      if (maxY > Settings.WORLD_UNITS) {
         hasCorrected = true;
         collideWithHorizontalWorldBorder(hitbox, Settings.WORLD_UNITS - maxY - EPSILON);
      }

      // We then need to clean the hitbox so that its children have its position updated to reflect the move
      if (hasCorrected) {
         // we gotta clean the whole transform now, not just the hitbox tree, so that the big bounds are correct
         cleanEntityTransform(entity);
      }
   }

   // If the entity is outside the world border after resolving border collisions, throw an error
   // @Robustness this should be impossible to trigger, so i can remove it and sleep peacefully
   // @CRASH if i hyperspeed into the top right
   for (const hitbox of transformComponent.hitboxes) {
      calculateBoxBounds(hitbox.box);
      if (_bounds.minX < 0 || _bounds.maxX >= Settings.WORLD_UNITS || _bounds.minY < 0 || _bounds.maxY >= Settings.WORLD_UNITS) {
         throw new Error();
      }
   }
}

// @INCOMPLETE
// const applyHitboxTethers = (hitbox: Hitbox, onlyAffectSelf: boolean): void => {
const applyHitboxTethers = (hitbox: Hitbox): void => {
   // Apply the spring physics
   for (const tether of hitbox.tethers) {
      const originBox = tether.originBox;

      const diffX = originBox.posX - hitbox.box.posX;
      const diffY = originBox.posY - hitbox.box.posY;
      const distance = Math.sqrt(diffX * diffX + diffY * diffY);
      if (distance === 0) {
         continue;
      }

      const normalisedDiffX = diffX / distance;
      const normalisedDiffY = diffY / distance;

      const displacement = distance - tether.idealDistance;
      
      // Calculate spring force
      const springForceX = normalisedDiffX * tether.springConstant * displacement;
      const springForceY = normalisedDiffY * tether.springConstant * displacement;
      
      hitbox.accelX += springForceX / hitbox.mass;
      hitbox.accelY += springForceY / hitbox.mass;
      // For ticking the player, we only want to affect the player's own tethers.
      // if (!onlyAffectSelf) {
         // @INCOMPLETE this no worky
         // originBox.acc
      // }
   }

}
const tickHitboxPhysics = (hitbox: Hitbox): void => {
   // @Hackish We don't update the player's angular physics cuz it's handled entirely by the updatePlayerRotation function.
   if (hitbox.entity !== playerInstance) {
      tickHitboxAngularPhysics(hitbox);
   }

   if (hitbox.parent === null) {
      applyHitboxKinematics(hitbox);
   }
   
   // @Incomplete
   // applyHitboxTethers(hitbox, transformComponent);

   for (const childHitbox of hitbox.children) {
      tickHitboxPhysics(childHitbox);
   }
}

export const TransformComponentArray = registerServerComponentArray(
   ServerComponentType.transform,
   new ServerComponentArray(false, createComponent, getMaxRenderParts, decodeData)
);
TransformComponentArray.onJoin = onJoin;
TransformComponentArray.onTick = onTick;
TransformComponentArray.onUpdate = onUpdate;
TransformComponentArray.onRemove = onRemove;
TransformComponentArray.updateFromData = updateFromData;
TransformComponentArray.updatePlayerFromData = updatePlayerFromData;

// @Cleanup: unused?
// const entityShouldInterpolate = (newTransformData: TransformComponentData, previousTransformData: TransformComponentData): boolean => {
//    // If any hitboxes' positions or angles have changed
//    for (const newHitbox of newTransformData.hitboxes) {
//       // Find the previous hitbox
//       // @Speed
//       let previousHitbox: Hitbox | undefined;
//       for (const hitbox of previousTransformData.hitboxes) {
//          if (hitbox.localID === newHitbox.localID) {
//             previousHitbox = hitbox;
//          }
//       }
      
//       if (previousHitbox !== undefined) {
//          if (newHitbox.box.posX !== previousHitbox.box.posX
//             || newHitbox.box.posY !== previousHitbox.box.posY
//             || newHitbox.box.angle !== previousHitbox.box.angle) {
//             return true;
//          }
//       }
//    }

//    return false;
// }

function decodeData(reader: PacketReader): TransformComponentData {
   const traction = reader.readNumber();

   const hitboxes: Hitbox[] = [];
   
   const numHitboxes = reader.readNumber();
   for (let i = 0; i < numHitboxes; i++) {
      const localID = reader.readNumber();
      const hitboxData = readHitboxFromData(reader, localID, hitboxes);
      hitboxes.push(hitboxData);
   }

   return {
      traction: traction,
      hitboxes: hitboxes
   };
}

function createComponent(entityComponentData: EntityComponentData): TransformComponent {
   const transformComponentData = getTransformComponentData(entityComponentData.serverComponentData);
   
   const hitboxes: Hitbox[] = [];
   const rootHitboxes: Hitbox[] = [];
   const hitboxMap = new Map<number, Hitbox>();
   for (const hitbox of transformComponentData.hitboxes) {
      // Set all the hitboxes' last update ticks, since they default to 0 and it has to be done here.
      hitbox.lastUpdateTicks = currentSnapshot.tick;
      
      hitboxes.push(hitbox);
      hitboxMap.set(hitbox.localID, hitbox);
      if (hitbox.parent === null) {
         rootHitboxes.push(hitbox);
      }
   }

   return {
      chunks: new Set(),
      hitboxes: hitboxes,
      hitboxMap: hitboxMap,
      rootHitboxes: rootHitboxes,
      boundingAreaMinX: Number.MAX_SAFE_INTEGER,
      boundingAreaMaxX: Number.MIN_SAFE_INTEGER,
      boundingAreaMinY: Number.MAX_SAFE_INTEGER,
      boundingAreaMaxY: Number.MIN_SAFE_INTEGER,
      traction: transformComponentData.traction,
      ignoredTileSpeedMultipliers: EMPTY_IGNORED_TILE_SPEED_MULTIPLIERS.slice()
   };
}

function getMaxRenderParts(): number {
   return 0;
}

function onJoin(entity: Entity): void {
   cleanEntityTransform(entity);
}

function onTick(entity: Entity): void {
   const transformComponent = TransformComponentArray.getComponent(entity);
   const hitbox = transformComponent.hitboxes[0];
   if (hitboxIsInWater(hitbox)) {
      getHitboxVelocity(hitbox);
      if (!_point.isZero()) {
         // Water droplet particles
         // @Hack @Cleanup: Don't hardcode fish condition
         if (customTickIntervalHasPassed(getEntityAgeTicks(entity), 0.05) && getEntityType(entity) !== EntityType.fish) {
            createWaterSplashParticle(hitbox.box.posX, hitbox.box.posY);
         }

         // Water splash particles
         // @Cleanup: Move to particles file
         if (customTickIntervalHasPassed(getEntityAgeTicks(entity), 0.15)) {
            getHitboxVelocity(hitbox);
            if (_point.isNonZero() && getEntityType(entity) !== EntityType.fish) {
               const lifetime = 2.5;

               const particle = new Particle(lifetime);
               particle.getOpacity = (): number => {
                  return lerp(0.75, 0, Math.sqrt(particle.age / lifetime));
               }
               particle.getScale = (): number => {
                  return 1 + particle.age / lifetime * 1.4;
               }

               addTexturedParticleToBufferContainer(
                  particle,
                  ParticleRenderLayer.low,
                  64, 64,
                  hitbox.box.posX, hitbox.box.posY,
                  0, 0, 
                  0, 0,
                  0,
                  randAngle(),
                  0,
                  0,
                  0,
                  8 * 1 + 5,
                  0, 0, 0
               );
               lowTexturedParticles.push(particle);

               playSoundOnHitbox("water-splash-" + randInt(1, 3) + ".mp3", 0.25, 1, entity, hitbox, false);
            }
         }
      }
   }
}

function onUpdate(entity: Entity): void {
   const transformComponent = TransformComponentArray.getComponent(entity);
   if (transformComponent.boundingAreaMinX < 0 || transformComponent.boundingAreaMaxX >= Settings.WORLD_UNITS || transformComponent.boundingAreaMinY < 0 || transformComponent.boundingAreaMaxY >= Settings.WORLD_UNITS) {
      // @BUG @HACK: This warning should not be a thing. This can occur if I mistakenly set the player spawn position to be outside of the world, then this runs on the player.
      
      console.warn("wat")
      return;
   }

   for (const child of transformComponent.hitboxes) {
      const hitbox = child;
      applyHitboxTethers(hitbox);
   }
   
   for (const rootHitbox of transformComponent.rootHitboxes) {
      tickHitboxPhysics(rootHitbox);
   }

   // @Speed: only do if the kinematics moved the entity
   cleanEntityTransform(entity);
   
   // Don't resolve wall tile collisions in lightspeed mode
   // @SPEED
   if (!(entity === playerInstance && playerIsLightspeed)) { 
      const hasMoved = resolveWallCollisions(entity);

      if (hasMoved) {
         cleanEntityTransform(entity);
      }
   }

   resolveAndCleanBorderCollisions(entity, transformComponent);

   if (transformComponent.boundingAreaMinX < 0 || transformComponent.boundingAreaMaxX >= Settings.WORLD_UNITS || transformComponent.boundingAreaMinY < 0 || transformComponent.boundingAreaMaxY >= Settings.WORLD_UNITS) {
      throw new Error();
   }
}

function onRemove(entity: Entity): void {
   const layer = getEntityLayer(entity);
   const transformComponent = TransformComponentArray.getComponent(entity);
   for (const chunk of transformComponent.chunks) {
      removeFromChunk(entity, chunk, layer);
   }

   // @SPEED only necessary for if the entity is being shelved!!
   transformComponent.chunks.clear();
}

function updateFromData(data: TransformComponentData, entity: Entity): void {
   // @SPEED: What we could do is explicitly send which hitboxes have been created, and removed, from the server. (When using carmack networking)
   
   const transformComponent = TransformComponentArray.getComponent(entity);
   
   let anyHitboxHasVelocity = false;
   
   // Update hitboxes
   for (const hitboxData of data.hitboxes) {
      let hitbox = transformComponent.hitboxMap.get(hitboxData.localID);
      if (hitbox === undefined) {
         addHitbox(transformComponent, hitboxData);
         hitbox = hitboxData;
      } else {
         updateHitboxFromData(hitbox, hitboxData);
      }

      getHitboxVelocity(hitbox);
      if (_point.isNonZero()) {
         anyHitboxHasVelocity = true;
      }
   }

   if (anyHitboxHasVelocity) {
      TransformComponentArray.activateComponent(entity);

      const renderObject = getEntityRenderObject(entity);
      markFilthyRenderObject(renderObject);
   } else if (TransformComponentArray.componentIsActive(entity)) {
      TransformComponentArray.queueComponentDeactivate(entity);

      const renderObject = getEntityRenderObject(entity);
      unmarkFilthyRenderObject(renderObject);
   }

   transformComponent.traction = data.traction;

   // Remove hitboxes which no longer exist
   for (let i = 0; i < transformComponent.hitboxes.length; i++) {
      const hitbox = transformComponent.hitboxes[i];
      if (hitbox.lastUpdateTicks !== currentSnapshot.tick) {
         // Hitbox is removed!
         removeHitboxFromEntity(transformComponent, hitbox, i);
         i--;
      }
   }

   cleanEntityTransform(entity);
}

function updatePlayerFromData(data: TransformComponentData, isInitialData: boolean): void {
   if (isInitialData) {
      updateFromData(data, playerInstance!);
      return;
   }

   // @Copynpaste
   let anyHitboxHasVelocity = false;

   const transformComponent = TransformComponentArray.getComponent(playerInstance!);
   for (const hitboxData of data.hitboxes) {
      const hitbox = transformComponent.hitboxMap.get(hitboxData.localID);
      assert(hitbox !== undefined);
      updatePlayerHitboxFromData(hitbox, hitboxData);

      // @Copynpaste
      getHitboxVelocity(hitbox);
      if (_point.isNonZero()) {
         anyHitboxHasVelocity = true;
      }
   }

   // @Copynpaste
   if (anyHitboxHasVelocity) {
      TransformComponentArray.activateComponent(playerInstance!);

      const renderObject = getEntityRenderObject(playerInstance!);
      markFilthyRenderObject(renderObject);
   } else if (TransformComponentArray.componentIsActive(playerInstance!)) {
      TransformComponentArray.queueComponentDeactivate(playerInstance!);

      const renderObject = getEntityRenderObject(playerInstance!);
      unmarkFilthyRenderObject(renderObject);
   }

   cleanEntityTransform(playerInstance!);

   let canAscendLayer = false;
   if (getCurrentLayer() === undergroundLayer) {
      const hitbox = transformComponent.hitboxes[0];
      const tileIndex = getHitboxTileIndex(hitbox);
      const tileAbove = surfaceLayer.getTile(tileIndex);
      if (tileAbove.type === TileType.dropdown) {
         canAscendLayer = true;
      }
   }
   gameUIState.setCanAscendLayer(canAscendLayer);
}

const countHitboxesIncludingChildren = (hitbox: Hitbox): number => {
   let numHitboxes = 1;
   for (const childHitbox of hitbox.children) {
      if (hitboxIsPartOfParent(childHitbox)) {
         numHitboxes += countHitboxesIncludingChildren(childHitbox);
      }
   }
   return numHitboxes;
}

const countEntityHitboxes = (transformComponent: TransformComponent): number => {
   let numHitboxes = 0;
   for (const rootHitbox of transformComponent.rootHitboxes) {
      numHitboxes += countHitboxesIncludingChildren(rootHitbox);
   } 
   return numHitboxes;
}

const getHitboxHeirarchyIndexedHitbox = (hitbox: Hitbox, i: number, hitboxIdx: number): Hitbox | number => {
   let newI = i;

   if (newI === hitboxIdx) {
      return hitbox;
   }
   
   newI++;

   for (const childHitbox of hitbox.children) {
      const result = getHitboxHeirarchyIndexedHitbox(childHitbox, newI, hitboxIdx);
      if (typeof result === "number") {
         newI = result;
      } else {
         return result;
      }
   }
   
   return newI;
}

const getEntityHeirarchyIndexedHitbox = (transformComponent: TransformComponent, i: number, hitboxIdx: number): Hitbox | number => {
   let _i = 0;

   for (const rootHitbox of transformComponent.rootHitboxes) {
      const result = getHitboxHeirarchyIndexedHitbox(rootHitbox, _i, hitboxIdx);
      if (typeof result === "number") {
         _i = result;
      } else {
         return result;
      }
   }

   throw new Error();
}

export function getRandomPositionInEntity(transformComponent: TransformComponent): Point {
   const numHitboxes = countEntityHitboxes(transformComponent);
   const hitboxIdx = Math.floor(Math.random() * numHitboxes);
   
   const hitbox = getEntityHeirarchyIndexedHitbox(transformComponent, 0, hitboxIdx);
   if (typeof hitbox === "number") {
      throw new Error();
   }
   return getRandomPositionInBox(hitbox.box);
}

export function getDistanceFromPointToEntity(x: number, y: number, entity: Entity): number {
   const transformComponent = TransformComponentArray.getComponent(entity);
   
   let minDist = Number.MAX_SAFE_INTEGER;
   for (const hitbox of transformComponent.hitboxes) {
      const dist = getDistanceFromPointToHitboxIncludingChildren(x, y, hitbox);
      if (dist < minDist) {
         minDist = dist;
      }
   }
   return minDist;
}

export function entityIsVisibleToCamera(entity: Entity): boolean {
   if (getEntityLayer(entity) === getCurrentLayer()) {
      return true;
   }

   // If on a different layer, the entity must be below a dropdown tile
   
   const transformComponent = TransformComponentArray.getComponent(entity);

   const minTileX = Math.floor(transformComponent.boundingAreaMinX / Settings.TILE_SIZE);
   const maxTileX = Math.floor(transformComponent.boundingAreaMaxX / Settings.TILE_SIZE);
   const minTileY = Math.floor(transformComponent.boundingAreaMinY / Settings.TILE_SIZE);
   const maxTileY = Math.floor(transformComponent.boundingAreaMaxY / Settings.TILE_SIZE);
   for (let tileX = minTileX; tileX <= maxTileX; tileX++) {
      for (let tileY = minTileY; tileY <= maxTileY; tileY++) {
         const tile = surfaceLayer.getTileXY(tileX, tileY);
         if (tile.type === TileType.dropdown) {
            return true;
         }
      }
   }

   return false;
}

export function changeEntityLayer(entity: Entity, newLayer: Layer): void {
   const transformComponent = TransformComponentArray.getComponent(entity);
   const previousLayer = getEntityLayer(entity);

   previousLayer.removeEntityFromRendering(entity);
   newLayer.addEntityToRendering(entity);

   // Remove from all previous chunks
   for (const chunk of transformComponent.chunks) {
      removeFromChunk(entity, chunk, previousLayer);
      transformComponent.chunks.delete(chunk);
   }

   // Add to new ones
   // @Cleanup: this logic should be in transformcomponent, perhaps there is a function which already does this...
   const minChunkX = Math.max(Math.floor(transformComponent.boundingAreaMinX / Settings.CHUNK_UNITS), 0);
   const maxChunkX = Math.min(Math.floor(transformComponent.boundingAreaMaxX / Settings.CHUNK_UNITS), Settings.WORLD_SIZE_CHUNKS - 1);
   const minChunkY = Math.max(Math.floor(transformComponent.boundingAreaMinY / Settings.CHUNK_UNITS), 0);
   const maxChunkY = Math.min(Math.floor(transformComponent.boundingAreaMaxY / Settings.CHUNK_UNITS), Settings.WORLD_SIZE_CHUNKS - 1);
   for (let chunkX = minChunkX; chunkX <= maxChunkX; chunkX++) {
      for (let chunkY = minChunkY; chunkY <= maxChunkY; chunkY++) {
         const newChunk = newLayer.getChunk(chunkX, chunkY);
         addToChunk(entity, newChunk, newLayer);
         transformComponent.chunks.add(newChunk);
      }
   }

   setEntityLayer(entity, newLayer);
}


export function calculateEntityTotalMass(transformComponent: TransformComponent): number {
   let totalMass = 0;
   for (const hitbox of transformComponent.hitboxes) {
      totalMass += getHitboxTotalMassIncludingChildren(hitbox);
   }
   return totalMass;
}

const propagateRootEntityChange = (hitbox: Hitbox, rootEntity: Entity): void => {
   hitbox.rootEntity = rootEntity;

   // const transformComponent = TransformComponentArray.getComponent(hitbox.entity);
   // transformComponent.isDirty = true;
   
   for (const childHitbox of hitbox.children) {
      propagateRootEntityChange(childHitbox, rootEntity);
   }
}

export function attachHitboxRaw(hitbox: Hitbox, parentHitbox: Hitbox): void {
   assert(hitbox.rootEntity !== parentHitbox.rootEntity);
   assert(hitbox.parent === null);
   assert(!parentHitbox.children.includes(hitbox));
   
   propagateRootEntityChange(hitbox, parentHitbox.rootEntity);
   hitbox.parent = parentHitbox;
   hitbox.parent.children.push(hitbox);
}

/** Detatches a hitbox from its parent. */
export function detachHitbox(hitbox: Hitbox): void {
   if (hitbox.parent === null) {
      return;
   }

   const idx = hitbox.parent.children.indexOf(hitbox);
   assert(idx !== -1);
   hitbox.parent.children.splice(idx, 1);
            
   hitbox.box.relativeAngle += hitbox.parent.box.angle;
   hitbox.previousRelativeAngle += hitbox.parent.box.angle;

   hitbox.parent = null;
   propagateRootEntityChange(hitbox, hitbox.entity);
}