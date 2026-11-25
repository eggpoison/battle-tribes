import { ServerComponentType } from "../../../../../shared/src/components";
import ServerComponentArray from "../ServerComponentArray";
import { registerServerComponentArray } from "../component-registry";

export interface EdibleComponentData {}

export interface EdibleComponent {}

declare module "../component-registry" {
   interface ServerComponentRegistry extends RegisterServerComponent<ServerComponentType.edible, typeof EdibleComponentArray> {}
}

export const EdibleComponentArray = registerServerComponentArray(
   ServerComponentType.edible,
   new ServerComponentArray(true, createComponent, getMaxRenderParts, decodeData)
);

function decodeData(): EdibleComponentData {
   return {};
}

function createComponent(): EdibleComponentData {
   return {};
}

function getMaxRenderParts(): number {
   return 0;
}