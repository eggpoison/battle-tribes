import { createCircularBox, HitboxCollisionType } from "../../../../shared/src/boxes.js";
import { CollisionBit, DEFAULT_COLLISION_MASK } from "../../../../shared/src/collision.js";
import { EntityType } from "../../../../shared/src/entities.js";
import { EntityConfig } from "../../components.js";
import { RockComponent } from "../../components/RockComponent.js";
import { addHitboxToTransformComponent, TransformComponent } from "../../components/TransformComponent.js";
import { createHitbox } from "../../hitboxes.js";

export function createRockConfig(x: number, y: number, angle: number): EntityConfig {
   const transformComponent = new TransformComponent();

   const hitbox = createHitbox(transformComponent, null, createCircularBox(x, y, 0, 0, angle, 16), 0.3, HitboxCollisionType.soft, CollisionBit.default, DEFAULT_COLLISION_MASK);
   addHitboxToTransformComponent(transformComponent, hitbox);
   
   const rockComponent = new RockComponent();
   
   return {
      entityType: EntityType.rock,
      components: [
         transformComponent,
         rockComponent
      ],
      lights: []
   };
}