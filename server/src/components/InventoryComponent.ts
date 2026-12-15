import { Bytes } from "../../../shared/src/constants.js";
import { createItemEntityConfig } from "../entities/item-entity.js";
import { ComponentArray } from "./ComponentArray.js";
import { createItem, createItemAndEntities } from "../items.js";
import { ItemEntityComponentArray } from "./ItemEntityComponent.js";
import { getRandomPositionInEntity, TransformComponentArray } from "./TransformComponent.js";
import { addInventoryDataToPacket, getInventoryDataLength } from "../server/packet-sending.js";
import { createEntity, destroyEntity, getEntityLayer, unshelveEntity } from "../world.js";
import { registerDirtyEntity } from "../server/player-clients.js";
import { ServerComponentType } from "../../../shared/src/components.js";
import { Entity } from "../../../shared/src/entities.js";
import { CraftingRecipe } from "../../../shared/src/items/crafting-recipes.js";
import { InventoryName, Inventory, ItemType, Item, itemIsStackable, ITEM_INFO_RECORD, StackableItemInfo, getItemStackSize } from "../../../shared/src/items/items.js";
import { ItemTally2, tallyInventoryItems } from "../../../shared/src/items/ItemTally.js";
import { Packet } from "../../../shared/src/packets.js";
import { randAngle } from "../../../shared/src/utils.js";

export interface InventoryOptions {
   readonly acceptsPickedUpItems: boolean;
   readonly isDroppedOnDeath: boolean;
}

export class InventoryComponent {
   /** Stores a record of all inventories associated with the inventory component. */
   public readonly inventoryRecord: Partial<Record<InventoryName, Inventory>> = {};
   /** Stores all inventories associated with the inventory component in the order of when they were added. */
   public readonly inventories: Inventory[] = [];

   public readonly accessibleInventories: Inventory[] = [];
   /** Inventories which are dropped on death */
   public readonly droppableInventories: Inventory[] = [];

   public readonly absentItemIDs: number[] = [];
}

export const InventoryComponentArray = new ComponentArray<InventoryComponent>(ServerComponentType.inventory, true, getDataLength, addDataToPacket);
InventoryComponentArray.onRemove = onRemove;

const dropInventory = (entity: Entity, inventory: Inventory, dropRange: number): void => {
   const transformComponent = TransformComponentArray.getComponent(entity);
   for (let i = 0; i < inventory.items.length; i++) {
      const item = inventory.items[i];

      const position = getRandomPositionInEntity(transformComponent);

      const spawnOffsetMagnitude = dropRange * Math.random();
      const spawnOffsetDirection = randAngle();
      position.x += spawnOffsetMagnitude * Math.sin(spawnOffsetDirection);
      position.y += spawnOffsetMagnitude * Math.cos(spawnOffsetDirection);
      
      // @INCOMPLETE
      const entity = item.entities[0];
      unshelveEntity(entity);
   }
}

function onRemove(entity: Entity): void {
   const inventoryComponent = InventoryComponentArray.getComponent(entity);
   
   for (let i = 0; i < inventoryComponent.droppableInventories.length; i++) {
      const inventory = inventoryComponent.droppableInventories[i];

      // @Incomplete: Don't use a drop range. Instead pick a random point in any of the entities hitboxes, weighted by their area.
      dropInventory(entity, inventory, 38);
   }
}

/** Creates and stores a new inventory in the component. */
export function addInventoryToInventoryComponent(inventoryComponent: InventoryComponent, inventory: Inventory, options: InventoryOptions): Inventory {
   if (inventoryComponent.inventoryRecord[inventory.name] !== undefined) {
      throw new Error(`Tried to create an inventory when an inventory by the name of '${inventory.name}' already exists.`);
   }
   
   inventoryComponent.inventoryRecord[inventory.name] = inventory;
   inventoryComponent.inventories.push(inventory);

   if (options.acceptsPickedUpItems) {
      inventoryComponent.accessibleInventories.push(inventory);
   }
   if (options.isDroppedOnDeath) {
      inventoryComponent.droppableInventories.push(inventory);
   }

   return inventory;
}

