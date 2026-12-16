import { Entity } from "../../../../shared/src/entities";
import { Hitbox } from "../hitboxes";
import ColouredRenderPart from "./ColouredRenderPart";
import RenderAttachPoint from "./RenderAttachPoint";
import TexturedRenderPart from "./TexturedRenderPart";

export type VisualRenderPart = ColouredRenderPart | TexturedRenderPart;
export type RenderPart = VisualRenderPart | RenderAttachPoint;

// @HACK: changing this from Hitbox to HitboxReference.
export type RenderPartParent = Hitbox | RenderPart;

export function renderPartIsTextured(renderPart: RenderPart): renderPart is TexturedRenderPart {
   return (renderPart as Partial<TexturedRenderPart>).textureIndex !== undefined;
}

export function thingIsVisualRenderPart(thing: Readonly<RenderPart>): thing is VisualRenderPart {
   return (thing as Partial<VisualRenderPart>).tintR !== undefined;
}

export function renderParentIsHitbox(parent: RenderPartParent): parent is Hitbox {
   return (parent as Partial<Hitbox>).mass !== undefined;
}

// @HACK
export function getRenderPartEntity(renderPart: RenderPart): Entity {
   let parent = renderPart.parent;
   while (!renderParentIsHitbox(parent)) {
      parent = parent.parent;
   }
   return parent.entity;
}