import { Entity, EntityType } from "../../shared/src/entities.js";
import { ItemType, Item, ITEM_INFO_RECORD, getEntityItemType } from "../../shared/src/items/items.js";
import { EntityConfig } from "./components.js";
import { ItemEntityComponentArray } from "./components/ItemEntityComponent.js";
import { createItemEntityConfig } from "./entities/item-entity.js";
import { createStickConfig } from "./entities/plains/stick.js";
import { createRockConfig } from "./entities/plains/rock.js";
import { createEntity, getEntityType, surfaceLayer } from "./world.js";
import { createFlintRockConfig } from "./entities/plains/flint-rock.js";

let nextAvailableID = 0;
const getUniqueID = (): number => {
   return nextAvailableID++;
}

export function createItem(itemType: ItemType, amount: number, entities: Entity[]): Item {
   return new Item(itemType, amount, getUniqueID(), entities);
}

export function createItemAndEntities(itemType: ItemType, amount: number): Item {
   // @HACK
   const layer = surfaceLayer;
   
   const entities: Entity[] = [];
   for (let i = 0; i < amount; i++) {
      const config = createSpecificItemEntity(0, 0, 0, itemType);
      const entity = createEntity(config, layer);
      entities.push(entity);
   }

   return createItem(itemType, amount, entities);
}

export function createSpecificItemEntity(x: number, y: number, angle: number, itemType: ItemType): EntityConfig {
   const entityType = ITEM_INFO_RECORD[itemType].entityType;

   if (entityType === EntityType.itemEntity) {
      return createItemEntityConfig(x, y, angle, itemType, 1);
   } else {
      switch (entityType) {
         case EntityType.rock: return createRockConfig(x, y, angle);
         case EntityType.stick: return createStickConfig(x, y, angle);
         case EntityType.flintRock: return createFlintRockConfig(x, y, angle);
         default: throw new Error();
      }
   }
}

export function getEntityItemRepresentation(entity: Entity): { itemType: ItemType, amount: number } | null {
   const entityType = getEntityType(entity);
   if (entityType === EntityType.itemEntity) {
      const itemEntityComponent = ItemEntityComponentArray.getComponent(entity);
      return {
         itemType: itemEntityComponent.itemType,
         amount: itemEntityComponent.amount
      };
   } else {
      const itemType = getEntityItemType(entityType);
      if (itemType !== null) {
         return {
            itemType: itemType,
            amount: 1
         };
      }
      return null;
   }
}