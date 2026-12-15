import { ServerComponentType } from "../../../shared/src/components.js";
import { Entity } from "../../../shared/src/entities.js";
import { Item, ItemType } from "../../../shared/src/items/items.js";
import { Packet } from "../../../shared/src/packets.js";
import { Settings } from "../../../shared/src/settings.js";
import { Bytes } from "../../../shared/src/constants.js";
import { ComponentArray } from "./ComponentArray.js";
import { destroyEntity, getEntityAgeTicks } from "../world.js";

const enum Vars {
   TICKS_TO_DESPAWN = 300 * Settings.TICK_RATE,
   THROWING_ENTITY_PICKUP_COOLDOWN_TICKS = Settings.TICK_RATE
}

export class ItemEntityComponent {
   public readonly itemType: ItemType;
   public amount: number;

   constructor(itemType: ItemType, amount: number) {
      this.itemType = itemType;
      this.amount = amount;
   }
}

export const ItemEntityComponentArray = new ComponentArray<ItemEntityComponent>(ServerComponentType.itemEntity, true, getDataLength, addDataToPacket);
ItemEntityComponentArray.onTick = {
   tickInterval: 1,
   func: onTick
};

function onTick(itemEntity: Entity): void {
   // @HACK: this is shit for gameplay. disallows storerooms and stuff. instead probably make items decompose if left in poor conditions.
   if (getEntityAgeTicks(itemEntity) >= Vars.TICKS_TO_DESPAWN) {
      destroyEntity(itemEntity);
   }
}

function getDataLength(): number {
   return Bytes.Float32;
}

function addDataToPacket(packet: Packet, entity: Entity): void {
   const itemComponent = ItemEntityComponentArray.getComponent(entity);
   packet.writeNumber(itemComponent.itemType);
}