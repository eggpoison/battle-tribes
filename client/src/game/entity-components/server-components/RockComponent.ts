import { ServerComponentType } from "../../../../../shared/src/components";
import ServerComponentArray from "../ServerComponentArray";
import { EntityRenderObject } from "../../EntityRenderObject";
import TexturedRenderPart from "../../render-parts/TexturedRenderPart";
import { EntityComponentData } from "../../world";
import { getEntityServerComponentTypes, getServerComponentData, getTransformComponentData } from "../component-types";
import { registerServerComponentArray } from "../component-registry";
import { TextureIndex } from "../../../texture-index";
import { PacketReader } from "../../../../../shared/src/packets";

export interface RockComponentData {
   readonly type: number;
}

export interface RockComponent {}

declare module "../component-registry" {
   interface ServerComponentRegistry extends RegisterServerComponent<ServerComponentType.rock, typeof RockComponentArray> {}
}

export const RockComponentArray = registerServerComponentArray(
   ServerComponentType.rock,
   new ServerComponentArray(true, createComponent, getMaxRenderParts, decodeData)
);
RockComponentArray.populateIntermediateInfo = populateIntermediateInfo;

function decodeData(reader: PacketReader): RockComponentData {
   const type = reader.readNumber();
   return {
      type: type
   };
}

function populateIntermediateInfo(renderObject: EntityRenderObject, entityComponentData: EntityComponentData): void {
   const transformComponentData = getTransformComponentData(entityComponentData.serverComponentData);
   const hitbox = transformComponentData.hitboxes[0];

   const serverComponentTypes = getEntityServerComponentTypes(entityComponentData.entityType);
   const rockComponentData = getServerComponentData(entityComponentData.serverComponentData, serverComponentTypes, ServerComponentType.rock);

   const renderPart = new TexturedRenderPart(
      hitbox,
      0,
      0,
      0, 0,
      TextureIndex.entities_rock_rock1 + rockComponentData.type
   );
   renderObject.attachRenderPart(renderPart);
}

function createComponent(): RockComponent {
   return {};
}

function getMaxRenderParts(): number {
   return 1;
}