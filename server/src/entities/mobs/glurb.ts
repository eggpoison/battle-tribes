import { CircularBox } from "../../../../shared/dist/boxes.js";
import { Point, randFloat } from "../../../../shared/dist/utils.js";
import { EntityConfig, getConfigTransformComponent } from "../../components.js";
import { createGlurbHeadSegmentConfig } from "./glurb-head-segment.js";
import { createGlurbBodySegmentConfig } from "./glurb-body-segment.js";
import { createGlurbTailSegmentConfig } from "./glurb-tail-segment.js";
import { tetherHitboxes } from "../../tethers.js";
import { Hitbox } from "../../hitboxes.js";

// @Cleanup: Shouldn't be globally exported!!!!
export function tetherGlurbSegments(hitbox1: Hitbox, hitbox2: Hitbox): void {
   const tetherIdealDistance = (hitbox1.box as CircularBox).radius + (hitbox2.box as CircularBox).radius - 18;
   tetherHitboxes(hitbox1, hitbox2, tetherIdealDistance, 15, 0.5);
}

export function createGlurbConfig(x: number, y: number, angle: number, numSegments: number): readonly EntityConfig[] {
   const configs: EntityConfig[] = [];
   
   const headConfig = createGlurbHeadSegmentConfig(x, y, angle, numSegments);
   configs.push(headConfig);
   
   let lastHitbox = getConfigTransformComponent(headConfig.components).hitboxes[0];
   let currentPos = new Point(x, y);
   for (let i = 0; i < numSegments - 1; i++) {
      const newPos = currentPos.offset(30, angle + Math.PI + randFloat(-0.3, 0.3));
      currentPos.x = newPos.x;
      currentPos.y = newPos.y;
      
      let config: EntityConfig;
      if (i === numSegments - 2) {
         config = createGlurbTailSegmentConfig(currentPos.x, currentPos.y, angle);
      } else {
         config = createGlurbBodySegmentConfig(currentPos.x, currentPos.y, angle);
      }
      configs.push(config);

      const hitbox = getConfigTransformComponent(config.components).hitboxes[0];
      tetherGlurbSegments(hitbox, lastHitbox);
      lastHitbox = hitbox;
   }

   return configs;
}