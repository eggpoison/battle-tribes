import { PacketReader } from "../../../../shared/src/packets";
import { assertBoxIsCircular, assertBoxIsRectangular, Box, boxIsCircular, CircularBox, cloneBox, createCircularBox, createRectangularBox, RectangularBox, updateSideAxes } from "../../../../shared/src/boxes";
import { Entity } from "../../../../shared/src/entities";
import { assert } from "../../../../shared/src/utils";
import { currentSnapshot } from "../networking/snapshots";
import { Hitbox, HitboxTether, createHitbox, getHitboxByLocalID } from "../hitboxes";
import { findEntityHitbox } from "../entity-components/server-components/TransformComponent";
import { Bytes } from "../../../../shared/src/constants";
import { Inventory, InventoryName } from "../../../../shared/src/items/items";
import { getInventory, InventoryComponentArray } from "../entity-components/server-components/InventoryComponent";
import { playerInstance } from "../player";

const readCircularBoxFromData = (reader: PacketReader): CircularBox => {
   const x = reader.readNumber();
   const y = reader.readNumber();
   const relativeAngle = reader.readNumber();
   // @Bandwidth do we need the server to send this? Or can we infer it from the relative angle tree? This hinges on whether we can have a hitbox child exist without knowing about its parent.
   const angle = reader.readNumber();
   const offsetX = reader.readNumber();
   const offsetY = reader.readNumber();

   const absolutePivotX = reader.readNumber();
   const absolutePivotY = reader.readNumber();
   const normalisedPivotX = reader.readNumber();
   const normalisedPivotY = reader.readNumber();

   const flags = reader.readNumber();

   const radius = reader.readNumber();

   const box = createCircularBox(x, y, offsetX, offsetY, relativeAngle, radius);
   box.angle = angle;
   box.absolutePivotX = absolutePivotX;
   box.absolutePivotY = absolutePivotY;
   box.normalisedPivotX = normalisedPivotX;
   box.normalisedPivotY = normalisedPivotY;
   box.flags = flags;
   return box;
}
const padCircularBoxData = (reader: PacketReader): void => {
   reader.padOffset(10 * Bytes.Float32);
}

const readRectangularBoxFromData = (reader: PacketReader): RectangularBox => {
   const x = reader.readNumber();
   const y = reader.readNumber();
   const relativeAngle = reader.readNumber();
   // @Bandwidth do we need the server to send this? Or can we infer it from the relative angle tree? This hinges on whether we can have a hitbox child exist without knowing about its parent.
   const angle = reader.readNumber();
   const offsetX = reader.readNumber();
   const offsetY = reader.readNumber();

   const absolutePivotX = reader.readNumber();
   const absolutePivotY = reader.readNumber();
   const normalisedPivotX = reader.readNumber();
   const normalisedPivotY = reader.readNumber();

   const flags = reader.readNumber();

   const width = reader.readNumber();
   const height = reader.readNumber();

   const box = createRectangularBox(x, y, offsetX, offsetY, relativeAngle, width, height);
   box.angle = angle;
   box.absolutePivotX = absolutePivotX;
   box.absolutePivotY = absolutePivotY;
   box.normalisedPivotX = normalisedPivotX;
   box.normalisedPivotY = normalisedPivotY;
   box.flags = flags;
   return box;
}
const padRectangularBoxData = (reader: PacketReader): void => {
   reader.padOffset(11 * Bytes.Float32);
}

export function readBoxFromData(reader: PacketReader): Box {
   const isCircular = reader.readBool();
   if (isCircular) {
      return readCircularBoxFromData(reader);
   } else {
      return readRectangularBoxFromData(reader);
   }
}
export function padBoxData(reader: PacketReader): void {
   const isCircular = reader.readBool();
   if (isCircular) {
      padCircularBoxData(reader);
   } else {
      padRectangularBoxData(reader);
   }
}

