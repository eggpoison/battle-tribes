import { ServerComponentType } from "../../../../../shared/src/components";
import ServerComponentArray from "../ServerComponentArray";
import { EntityRenderObject } from "../../EntityRenderObject";
import TexturedRenderPart from "../../render-parts/TexturedRenderPart";
import { EntityComponentData } from "../../world";
import { getTransformComponentData } from "../component-types";
import { registerServerComponentArray } from "../component-registry";
import { TextureIndex } from "../../../texture-index";

export interface BranchComponentData {}

export interface BranchComponent {}

declare module "../component-registry" {
   interface ServerComponentRegistry extends RegisterServerComponent<ServerComponentType.branch, typeof BranchComponentArray> {}
}

export const BranchComponentArray = registerServerComponentArray(
   ServerComponentType.branch,
   new ServerComponentArray(true, createComponent, getMaxRenderParts, decodeData)
);
BranchComponentArray.populateIntermediateInfo = populateIntermediateInfo;

function decodeData(): BranchComponentData {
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
      TextureIndex.entities_branch_branch1
   );
   renderObject.attachRenderPart(renderPart);
}

function createComponent(): BranchComponent {
   return {};
}

function getMaxRenderParts(): number {
   return 1;
}