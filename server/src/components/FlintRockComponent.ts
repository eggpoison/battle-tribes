import { ServerComponentType } from "../../../shared/src/components.js";
import { ComponentArray } from "./ComponentArray.js";

export class FlintRockComponent {}

export const FlintRockComponentArray = new ComponentArray<FlintRockComponent>(ServerComponentType.flintRock, true, getDataLength, addDataToPacket);

function getDataLength(): number {
   return 0;
}

function addDataToPacket(): void {}