export function readHitboxFromData(reader: PacketReader, localID: number, entityHitboxes: readonly Hitbox[]): Hitbox {
   const box = readBoxFromData(reader);

   const previousPosX = reader.readNumber();
   const previousPosY = reader.readNumber();
   const accelX = reader.readNumber();
   const accelY = reader.readNumber();

   const tethers: HitboxTether[] = [];
   const numTethers = reader.readNumber();
   for (let i = 0; i < numTethers; i++) {
      const originBox = readBoxFromData(reader);
      const idealDistance = reader.readNumber();
      const springConstant = reader.readNumber();
      const damping = reader.readNumber();
      const tether: HitboxTether = {
         originBox: originBox,
         idealDistance: idealDistance,
         springConstant: springConstant,
         damping: damping
      };
      tethers.push(tether);
   }
   
   const previousRelativeAngle = reader.readNumber();
   const angularAcceleration = reader.readNumber();
   
   const mass = reader.readNumber();
   const collisionBit = reader.readNumber();
   const collisionMask = reader.readNumber();
   
   const flags = reader.readNumber();

   const entity = reader.readNumber();
   const rootEntity = reader.readNumber();

   const parentEntity = reader.readNumber();
   const parentHitboxLocalID = reader.readNumber();

   let parentHitbox: Hitbox | null;
   if (parentEntity === entity) {
      parentHitbox = getHitboxByLocalID(entityHitboxes, parentHitboxLocalID);
   } else {
      parentHitbox = findEntityHitbox(parentEntity, parentHitboxLocalID);
   }

   const children: Hitbox[] = [];
   const numChildren = reader.readNumber();
   for (let i = 0; i < numChildren; i++) {
      const childEntity = reader.readNumber();
      const childLocalID = reader.readNumber();

      // @BUG: This will often find nothing for the first
      const child = findEntityHitbox(childEntity, childLocalID);
      if (child !== null) {
         children.push(child);
      }
   }

   return createHitbox(localID, entity, rootEntity, parentHitbox, children, box, previousPosX, previousPosY, accelX, accelY, tethers, previousRelativeAngle, angularAcceleration, mass, collisionBit, collisionMask, flags);
}

export function createHitboxFromData(data: Hitbox): Hitbox {
   return createHitbox(data.localID, data.entity, data.rootEntity, data.parent, data.children, cloneBox(data.box), data.previousPosX, data.previousPosY, data.accelX, data.accelY, data.tethers, data.previousRelativeAngle, data.angularAcceleration, data.mass, data.collisionBit, data.collisionMask, data.flags);
}

const updateCircularBoxFromData = (box: CircularBox, data: CircularBox): void => {
   box.posX = data.posX;
   box.posY = data.posY;
   box.relativeAngle = data.relativeAngle;
   box.angle = data.angle;
   box.offsetX = data.offsetX;
   box.offsetY = data.offsetY;
   box.absolutePivotX = data.absolutePivotX;
   box.absolutePivotY = data.absolutePivotY;
   box.normalisedPivotX = data.normalisedPivotX;
   box.normalisedPivotY = data.normalisedPivotY;
   box.flags = data.flags;
   box.radius = data.radius;
}

const updateRectangularBoxFromData = (box: RectangularBox, data: RectangularBox): void => {
   box.posX = data.posX;
   box.posY = data.posY;
   box.relativeAngle = data.relativeAngle;
   box.angle = data.angle;
   box.offsetX = data.offsetX;
   box.offsetY = data.offsetY;
   box.absolutePivotX = data.absolutePivotX;
   box.absolutePivotY = data.absolutePivotY;
   box.normalisedPivotX = data.normalisedPivotX;
   box.normalisedPivotY = data.normalisedPivotY;
   box.flags = data.flags;
   box.width = data.width;
   box.height = data.height;
   updateSideAxes(box);
}

const updateBoxFromData = (box: Box, data: Box): void => {
   if (boxIsCircular(box)) {
      assertBoxIsCircular(data);
      updateCircularBoxFromData(box, data);
   } else {
      assertBoxIsRectangular(data);
      updateRectangularBoxFromData(box, data);
   }
}

