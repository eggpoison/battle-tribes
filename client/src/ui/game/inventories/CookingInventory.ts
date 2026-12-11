import { createItemSlot, makeItemSlotInteractable, updateItemSlot } from "./ItemSlot";
import { getEntityType } from "../../../game/world";
import { CookingComponentArray } from "../../../game/entity-components/server-components/CookingComponent";
import { getInventory, InventoryComponentArray } from "../../../game/entity-components/server-components/InventoryComponent";
import { Entity, EntityType } from "../../../../../shared/src/entities";
import { COOKING_INGREDIENT_ITEM_TYPES, FUEL_SOURCE_ITEM_TYPES } from "../../../../../shared/src/items/cooking-info";
import { InventoryName } from "../../../../../shared/src/items/items";
import { assert } from "../../../../../shared/src/utils";
import { MenuInventoryElemMap } from "../../menus";

let cookingInventoryElem: HTMLElement | null = null;

export function createCookingInventoryMenu(entity: Entity): MenuInventoryElemMap {
   assert(cookingInventoryElem === null);

   const inventoryElemMap: MenuInventoryElemMap = new Map();

   const cookingComponent = CookingComponentArray.getComponent(entity);
   const inventoryComponent = InventoryComponentArray.getComponent(entity);

   const ingredientInventory = getInventory(inventoryComponent, InventoryName.ingredientInventory)!;
   const outputInventory = getInventory(inventoryComponent, InventoryName.outputInventory)!;

   const heatingBarProgress = cookingComponent.heatingProgress !== -1 ? cookingComponent.heatingProgress : 0;

   const entityType = getEntityType(entity);

   const rootElem = document.createElement("div");
   rootElem.id = "cooking-inventory";
   rootElem.className = "heating-inventory inventory menu";
   if (entityType !== EntityType.campfire) {
      rootElem.classList.add("with-fuel")
   }

   const ingredientElem = createItemSlot();
   ingredientElem.classList.add("ingredient-inventory");
   updateItemSlot(ingredientElem, ingredientInventory.getItem(1));
   makeItemSlotInteractable(ingredientElem, entity, ingredientInventory, 1, COOKING_INGREDIENT_ITEM_TYPES.includes);
   rootElem.appendChild(ingredientElem);

   inventoryElemMap.set(InventoryName.ingredientInventory, ingredientElem);

   if (entityType !== EntityType.campfire) {
      const fuelInventory = getInventory(inventoryComponent, InventoryName.fuelInventory)!;

      const fuelInventoryElem = createItemSlot();
      fuelInventoryElem.classList.add("fuel-inventory");
      updateItemSlot(fuelInventoryElem, fuelInventory.getItem(1));
      makeItemSlotInteractable(fuelInventoryElem, entity, fuelInventory, 1, FUEL_SOURCE_ITEM_TYPES.includes);
      rootElem.appendChild(fuelInventoryElem);

      inventoryElemMap.set(InventoryName.fuelInventory, fuelInventoryElem);
   }

   const outputInventoryElem = createItemSlot();
   outputInventoryElem.classList.add("output-inventory");
   updateItemSlot(outputInventoryElem, outputInventory.getItem(1));
   makeItemSlotInteractable(outputInventoryElem, entity, outputInventory, 1);
   rootElem.appendChild(outputInventoryElem);

   inventoryElemMap.set(InventoryName.outputInventory, outputInventoryElem);

   const heatingProgressBar = document.createElement("div");
   heatingProgressBar.className = "heating-progress-bar";
   rootElem.appendChild(heatingProgressBar);

   const heatingProgressBarHeat = document.createElement("div");
   heatingProgressBarHeat.className = "heating-progress-bar-heat";
   heatingProgressBarHeat.style.width = (heatingBarProgress * 4.5 * 20) + "px";
   rootElem.appendChild(heatingProgressBarHeat);

   document.body.appendChild(rootElem);
   cookingInventoryElem = rootElem;

   return inventoryElemMap;
}

export function destroyCookingInventoryMenu(): void {
   assert(cookingInventoryElem !== null);
   cookingInventoryElem.remove();
   cookingInventoryElem = null;
}