import { ServerComponentType } from "../../../shared/src/components.js";
import { Bytes } from "../../../shared/src/constants.js";
import { Entity } from "../../../shared/src/entities.js";
import { Packet } from "../../../shared/src/packets.js";
import { ComponentArray } from "./ComponentArray.js";

export class SandstoneRockComponent {
   public readonly size: number;

   constructor(size: number) {
      this.size = size;
   }
}

export const SandstoneRockComponentArray = new ComponentArray<SandstoneRockComponent>(ServerComponentType.sandstoneRock, true, getDataLength, addDataToPacket);

function getDataLength(): number {
   return Bytes.Float32;
}

function addDataToPacket(packet: Packet, entity: Entity): void {
   const sandstoneRockComponent = SandstoneRockComponentArray.getComponent(entity);
   packet.writeNumber(sandstoneRockComponent.size);
}