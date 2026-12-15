import { ServerComponentType } from "../../../shared/src/components.js";
import { Bytes } from "../../../shared/src/constants.js";
import { Entity } from "../../../shared/src/entities.js";
import { Packet } from "../../../shared/src/packets.js";
import { randInt } from "../../../shared/src/utils.js";
import { ComponentArray } from "./ComponentArray.js";

export class StickComponent {
   public readonly type = randInt(0, 2);
}

export const StickComponentArray = new ComponentArray<StickComponent>(ServerComponentType.stick, true, getDataLength, addDataToPacket);

function getDataLength(): number {
   return Bytes.Float32;
}

function addDataToPacket(packet: Packet, entity: Entity): void {
   const stickComponent = StickComponentArray.getComponent(entity);
   packet.writeNumber(stickComponent.type);
}