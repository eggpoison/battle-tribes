import { EntityType } from "../../shared/dist/entities.js";
import { Inventory, InventoryName, ItemType } from "../../shared/dist/items/items.js";
import { Settings } from "../../shared/dist/settings.js";
import { TribeType } from "../../shared/src/tribes.js";
import { addInventoryToInventoryComponent, InventoryComponent } from "./components/InventoryComponent.js";
import { InventoryUseComponent } from "./components/InventoryUseComponent.js";
import { TribeComponent } from "./components/TribeComponent.js";
import { createItem } from "./items.js";

const getTribesmanHotbarSize = (entityType: EntityType): number => {
   switch (entityType) {
      case EntityType.player: return Settings.INITIAL_PLAYER_HOTBAR_SIZE;
      case EntityType.tribeWorker: return 7;
      case EntityType.tribeWarrior: return 5;
      case EntityType.cogwalker: return 5;
      case EntityType.scrappy: return 1;
      default: {
         throw new Error();
      }
   }
}

export function addHumanoidInventories(inventoryComponent: InventoryComponent, inventoryUseComponent: InventoryUseComponent, entityType: EntityType, tribeComponent: TribeComponent): void {
   // Hotbar
   const hotbarInventory = new Inventory(getTribesmanHotbarSize(entityType), 1, InventoryName.hotbar);
   addInventoryToInventoryComponent(inventoryComponent, hotbarInventory, { acceptsPickedUpItems: true, isDroppedOnDeath: true });

   // @SQUEAM
   if (entityType === EntityType.tribeWorker) {
      hotbarInventory.addItem(createItem(ItemType.wooden_bow, 1, "", ""), 1);
      hotbarInventory.addItem(createItem(ItemType.woodenArrow, 16, "", ""), 2);
   }

   inventoryUseComponent.associatedInventoryNames.push(InventoryName.hotbar);
   
   if (entityType !== EntityType.scrappy) {
      // Offhand
      const offhandInventory = new Inventory(1, 1, InventoryName.offhand);
      addInventoryToInventoryComponent(inventoryComponent, offhandInventory, { acceptsPickedUpItems: false, isDroppedOnDeath: true });
   
      inventoryUseComponent.associatedInventoryNames.push(InventoryName.offhand);
      
      // Crafting output slot
      const craftingOutputInventory = new Inventory(1, 1, InventoryName.craftingOutputSlot);
      addInventoryToInventoryComponent(inventoryComponent, craftingOutputInventory, { acceptsPickedUpItems: false, isDroppedOnDeath: true });
      
      // Held item slot
      const heldItemInventory = new Inventory(1, 1, InventoryName.heldItemSlot);
      addInventoryToInventoryComponent(inventoryComponent, heldItemInventory, { acceptsPickedUpItems: false, isDroppedOnDeath: true });
      
      // @Hack @Robustness
      const hasExtraInventories = entityType === EntityType.player || entityType === EntityType.tribeWarrior || entityType === EntityType.tribeWorker;
      if (hasExtraInventories) {
         // Armour slot
         const armourSlotInventory = new Inventory(1, 1, InventoryName.armourSlot);
         addInventoryToInventoryComponent(inventoryComponent, armourSlotInventory, { acceptsPickedUpItems: false, isDroppedOnDeath: true });
         // @SQUEAM
         if (entityType === EntityType.tribeWorker) {
            let itemType: ItemType;
            if (tribeComponent.tribe.tribeType === TribeType.frostlings) {
               itemType = Math.random() < 0.5 ? ItemType.frostArmour : ItemType.winterskinArmour;
            } else {
               itemType = Math.random() < 0.5 ? ItemType.leather_armour : ItemType.crabplateArmour;
            }
            armourSlotInventory.addItem(createItem(itemType, 1, "", ""), 1);
         }
         
         // Backpack slot
         const backpackSlotInventory = new Inventory(1, 1, InventoryName.backpackSlot);
         addInventoryToInventoryComponent(inventoryComponent, backpackSlotInventory, { acceptsPickedUpItems: false, isDroppedOnDeath: true });
         
         // Glove slot
         const gloveSlotInventory = new Inventory(1, 1, InventoryName.gloveSlot);
         addInventoryToInventoryComponent(inventoryComponent, gloveSlotInventory, { acceptsPickedUpItems: false, isDroppedOnDeath: true });
      }
      
      // Backpack
      const backpackInventory = new Inventory(1, 1, InventoryName.backpack);
      addInventoryToInventoryComponent(inventoryComponent, backpackInventory, { acceptsPickedUpItems: false, isDroppedOnDeath: true });
   }
}