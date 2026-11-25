import { ServerComponentType } from "../../../shared/dist/components.js";
import { ComponentArray } from "./ComponentArray.js";

/** Stores some intrinsic amount of consumable energy that an entity has */
export class EdibleComponent {
   public readonly energyAmount: number;
   
   constructor(energyAmount: number) {
      this.energyAmount = energyAmount;
   }
}

export const EdibleComponentArray = new ComponentArray<EdibleComponent>(ServerComponentType.edible, true, getDataLength, addDataToPacket);

function getDataLength(): number {
   return 0;
}

function addDataToPacket(): void {}