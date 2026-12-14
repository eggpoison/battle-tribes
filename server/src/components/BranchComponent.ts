import { ServerComponentType } from "../../../shared/src/components.js";
import { ComponentArray } from "./ComponentArray.js";

// @Cleanup: useless component?

export class BranchComponent {}

export const BranchComponentArray = new ComponentArray<BranchComponent>(ServerComponentType.branch, true, getDataLength, addDataToPacket);

function getDataLength(): number {
   return 0;
}

function addDataToPacket(): void {}