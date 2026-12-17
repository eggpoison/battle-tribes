import { ServerComponentType } from "../../../../../shared/src/components";
import ServerComponentArray from "../ServerComponentArray";
import { EntityRenderObject } from "../../EntityRenderObject";
import TexturedRenderPart from "../../render-parts/TexturedRenderPart";
import { EntityComponentData } from "../../world";
import { getTransformComponentData } from "../component-types";
import { registerServerComponentArray } from "../component-registry";
import { TextureIndex } from "../../../texture-index";

export interface FlintRockComponentData {}

export interface FlintRockComponent {}

declare module "../component-registry" {
   interface ServerComponentRegistry extends RegisterServerComponent<ServerComponentType.flintRock, typeof FlintRockComponentArray> {}
}

export const FlintRockComponentArray = registerServerComponentArray(
   ServerComponentType.flintRock,
   new ServerComponentArray(true, createComponent, getMaxRenderParts, decodeData)
);
FlintRockComponentArray.populateIntermediateInfo = populateIntermediateInfo;

function decodeData(): FlintRockComponentData {
   return {};
}

function populateIntermediateInfo(renderObject: EntityRenderObject, entityComponentData: EntityComponentData): void {
   const transformComponentData = getTransformComponentData(entityComponentData.serverComponentData);
   const hitbox = transformComponentData.hitboxes[0];

   const renderPart = new TexturedRenderPart(
      hitbox,
      0,
      0,
      0, 0,
      TextureIndex.entities_flintRock_flintRock1
   );
   renderObject.attachRenderPart(renderPart);
}

function createComponent(): FlintRockComponent {
   return {};
}

function getMaxRenderParts(): number {
   return 1;
}