import { ServerComponentType } from "../../../shared/src/components.js";
import { ComponentArray } from "./ComponentArray.js";

// @Cleanup: useless component?

export class RockComponent {}

export const RockComponentArray = new ComponentArray<RockComponent>(ServerComponentType.rock, true, getDataLength, addDataToPacket);

function getDataLength(): number {
   return 0;
}

function addDataToPacket(): void {}