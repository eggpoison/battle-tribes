import { StatusEffectComponentArray, applyStatusEffect } from "../../components/StatusEffectComponent.js";
import { TribeComponent, TribeComponentArray } from "../../components/TribeComponent.js";
import { EntityConfig } from "../../components.js";
import { canDamageEntity, HealthComponentArray } from "../../components/HealthComponent.js";
import { destroyEntity, entityExists, getEntityType } from "../../world.js";
import { addHitboxToTransformComponent, attachHitbox, TransformComponent, TransformComponentArray } from "../../components/TransformComponent.js";
import Tribe from "../../Tribe.js";
import { ProjectileComponent, ProjectileComponentArray } from "../../components/ProjectileComponent.js";
import { IceArrowComponent } from "../../components/IceArrowComponent.js";
import { createHitbox, getHitboxVelocity, Hitbox } from "../../hitboxes.js";
import { createRectangularBox, HitboxCollisionType } from "../../../../shared/dist/boxes.js";
import { CollisionBit, DEFAULT_COLLISION_MASK } from "../../../../shared/dist/collision.js";
import { Entity, EntityType } from "../../../../shared/dist/entities.js";
import { Settings } from "../../../../shared/dist/settings.js";
import { StatusEffect } from "../../../../shared/dist/status-effects.js";
import { angleToPoint } from "../../../../shared/dist/utils.js";

export function createIceArrowConfig(x: number, y: number, rotation: number, tribe: Tribe, creator: Entity): EntityConfig {
   const transformComponent = new TransformComponent();

   transformComponent.isAffectedByGroundFriction = false;

   const hitbox = createHitbox(transformComponent, null, createRectangularBox(x, y, 0, 0, rotation, 20, 56), 0.25, HitboxCollisionType.soft, CollisionBit.default, DEFAULT_COLLISION_MASK);
   addHitboxToTransformComponent(transformComponent, hitbox);
   
   const tribeComponent = new TribeComponent(tribe);
   
   const projectileComponent = new ProjectileComponent(creator);

   const iceArrowComponent = new IceArrowComponent();
   
   return {
      entityType: EntityType.iceArrow,
      components: [
         transformComponent,
         tribeComponent,
         projectileComponent,
         iceArrowComponent
      ],
      lights: []
   };
}

export function onIceArrowHitboxCollision(arrow: Entity, collidingEntity: Entity, affectedHitbox: Hitbox, collidingHitbox: Hitbox): void {
   const tribeComponent = TribeComponentArray.getComponent(arrow);
   const collidingEntityType = getEntityType(collidingEntity);

   // Collisions with embrasures are handled in the embrasures collision function
   if (collidingEntityType === EntityType.embrasure) {
      const collidingEntityTribeComponent = TribeComponentArray.getComponent(collidingEntity);
      if (tribeComponent.tribe === collidingEntityTribeComponent.tribe) {
         return;
      }
   }

   // Don't collide with anything attached to the owner
   const projectileComponent = ProjectileComponentArray.getComponent(arrow);
   if (entityExists(projectileComponent.creator)) {
      const creatorTransformComponent = TransformComponentArray.getComponent(projectileComponent.creator);
      const creatorHitbox = creatorTransformComponent.hitboxes[0];
      if (collidingHitbox.rootEntity === creatorHitbox.rootEntity) {
         return;
      }
   }

   // @Hack: do with collision bits
   // Pass over friendly spikes
   if (collidingEntityType === EntityType.floorSpikes || collidingEntityType === EntityType.wallSpikes || collidingEntityType === EntityType.floorPunjiSticks || collidingEntityType === EntityType.wallPunjiSticks) {
      const collidingEntityTribeComponent = TribeComponentArray.getComponent(collidingEntity);
      if (tribeComponent.tribe === collidingEntityTribeComponent.tribe) {
         return;
      }
   }

   if (!HealthComponentArray.hasComponent(collidingEntity)) {
      return;
   }

   // Don't collide with anything when the arrow is being carried
   // @Speed: faster to just change its collision group
   if (affectedHitbox.parent !== null) {
      return;
   }

   // Don't damage if the arrow is moving too slow
   if (getHitboxVelocity(affectedHitbox).magnitude() < 10) {
      return;
   } 

   const healthComponent = HealthComponentArray.getComponent(collidingEntity);
   const attackHash = "wooden-arrow-" + arrow;
   if (canDamageEntity(healthComponent, attackHash)) {
      if (StatusEffectComponentArray.hasComponent(collidingEntity)) {
         applyStatusEffect(collidingEntity, StatusEffect.freezing, 3 * Settings.TICK_RATE);
      }

      destroyEntity(arrow);
   }

   // When the hitbox is pushed to the point that it is no longer travelling in the direction it is facing, attach it to the colliding hitbox
   // Lodge the arrow in the entity when it's slow enough
   const arrowVelocity = getHitboxVelocity(affectedHitbox);
   if (arrowVelocity.magnitude() < 50 || arrowVelocity.calculateDotProduct(angleToPoint(affectedHitbox.box.angle)) < 0) {
      attachHitbox(affectedHitbox, collidingHitbox, false);
   }
}