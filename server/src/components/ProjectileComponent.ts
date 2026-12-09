import { ServerComponentType } from "../../../shared/dist/components.js";
import { Entity, EntityType } from "../../../shared/dist/entities.js";
import { Settings } from "../../../shared/dist/settings.js";
import { Point } from "../../../shared/dist/utils.js";
import { ComponentArray } from "./ComponentArray.js";
import { destroyEntity, getEntityAgeTicks, getEntityType } from "../world.js";
import { onWoodenArrowHitboxCollision } from "../entities/projectiles/wooden-arrow.js";
import { Hitbox } from "../hitboxes.js";
import { onIceArrowHitboxCollision } from "../entities/projectiles/ice-arrow.js";

const ARROW_WIDTH = 12;
const ARROW_HEIGHT = 64;
// @Incomplete: Use width and height from generic arrow info
const ARROW_DESTROY_DISTANCE = Math.sqrt(Math.pow(ARROW_WIDTH / 2, 2) + Math.pow(ARROW_HEIGHT, 2));

/** Add to projectiles to make them not damage their owner and be able to be blocked. */
export class ProjectileComponent {
   public readonly creator: Entity;
   public isBlocked = false;

   constructor(creator: Entity) {
      this.creator = creator;
   }
}

export const ProjectileComponentArray = new ComponentArray<ProjectileComponent>(ServerComponentType.projectile, true, getDataLength, addDataToPacket);
ProjectileComponentArray.onTick = {
   tickInterval: 1,
   func: onTick
};
ProjectileComponentArray.onHitboxCollision = onHitboxCollision;

function onTick(projectile: Entity): void {
   // @Hack
   const entityType = getEntityType(projectile);
   if (entityType !== EntityType.guardianSpikyBall && entityType !== EntityType.woodenArrow) {
      const ageTicks = getEntityAgeTicks(projectile);
      if (ageTicks >= 1.5 * Settings.TICK_RATE) {
         destroyEntity(projectile);
         return;
      }
   }

   // @Hack
   // Destroy the arrow if it reaches the border
   // @Cleanup: This should instead use the hitbox bounds of each of the hitboxes... and perhaps use an onWorldBorderCollision event??
   // const transformComponent = TransformComponentArray.getComponent(projectile);
   // if (transformComponent.position.x <= ARROW_DESTROY_DISTANCE || transformComponent.position.x >= Settings.WORLD_SIZE_TILES * Settings.TILE_SIZE - ARROW_DESTROY_DISTANCE || transformComponent.position.y <= ARROW_DESTROY_DISTANCE || transformComponent.position.y >= Settings.WORLD_SIZE_TILES * Settings.TILE_SIZE - ARROW_DESTROY_DISTANCE) {
   //    destroyEntity(projectile);
   //    return;
   // }
}

function getDataLength(): number {
   return 0;
}

function addDataToPacket(): void {}

function onHitboxCollision(hitbox: Hitbox, collidingHitbox: Hitbox, collisionPoint: Point): void {
   // @Hack
   switch (getEntityType(hitbox.entity)) {
      case EntityType.woodenArrow: {
         onWoodenArrowHitboxCollision(hitbox.entity, collidingHitbox.entity, hitbox, collidingHitbox, collisionPoint);
         break;
      }
      case EntityType.iceArrow: {
         onIceArrowHitboxCollision(hitbox.entity, collidingHitbox.entity, hitbox, collidingHitbox);
         break;
      }
   }
}