export function updateHitboxFromData(hitbox: Hitbox, data: Hitbox): void {
   // Special case: The held item displayed will be controlled client-side.
   if (entityIsClientInventoryItem(hitbox.entity)) {
      return;
   }
   
   updateBoxFromData(hitbox.box, data.box);

   hitbox.previousPosX = data.previousPosX;
   hitbox.previousPosY = data.previousPosY;
   hitbox.accelX = data.accelX;
   hitbox.accelY = data.accelY;

   // Remove all previous tethers and add new ones
   // @Speed
   hitbox.tethers.length = 0;
   for (const tether of data.tethers) {
      hitbox.tethers.push(tether);
   }

   hitbox.previousRelativeAngle = data.previousRelativeAngle;
   hitbox.angularAcceleration = data.angularAcceleration;
   
   hitbox.mass = data.mass;

   hitbox.rootEntity = data.rootEntity;

   hitbox.flags = data.flags;
   
   let parentEntity: Entity;
   let parentHitboxLocalID: number;
   if (data.parent !== null) {
      parentEntity = data.parent.entity;
      parentHitboxLocalID = data.parent.localID;
   } else {
      parentEntity = 0;
      parentHitboxLocalID = 0;
   }
   hitbox.parent = findEntityHitbox(parentEntity, parentHitboxLocalID);
   assert(hitbox.parent !== hitbox);

   // @Garbage
   hitbox.children.length = 0;
   for (const childData of data.children) {
      // @BUG: This will often find nothing for the first
      const child = findEntityHitbox(childData.entity, childData.localID);
      if (child !== null) {
         hitbox.children.push(child);
      }
   }

   hitbox.lastUpdateTicks = currentSnapshot.tick;
}

export function entityIsInventoryItem(entity: Entity, inventory: Inventory): boolean {
   for (const item of inventory.items) {
      for (const itemEntity of item.entities) {
         if (itemEntity === entity) {
            return true;
         }
      }
   }
   return false;
}

export function entityIsClientInventoryItem(entity: Entity): boolean {
   // Special case: The held item displayed will be controlled client-side.
   
   const inventoryComponent = InventoryComponentArray.getComponent(playerInstance!);
   const hotbarInventory = getInventory(inventoryComponent, InventoryName.hotbar)!;
   const offhandInventory = getInventory(inventoryComponent, InventoryName.offhand)!;
   return entityIsInventoryItem(entity, hotbarInventory) || entityIsInventoryItem(entity, offhandInventory);
}

export function updatePlayerHitboxFromData(hitbox: Hitbox, data: Hitbox): void {
   // Remove all previous tethers and add new ones
   hitbox.tethers.length = 0;
   for (const tether of data.tethers) {
      hitbox.tethers.push(tether);
   }

   hitbox.rootEntity = data.rootEntity;

   // @Copynpaste
   let parentEntity: Entity;
   let parentHitboxLocalID: number;
   if (data.parent !== null) {
      parentEntity = data.parent.entity;
      parentHitboxLocalID = data.parent.localID;
   } else {
      parentEntity = 0;
      parentHitboxLocalID = 0;
   }
   hitbox.parent = findEntityHitbox(parentEntity, parentHitboxLocalID);
   assert(hitbox.parent !== hitbox);
   
   // Add new children, remove old children, while keeping special client-side children
   for (let i = 0; i < hitbox.children.length; i++) {
      const child = hitbox.children[i];
      // Old hitbox
      if (!data.children.some(childData => childData.entity === child.entity && childData.localID === child.localID)) {
         // Special case: The held item displayed will be controlled client-side.
         if (entityIsClientInventoryItem(child.entity)) {
            continue;
         }

         console.log("REMOVE");
         hitbox.children.splice(i, 1);
         i--;
      }
   }
   for (const childData of data.children) {
      // New hitbox
      if (!hitbox.children.some(hitbox => hitbox.entity === childData.entity && hitbox.localID === childData.localID)) {
         // Special case: The held item displayed will be controlled client-side.
         if (entityIsClientInventoryItem(childData.entity)) {
            continue;
         }

         // @BUG: This will often find nothing for the first
         console.log("ADD", childData);
         const child = findEntityHitbox(childData.entity, childData.localID);
         if (child !== null) {
            hitbox.children.push(child);
         }
      }
   }

   hitbox.lastUpdateTicks = currentSnapshot.tick;
}