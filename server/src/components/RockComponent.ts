import { ServerComponentType } from "../../../shared/src/components.js";
import { Bytes } from "../../../shared/src/constants.js";
import { Entity } from "../../../shared/src/entities.js";
import { Packet } from "../../../shared/src/packets.js";
import { randInt } from "../../../shared/src/utils.js";
import { ComponentArray } from "./ComponentArray.js";

export class RockComponent {
   public readonly type = randInt(0, 3);
}

export const RockComponentArray = new ComponentArray<RockComponent>(ServerComponentType.rock, true, getDataLength, addDataToPacket);

function getDataLength(): number {
   return Bytes.Float32;
}

function addDataToPacket(packet: Packet, entity: Entity): void {
   const rockComponent = RockComponentArray.getComponent(entity);
   packet.writeNumber(rockComponent.type);
}