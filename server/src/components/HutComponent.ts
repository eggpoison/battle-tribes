import { ServerComponentType } from "../../../shared/src/components.js";
import { Bytes } from "../../../shared/src/constants.js";
import { Entity } from "../../../shared/src/entities.js";
import { Packet } from "../../../shared/src/packets.js";
import { ComponentArray } from "./ComponentArray.js";

export class HutComponent {
   public lastDoorSwingTicks = 0;

   public hasSpawnedTribesman = false;
   public hasTribesman = false;
   public isRecalling = false;
}

export const HutComponentArray = new ComponentArray<HutComponent>(ServerComponentType.hut, true, getDataLength, addDataToPacket);

function getDataLength(): number {
   return 2 * Bytes.Float32;
}

function addDataToPacket(packet: Packet, entity: Entity): void {
   const hutComponent = HutComponentArray.getComponent(entity);
   packet.writeNumber(hutComponent.lastDoorSwingTicks);
   packet.writeBool(hutComponent.isRecalling);
}