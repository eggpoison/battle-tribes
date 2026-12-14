import { createCircularBox, HitboxCollisionType } from "../../../../shared/src/boxes.js";
import { CollisionBit, DEFAULT_COLLISION_MASK } from "../../../../shared/src/collision.js";
import { EntityType } from "../../../../shared/src/entities.js";
import { ItemType } from "../../../../shared/src/items/items.js";
import { StatusEffect } from "../../../../shared/src/status-effects.js";
import { randInt } from "../../../../shared/src/utils.js";
import { EntityConfig } from "../../components.js";
import { HealthComponent } from "../../components/HealthComponent.js";
import { LootComponent, registerEntityLootOnDeath } from "../../components/LootComponent.js";
import { PalmTreeComponent } from "../../components/PalmTreeComponent.js";
import { StatusEffectComponent } from "../../components/StatusEffectComponent.js";
import { addHitboxToTransformComponent, TransformComponent } from "../../components/TransformComponent.js";
import { createHitbox, setHitboxIsStatic } from "../../hitboxes.js";

registerEntityLootOnDeath(EntityType.palmTree, {
   itemType: ItemType.wood,
   getAmount: () => randInt(3, 5)
});

export function createPalmTreeConfig(x: number, y: number, angle: number): EntityConfig {
   const transformComponent = new TransformComponent();

   const hitbox = createHitbox(transformComponent, null, createCircularBox(x, y, 0, 0, angle, 58), 2, HitboxCollisionType.soft, CollisionBit.default, DEFAULT_COLLISION_MASK);
   setHitboxIsStatic(hitbox);
   addHitboxToTransformComponent(transformComponent, hitbox);

   const statusEffectComponent = new StatusEffectComponent(StatusEffect.bleeding);

   const healthComponent = new HealthComponent(20);

   const lootComponent = new LootComponent();
   
   const palmTreeComponent = new PalmTreeComponent();
   
   return {
      entityType: EntityType.palmTree,
      components: [
         transformComponent,
         statusEffectComponent,
         healthComponent,
         lootComponent,
         palmTreeComponent
      ],
      lights: []
   };
}