import { ServerComponentType } from "../../../../../shared/src/components";
import ServerComponentArray from "../ServerComponentArray";
import { registerServerComponentArray } from "../component-registry";

export interface HungerComponentData {}

export interface HungerComponent {}

declare module "../component-registry" {
   interface ServerComponentRegistry extends RegisterServerComponent<ServerComponentType.hunger, typeof HungerComponentArray> {}
}

export const HungerComponentArray = registerServerComponentArray(
   ServerComponentType.hunger,
   new ServerComponentArray(true, createComponent, getMaxRenderParts, decodeData)
);

function decodeData(): HungerComponentData {
   return {};
}

function createComponent(): HungerComponentData {
   return {};
}

function getMaxRenderParts(): number {
   return 0;
}