import { ServerComponentType } from "../../../../../shared/src/components";
import ServerComponentArray from "../ServerComponentArray";
import { EntityRenderObject } from "../../EntityRenderObject";
import TexturedRenderPart from "../../render-parts/TexturedRenderPart";
import { EntityComponentData } from "../../world";
import { getEntityServerComponentTypes, getServerComponentData, getTransformComponentData } from "../component-types";
import { registerServerComponentArray } from "../component-registry";
import { TextureIndex } from "../../../texture-index";
import { PacketReader } from "../../../../../shared/src/packets";

export interface StickComponentData {
   readonly type: number;
}

export interface StickComponent {}

declare module "../component-registry" {
   interface ServerComponentRegistry extends RegisterServerComponent<ServerComponentType.stick, typeof StickComponentArray> {}
}

export const StickComponentArray = registerServerComponentArray(
   ServerComponentType.stick,
   new ServerComponentArray(true, createComponent, getMaxRenderParts, decodeData)
);
StickComponentArray.populateIntermediateInfo = populateIntermediateInfo;

function decodeData(reader: PacketReader): StickComponentData {
   const type = reader.readNumber();
   return {
      type: type
   };
}

function populateIntermediateInfo(renderObject: EntityRenderObject, entityComponentData: EntityComponentData): void {
   const transformComponentData = getTransformComponentData(entityComponentData.serverComponentData);
   const hitbox = transformComponentData.hitboxes[0];
   
   const serverComponentTypes = getEntityServerComponentTypes(entityComponentData.entityType);
   const stickComponentData = getServerComponentData(entityComponentData.serverComponentData, serverComponentTypes, ServerComponentType.stick);

   const renderPart = new TexturedRenderPart(
      hitbox,
      0,
      0,
      0, 0,
      TextureIndex.entities_stick_stick1 + stickComponentData.type
   );
   renderObject.attachRenderPart(renderPart);
}

function createComponent(): StickComponent {
   return {};
}

function getMaxRenderParts(): number {
   return 1;
}