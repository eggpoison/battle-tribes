import { ServerComponentType } from "../../../shared/src/components.js";
import { Bytes } from "../../../shared/src/constants.js";
import { Entity } from "../../../shared/src/entities.js";
import { Packet } from "../../../shared/src/packets.js";
import { randInt } from "../../../shared/src/utils.js";
import { ComponentArray } from "./ComponentArray.js";

export class MossComponent {
   public readonly size = randInt(0, 2);
   public readonly colour: number;

   constructor(size: number, colour: number) {
      this.size = size;
      this.colour = colour;
   }
}

export const MossComponentArray = new ComponentArray<MossComponent>(ServerComponentType.moss, true, getDataLength, addDataToPacket);

function getDataLength(): number {
   return 2 * Bytes.Float32;
}

function addDataToPacket(packet: Packet, entity: Entity): void {
   const mossComponent = MossComponentArray.getComponent(entity);
   packet.writeNumber(mossComponent.size);
   packet.writeNumber(mossComponent.colour);
}