export function resizeInventory(inventoryComponent: InventoryComponent, inventoryName: InventoryName, width: number, height: number): void {
   const inventory = inventoryComponent.inventoryRecord[inventoryName];
   if (inventory === undefined) {
      throw new Error(`Could not find an inventory by the name of '${inventoryName}'.`);
   }

   inventory.width = width;
   inventory.height = height;
}

export function getInventory(inventoryComponent: InventoryComponent, inventoryName: InventoryName): Inventory {
   const inventory = inventoryComponent.inventoryRecord[inventoryName];
   if (inventory === undefined) {
      throw new Error(`Could not find an inventory by the name of '${inventoryName}'.`);
   }
   
   return inventory;
}

export function inventoryHasItemType(inventory: Inventory, itemType: ItemType): boolean {
   for (let itemSlot = 1; itemSlot <= inventory.width * inventory.height; itemSlot++) {
      const item = inventory.itemSlots[itemSlot];
      if (item !== undefined && item.type === itemType) {
         return true;
      }
   }

   return false;
}

export function getItemTypeSlot(inventory: Inventory, itemType: ItemType): number | null {
   for (let itemSlot = 1; itemSlot <= inventory.width * inventory.height; itemSlot++) {
      const item = inventory.itemSlots[itemSlot];
      if (item !== undefined && item.type === itemType) {
         return itemSlot;
      }
   }

   return null;
}

// @INCOMPLETE
/**
 * Attempts to pick up an item and add it to the inventory
 * @param itemEntity The dropped item to attempt to pick up
 * @returns Whether some non-zero amount of the item was picked up or not
 */
// export function pickupItemEntity(pickingUpEntity: Entity, itemEntity: Entity): boolean {
//    if (!itemEntityCanBePickedUp(itemEntity, pickingUpEntity)) return false;
   
//    const inventoryComponent = InventoryComponentArray.getComponent(pickingUpEntity);
//    const itemComponent = ItemEntityComponentArray.getComponent(itemEntity);

//    for (const inventory of inventoryComponent.accessibleInventories) {
//       const amountPickedUp = addItemToInventory(pickingUpEntity, inventory, itemComponent.item);
//       itemComponent.item.count -= amountPickedUp;

//       // When all of the item stack is picked up, don't attempt to add to any other inventories.
//       if (itemComponent.item.count === 0) {
//          break;
//       }
//    }

//    // If all of the item was added, destroy it
//    if (itemComponent.item.count === 0) {
//       destroyEntity(itemEntity);
//       return true;
//    }

//    return false;
// }

/**
 * Adds as much of an item as possible to any/all available inventories.
 * @returns The number of items added.
 */
export function addItem(entity: Entity, inventoryComponent: InventoryComponent, item: Item): number {
   let amountAdded = 0;

   for (const inventory of inventoryComponent.accessibleInventories) {
      amountAdded += addItemToInventory(entity, inventory, item);

      if (amountAdded === item.count) {
         break;
      }
   }

   return amountAdded;
}

/**
 * Adds as much of an item as possible to a specific inventory. Any excess is destroyed.
 * @returns The number of items added to the inventory
 */
export function addItemToInventory(entity: Entity, inventory: Inventory, item: Item): number {
   let remainingAmountToAdd = item.count;
   let amountAdded = 0;

   const isStackable = itemIsStackable(item.type);

   if (isStackable) {
      const stackSize = (ITEM_INFO_RECORD[item.type] as StackableItemInfo).stackSize;
      
      // If there is already an item of the same type in the inventory, add it there
      for (let i = 0; i < inventory.items.length; i++) {
         const currentItem = inventory.items[i];

         // If the item is of the same type, add it
         if (currentItem.type === item.type) {
            const maxAddAmount = Math.min(stackSize - currentItem.count, remainingAmountToAdd);
            
            currentItem.count += maxAddAmount;
            for (let i = 0; i < maxAddAmount; i++) {
               const entity = item.entities[0];
               item.entities.splice(0, 1);
               currentItem.entities.splice(0, 0, entity);
            }

            remainingAmountToAdd -= maxAddAmount;
            amountAdded += maxAddAmount;
            if (maxAddAmount > 0) {
               registerDirtyEntity(entity);
            }

            if (remainingAmountToAdd === 0) return amountAdded;
         }
      }
   }
   
   for (let itemSlot = 1; itemSlot <= inventory.width * inventory.height; itemSlot++) {
      // If the slot is empty then add the rest of the item
      if (inventory.itemSlots[itemSlot] === undefined) {
         let addAmount: number;
         if (isStackable) {
            const stackSize = (ITEM_INFO_RECORD[item.type] as StackableItemInfo).stackSize;
            addAmount = Math.min(stackSize, remainingAmountToAdd);
         } else {
            addAmount = 1;
         }

         const entities: Entity[] = [];
         for (let i = 0; i < addAmount; i++) {
            const entity = item.entities[0];
            item.entities.splice(0, 1);
            entities.splice(0, 0, entity);
         }

         const newItem = createItem(item.type, addAmount, entities);
         newItem.nickname = item.nickname;
         newItem.namer = item.namer;
         inventory.addItem(newItem, itemSlot);

         amountAdded += addAmount;
         remainingAmountToAdd -= addAmount;
         if (remainingAmountToAdd === 0) {
            break;
         }
      }
   }

   if (amountAdded > 0) {
      registerDirtyEntity(entity);
   }
   return amountAdded;
}

