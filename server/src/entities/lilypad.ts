import { createCircularBox, HitboxCollisionType } from "../../../shared/src/boxes.js";
import { CollisionBit, DEFAULT_COLLISION_MASK } from "../../../shared/src/collision.js";
import { EntityType } from "../../../shared/src/entities.js";
import { EntityConfig } from "../components.js";
import { addHitboxToTransformComponent, TransformComponent } from "../components/TransformComponent.js";
import { createHitbox, setHitboxIsStatic } from "../hitboxes.js";

export function createLilypadConfig(x: number, y: number, angle: number): EntityConfig {
   const transformComponent = new TransformComponent();

   const hitbox = createHitbox(transformComponent, null, createCircularBox(x, y, 0, 0, angle, 28), 0, HitboxCollisionType.soft, CollisionBit.default, DEFAULT_COLLISION_MASK);
   setHitboxIsStatic(hitbox);
   addHitboxToTransformComponent(transformComponent, hitbox);
   
   return {
      entityType: EntityType.lilypad,
      components: [
         transformComponent,
      ],
      lights: []
   };
}