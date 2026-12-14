import { ServerComponentType } from "../../../shared/src/components.js";
import { Entity } from "../../../shared/src/entities.js";
import { getStringLengthBytes, Packet } from "../../../shared/src/packets.js";
import { ComponentArray } from "./ComponentArray.js";

export class FloorSignComponent {
   public message = "";
}

export const FloorSignComponentArray = new ComponentArray<FloorSignComponent>(ServerComponentType.floorSign, true, getDataLength, addDataToPacket);

function getDataLength(entity: Entity): number {
   const floorSignComponent = FloorSignComponentArray.getComponent(entity);
   return getStringLengthBytes(floorSignComponent.message);
}

function addDataToPacket(packet: Packet, entity: Entity): void {
   const floorSignComponent = FloorSignComponentArray.getComponent(entity);
   packet.writeString(floorSignComponent.message);
}