/**
 * Attempts to add a certain amount of an item to a specific item slot in an inventory.
 * @param inventoryName The name of the inventory to add the item to.
 * @param itemType The type of the item.
 * @param amount The amount of item to attempt to add.
 * @returns The number of items added to the item slot.
 */
export function addItemToSlot(entity: Entity, inventoryComponent: InventoryComponent, inventoryName: InventoryName, itemSlot: number, item: Item, amount: number): number {
   const inventory = getInventory(inventoryComponent, inventoryName);
   
   if (itemSlot < 1 || itemSlot > inventory.width * inventory.height) {
      console.warn("Added item to out-of-bounds slot!");
   }

   let amountAdded: number;

   const existingItem = inventory.itemSlots[itemSlot];
   if (existingItem !== undefined) {
      if (existingItem.type !== item.type) {
         // Items are of different types, so none can be added
         return 0;
      }

      // If the item is stackable, add as many as the stack size of the item would allow
      if (itemIsStackable(item.type)) {
         const stackSize = (ITEM_INFO_RECORD[item.type] as StackableItemInfo).stackSize;
         
         amountAdded = Math.min(amount, stackSize - existingItem.count);
         existingItem.count += amountAdded;
         registerDirtyEntity(entity);
      } else {
         // Unstackable items cannot be stacked (crazy right), so no more can be added
         return 0;
      }
   } else {
      amountAdded = amount;
      const newItem = createItemAndEntities(item.type, item.count);
      newItem.nickname = item.nickname;
      newItem.namer = item.namer;

      inventory.addItem(newItem, itemSlot);
      registerDirtyEntity(entity);
   }

   return amountAdded;
}

/**
 * Attempts to consume a certain amount of an item type from an inventory.
 * @returns The number of items consumed from the inventory.
*/
export function consumeItemTypeFromInventory(entity: Entity, inventoryComponent: InventoryComponent, inventoryName: InventoryName, itemType: ItemType, amount: number): number {
   const inventory = getInventory(inventoryComponent, inventoryName);
   
   let remainingAmountToConsume = amount;
   let totalAmountConsumed = 0;
   for (let itemSlot = 1; itemSlot <= inventory.width * inventory.height; itemSlot++) {
      const item = inventory.itemSlots[itemSlot];
      if (item === undefined || item.type !== itemType) continue;

      const amountConsumed = Math.min(remainingAmountToConsume, item.count);

      item.count -= amountConsumed;
      remainingAmountToConsume -= amountConsumed;
      totalAmountConsumed += amountConsumed;

      if (item.count === 0) {
         inventory.removeItem(itemSlot);
         registerDirtyEntity(entity);
      }
   }

   return totalAmountConsumed;
}

export function consumeItemType(entity: Entity, inventoryComponent: InventoryComponent, itemType: ItemType, amount: number) {
   let amountRemainingToConsume = amount;

   for (let i = 0; i < inventoryComponent.inventories.length && amountRemainingToConsume > 0; i++) {
      const inventory = inventoryComponent.inventories[i];
      amountRemainingToConsume -= consumeItemTypeFromInventory(entity, inventoryComponent, inventory.name, itemType, amountRemainingToConsume);
   }
}

