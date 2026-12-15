import { ItemEntityComponent } from "../components/ItemEntityComponent.js";
import { EntityConfig } from "../components.js";
import { addHitboxToTransformComponent, TransformComponent } from "../components/TransformComponent.js";
import { FleshSwordItemComponent } from "../components/FleshSwordItemComponent.js";
import { AIHelperComponent } from "../components/AIHelperComponent.js";
import { createHitbox } from "../hitboxes.js";
import { createRectangularBox, HitboxCollisionType } from "../../../shared/src/boxes.js";
import { CollisionBit, DEFAULT_COLLISION_MASK } from "../../../shared/src/collision.js";
import { EntityType } from "../../../shared/src/entities.js";

const moveFunc = () => {
   throw new Error();
}

const turnFunc = () => {
   throw new Error();
}

export function createFleshSwordItemEntityConfig(x: number, y: number, angle: number): EntityConfig {
   const transformComponent = new TransformComponent();
   const hitbox = createHitbox(transformComponent, null, createRectangularBox(x, y, 0, 0, angle, 16, 16), 0.2, HitboxCollisionType.soft, CollisionBit.default, DEFAULT_COLLISION_MASK & ~CollisionBit.planterBox);
   addHitboxToTransformComponent(transformComponent, hitbox);
   
   const aiHelperComponent = new AIHelperComponent(hitbox, 250, moveFunc, turnFunc);
   
   const fleshSwordItemComponent = new FleshSwordItemComponent();
   
   return {
      entityType: EntityType.fleshSword,
      components: [
         transformComponent,
         aiHelperComponent,
         fleshSwordItemComponent
      ],
      lights: []
   };
}