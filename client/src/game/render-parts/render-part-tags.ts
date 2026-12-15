import { assert } from "../../../../shared/src/utils";
import { EntityRenderObject } from "../EntityRenderObject";
import { RenderPart } from "./render-parts";

const tagMap = new WeakMap<RenderPart, string[]>();

export function addRenderPartTag(renderPart: RenderPart, tag: string): void {
   const tags = tagMap.get(renderPart);
   if (tags !== undefined) {
      tags.push(tag);
   } else {
      tagMap.set(renderPart, [tag]);
   }
}

const getTags = (renderPart: RenderPart): string[] | undefined => {
   return tagMap.get(renderPart);
}

export function renderPartHasTag(renderPart: RenderPart, tag: string): boolean {
   const tags = tagMap.get(renderPart);
   if (tags === undefined) {
      return false;
   }

   return tags.includes(tag);
}

export function getRenderThingByTag(renderObject: EntityRenderObject, tag: string): RenderPart {
   for (const renderThing of renderObject.renderPartsByZIndex) {
      const tags = tagMap.get(renderThing);
      if (tags?.includes(tag)) {
         return renderThing;
      }
   }

   throw new Error("No render part with tag '" + tag + "' could be found.");
}

export function getRenderThingsByTag(renderObject: EntityRenderObject, tag: string, expectedAmount?: number): RenderPart[] {
   const renderThings: RenderPart[] = [];
   for (const renderThing of renderObject.renderPartsByZIndex) {
      const tags = getTags(renderThing);
      if (tags === undefined) {
         if (expectedAmount) {
            throw new Error();
         } else {
            continue;
         }
      }
      if (tags.includes(tag)) {
         renderThings.push(renderThing);
      }
   }

   if (expectedAmount !== undefined && renderThings.length !== expectedAmount) {
      throw new Error("Expected " + expectedAmount + " render parts with tag '" + tag + "' but got " + renderThings.length);
   }
   
   return renderThings;
}