const getItemSlotRemainingSpace = (itemType: ItemType, item: Item | undefined): number => {
   if (item === undefined) {
      return itemIsStackable(itemType) ? (ITEM_INFO_RECORD[itemType] as StackableItemInfo).stackSize : 1;
   }

   return itemIsStackable(itemType) ? (ITEM_INFO_RECORD[itemType] as StackableItemInfo).stackSize - item.count : 0;
}

export function transferItem(srcEntity: Entity, srcInventory: Inventory, destEntity: Entity, destInventory: Inventory, srcItemSlot: number, amount?: number): void {
   const item = srcInventory.itemSlots[srcItemSlot];
   if (item === undefined) return;

   let remainingTransferAmount = Math.min(amount || item.count, item.count);
   
   for (let itemSlot = 1; itemSlot <= destInventory.width * destInventory.height; itemSlot++) {
      let destItem = destInventory.itemSlots[itemSlot];

      const availableSpace = getItemSlotRemainingSpace(item.type, destItem);
      if (availableSpace > 0) {
         const transferAmount = Math.min(availableSpace, remainingTransferAmount);
         
         if (destItem === undefined) {
            destItem = createItem(item.type, 0, []);
            destInventory.addItem(destItem, itemSlot);
         }
         
         destItem.count += transferAmount;
         item.count -= transferAmount;
         remainingTransferAmount -= transferAmount;
         for (let i = 0; i < transferAmount; i++) {
            const entity = item.entities[0];
            item.entities.splice(0, 1);
            destItem!.entities.splice(0, 0, entity);
         }

         registerDirtyEntity(srcEntity);
         registerDirtyEntity(destEntity);

         if (item.count === 0) {
            srcInventory.removeItem(srcItemSlot);
         }

         if (remainingTransferAmount === 0) {
            return;
         }
      }
   }
}

/**
 * @returns The amount of items consumed
 */
export function consumeItemFromSlot(entity: Entity, inventory: Inventory, itemSlot: number, amount: number): number {
   const item = inventory.itemSlots[itemSlot];
   if (item === undefined) return 0;

   for (let i = 0; i < Math.min(amount, item.count); i++) {
   }
   item.count -= amount;
   registerDirtyEntity(entity);

   // If all items have been removed, delete that item
   if (item.count <= 0) {
      inventory.removeItem(itemSlot);
      // As the item count is 0 or negative, we add instead of subtract
      return amount + item.count;
   }

   // If there are still items remaining, then the full amount has been consumed
   return amount;
}

/**
 * @returns True if the inventory has no item slots available, false if there is at least one
 */
export function inventoryIsFull(inventory: Inventory): boolean {
   return inventory.items.length === inventory.width * inventory.height;
}

export function findInventoryContainingItem(inventoryComponent: InventoryComponent, item: Item): Inventory | null {
   for (const inventory of inventoryComponent.inventories) {
      for (let i = 0; i < inventory.items.length; i++) {
         const currentItem = inventory.items[i];

         if (currentItem === item) {
            return inventory;
         }
      }
   }

   return null;
}

/** Returns 0 if there are no occupied slots. */
export function getFirstOccupiedItemSlotInInventory(inventory: Inventory): number {
   for (let itemSlot = 1; itemSlot <= inventory.width * inventory.height; itemSlot++) {
      if (inventory.itemSlots.hasOwnProperty(itemSlot)) {
         return itemSlot;
      }
   }
   
   return 0;
}

export function countItemType(inventoryComponent: InventoryComponent, itemType: ItemType): number {
   let count = 0;
   
   for (let i = 0; i < inventoryComponent.inventories.length; i++) {
      const inventory = inventoryComponent.inventories[i];

      for (let i = 0; i < inventory.items.length; i++) {
         const item = inventory.items[i];

         if (item.type === itemType) {
            count += item.count;
         }
      }
   }

   return count;
}

export function createInventoryComponentTally(inventoryComponent: InventoryComponent): ItemTally2 {
   const tally = new ItemTally2();
   
   for (let i = 0; i < inventoryComponent.inventories.length; i++) {
      const inventory = inventoryComponent.inventories[i];
      tallyInventoryItems(tally, inventory);
   }

   return tally;
}

export function inventoryHasSpaceForItem(inventory: Inventory, itemType: ItemType, amount: number): boolean {
   for (let itemSlot = 1; itemSlot <= inventory.width * inventory.height; itemSlot++) {
      const item = inventory.itemSlots[itemSlot];
      if (item === undefined) {
         return true;
      }

      if (item.type === itemType && itemIsStackable(itemType) && item.count + amount <= getItemStackSize(item.type)) {
         return true;
      }
   }

   return false;
}

export function inventoryComponentCanAffordRecipe(inventoryComponent: InventoryComponent, recipe: CraftingRecipe, outputInventoryName: InventoryName): boolean {
   const outputInventory = getInventory(inventoryComponent, outputInventoryName);
   if (!inventoryHasSpaceForItem(outputInventory, recipe.product, recipe.yield)) {
      return false;
   }

   const inventoryComponentTally = createInventoryComponentTally(inventoryComponent);
   return inventoryComponentTally.fullyCoversOtherTally(recipe.ingredients);
}

export function craftRecipe(entity: Entity, inventoryComponent: InventoryComponent, recipe: CraftingRecipe, outputInventoryName: InventoryName): void {
   // Consume ingredients
   for (const tallyEntry of recipe.ingredients.getEntries()) {
      const ingredientType = tallyEntry.itemType;
      const ingredientCount = tallyEntry.count;
      
      for (let remainingAmountToConsume = ingredientCount, i = 0; remainingAmountToConsume > 0 && i < inventoryComponent.inventories.length; i++) {
         const inventory = inventoryComponent.inventories[i];
         remainingAmountToConsume -= consumeItemTypeFromInventory(entity, inventoryComponent, inventory.name, ingredientType, ingredientCount);
      }
   }

   // Add product to output inventory
   const outputInventory = getInventory(inventoryComponent, outputInventoryName);
   addItemToInventory(entity, outputInventory, createItemAndEntities(recipe.product, recipe.yield));
}

function getDataLength(entity: Entity): number {
   const inventoryComponent = InventoryComponentArray.getComponent(entity);

   let lengthBytes = Bytes.Float32;
   for (let i = 0; i < inventoryComponent.inventories.length; i++) {
      const inventory = inventoryComponent.inventories[i];
      lengthBytes += getInventoryDataLength(inventory);
   }

   return lengthBytes;
}

function addDataToPacket(packet: Packet, entity: Entity): void {
   const inventoryComponent = InventoryComponentArray.getComponent(entity);

   packet.writeNumber(inventoryComponent.inventories.length);
   
   for (let i = 0; i < inventoryComponent.inventories.length; i++) {
      const inventory = inventoryComponent.inventories[i];
      addInventoryDataToPacket(packet, inventory);
   }
}

export function hasInventory(inventoryComponent: InventoryComponent, inventoryName: InventoryName): boolean {
   return inventoryComponent.inventoryRecord[inventoryName] !== undefined;
}

export function isRoomForItem(inventory: Inventory, item: Item): boolean {
   let remainingAmountToAdd = item.count;
   let amountAdded = 0;

   const isStackable = itemIsStackable(item.type);

   if (isStackable) {
      const stackSize = (ITEM_INFO_RECORD[item.type] as StackableItemInfo).stackSize;
      
      // If there is already an item of the same type in the inventory, add it there
      for (let i = 0; i < inventory.items.length; i++) {
         const currentItem = inventory.items[i];

         // If the item is of the same type, add it
         if (currentItem.type === item.type) {
            const maxAddAmount = Math.min(stackSize - currentItem.count, remainingAmountToAdd);
            
            remainingAmountToAdd -= maxAddAmount;
            amountAdded += maxAddAmount;

            if (remainingAmountToAdd === 0) {
               return true;
            }
         }
      }
   }
   
   for (let itemSlot = 1; itemSlot <= inventory.width * inventory.height; itemSlot++) {
      // If the slot is empty then add the rest of the item
      if (inventory.itemSlots[itemSlot] === undefined) {
         let addAmount: number;
         if (isStackable) {
            const stackSize = (ITEM_INFO_RECORD[item.type] as StackableItemInfo).stackSize;
            addAmount = Math.min(stackSize, remainingAmountToAdd);
         } else {
            addAmount = 1;
         }

         amountAdded += addAmount;
         remainingAmountToAdd -= addAmount;
         if (remainingAmountToAdd === 0) {
            return true;
         }
      }
   }

   return false;
}