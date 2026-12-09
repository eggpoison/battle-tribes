import { ServerComponentType } from "../../../shared/dist/components.js";
import { Entity, EntityType } from "../../../shared/dist/entities.js";
import { Packet } from "../../../shared/dist/packets.js";
import { Bytes } from "../../../shared/dist/constants.js";
import Tribe from "../Tribe.js";
import { ComponentArray } from "./ComponentArray.js";
import { TribesmanAIComponentArray } from "./TribesmanAIComponent.js";
import { TribeMemberComponentArray } from "./TribeMemberComponent.js";
import { GolemComponentArray } from "./GolemComponent.js";
import { StructureComponentArray } from "./StructureComponent.js";
import { getEntityType } from "../world.js";
import { PlantedComponentArray } from "./PlantedComponent.js";
import { TransformComponentArray } from "./TransformComponent.js";
import { getBoxTile } from "../hitboxes.js";
import { TamingComponentArray } from "./TamingComponent.js";

const enum Var {
   MAX_ENEMY_RELATION_THRESHOLD = -30,
   MIN_ACQUAINTANCE_RELATION_THRESOLD = 50
}

/** Relationships a tribe member can have, in increasing order of threat */
export const enum EntityRelationship {
   friendly = 1,
   friendlyBuilding = 1 << 1,
   acquaintance = 1 << 2,
   neutral = 1 << 3,
   hostileMob = 1 << 4,
   enemyBuilding = 1 << 5,
   enemy = 1 << 6
}

export class TribeComponent {
   public tribe: Tribe;

   constructor(tribe: Tribe) {
      this.tribe = tribe;
   }
}

export const TribeComponentArray = new ComponentArray<TribeComponent>(ServerComponentType.tribe, true, getDataLength, addDataToPacket);
TribeComponentArray.onJoin = onJoin;
TribeComponentArray.onRemove = onRemove;

function onJoin(entity: Entity): void {
   const tribeComponent = TribeComponentArray.getComponent(entity);
   tribeComponent.tribe.registerEntity(entity);
}

function onRemove(entity: Entity): void {
   const tribeComponent = TribeComponentArray.getComponent(entity);
   tribeComponent.tribe.deregisterEntity(entity);
}

export function getTribesmanRelationship(tribesman: Entity, comparingTribesman: Entity): EntityRelationship {
   // If the two tribesman are of the same tribe, they are friendly
   const tribeComponent = TribeComponentArray.getComponent(tribesman);
   const otherTribeComponent = TribeComponentArray.getComponent(comparingTribesman);
   if (tribeComponent.tribe === otherTribeComponent.tribe) {
      return EntityRelationship.friendly;
   } else {
      // @SQUEAM!!
      return EntityRelationship.enemy;
   }
   
   const tribesmanComponent = TribesmanAIComponentArray.getComponent(tribesman);
   const relations = tribesmanComponent.tribesmanRelations;

   if (relations[comparingTribesman] === undefined) {
      return EntityRelationship.neutral;
   } else {
      const relation = relations[comparingTribesman]!;
      if (relation <= Var.MAX_ENEMY_RELATION_THRESHOLD) {
         return EntityRelationship.enemy;
      } else if (relation >= Var.MIN_ACQUAINTANCE_RELATION_THRESOLD) {
         return EntityRelationship.acquaintance;
      } else {
         return EntityRelationship.neutral;
      }
   }
}

export function getEntityRelationship(entity: Entity, comparingEntity: Entity): EntityRelationship {
   // @CLEANUPP hardcoded bad bad
   
   // @Cleanup @Robustness: do this based on which components they have

   // More complex if the entity is an AI tribesman: take into account the personal relationship between the entities
   if (TribesmanAIComponentArray.hasComponent(entity) && TribeMemberComponentArray.hasComponent(comparingEntity)) {
      return getTribesmanRelationship(entity, comparingEntity);
   }

   let isFriendlyTribe = false;
   if (TribeComponentArray.hasComponent(entity)) {
      const tribeComponent = TribeComponentArray.getComponent(entity);
      const tribe = tribeComponent.tribe;

      if (TribeComponentArray.tryGetComponent(comparingEntity)?.tribe === tribe ||
          TamingComponentArray.tryGetComponent(comparingEntity)?.tameTribe === tribe) {
         isFriendlyTribe = true;
      }
   }
   
   // Structures
   if (StructureComponentArray.hasComponent(comparingEntity)) {
      const tribeComponent = TribeComponentArray.getComponent(entity);
      const comparingEntityTribeComponent = TribeComponentArray.getComponent(comparingEntity);

      if (comparingEntityTribeComponent.tribe === tribeComponent.tribe) {
         return EntityRelationship.friendlyBuilding;
      }
      return EntityRelationship.enemyBuilding;
   }

   const entityType = getEntityType(comparingEntity);
   switch (entityType) {
      case EntityType.treePlanted:
      case EntityType.berryBushPlanted:
      case EntityType.iceSpikesPlanted: {
         const plantedComponent = PlantedComponentArray.getComponent(comparingEntity);
         
         const tribeComponent = TribeComponentArray.getComponent(entity);
         const planterBoxTribeComponent = TribeComponentArray.getComponent(plantedComponent.planterBox);

         return planterBoxTribeComponent.tribe === tribeComponent.tribe ? EntityRelationship.neutral : EntityRelationship.enemyBuilding;
      }
      // Projectiles, although they do belong to a tribe, damage every tribe. so they should just be considered neutral
      case EntityType.woodenArrow:
      case EntityType.ballistaWoodenBolt:
      case EntityType.ballistaRock:
      case EntityType.ballistaFrostcicle:
      case EntityType.ballistaSlimeball:
      case EntityType.slingTurretRock:
      case EntityType.iceArrow: {
         return EntityRelationship.neutral;
      }
      // Friendlies
      // @Hack @Hardcoded
      case EntityType.player:
      case EntityType.tribeWorker:
      case EntityType.tribeWarrior:
      case EntityType.scrappy:
      case EntityType.cogwalker:{
         const tribeComponent = TribeComponentArray.getComponent(entity);
         const comparingEntityTribeComponent = TribeComponentArray.getComponent(comparingEntity);

         // @HACK @TEMPORARY
         if (tribeComponent === undefined) {
            return EntityRelationship.neutral;
         }
         
         if (comparingEntityTribeComponent.tribe === tribeComponent.tribe) {
            return EntityRelationship.friendly;
         }
         return EntityRelationship.enemy;
      }
      // Hostile mobs
      case EntityType.tombstone: // So that they try to destroy them
      case EntityType.zombie:
      case EntityType.pebblum:
      case EntityType.okren:
      case EntityType.inguSerpent:
      case EntityType.tukmok: {
         return isFriendlyTribe ? EntityRelationship.friendly : EntityRelationship.hostileMob;
      }
      // Golem (hostile mob / neutral)
      case EntityType.golem: {
         const golemComponent = GolemComponentArray.getComponent(comparingEntity);
         return Object.keys(golemComponent.attackingEntities).length > 0 ? EntityRelationship.hostileMob : EntityRelationship.neutral;
      }
      // Hostile if attacking a tribesman or on tribe territory, neutral otherwise
      case EntityType.yeti:
      case EntityType.slime:
      case EntityType.guardian: {
         const transformComponent = TransformComponentArray.getComponent(entity);
         // @Hack
         const hitbox = transformComponent.hitboxes[0];
         const tileIndex = getBoxTile(hitbox.box);

         const tribeComponent = TribeComponentArray.getComponent(entity);
         return tribeComponent.tribe.tileIsInArea(tileIndex) || tribeComponent.tribe.attackingEntities[comparingEntity] !== undefined ? EntityRelationship.hostileMob : EntityRelationship.neutral;
      }
      // Neutrals
      case EntityType.boulder:
      case EntityType.cactus:
      case EntityType.iceSpikes:
      case EntityType.berryBush:
      case EntityType.tree:
      case EntityType.cow:
      case EntityType.fish:
      case EntityType.iceShardProjectile:
      case EntityType.itemEntity:
      case EntityType.krumblid:
      case EntityType.slimeSpit:
      case EntityType.slimewisp:
      case EntityType.snowball:
      case EntityType.spearProjectile:
      case EntityType.spitPoisonArea:
      case EntityType.battleaxeProjectile:
      case EntityType.grassStrand: {
         return EntityRelationship.neutral;
      }
      // @Hack @Temporary
      default: {
         return EntityRelationship.neutral
      }
   }
}

function getDataLength(): number {
   return 2 * Bytes.Float32;
}

function addDataToPacket(packet: Packet, entity: Entity): void {
   const tribeComponent = TribeComponentArray.getComponent(entity);
   packet.writeNumber(tribeComponent.tribe.id);
   // Not strictly necessary, as it can be inferred from the tribe data sent and the tribe ID,
   // but this helps eliminate/convert-to-warning crashes where a tribe ID gets sent but the data
   // for that tribe isn't sent for some reason.
   packet.writeNumber(tribeComponent.tribe.tribeType);
}

export function recruitTribesman(tribesman: Entity, newTribe: Tribe): void {
   const tribeComponent = TribeComponentArray.getComponent(tribesman);
   tribeComponent.tribe = newTribe;
}

export function entitiesBelongToSameTribe(entity1: Entity, entity2: Entity): boolean {
   const tribeComponent1 = TribeComponentArray.getComponent(entity1);
   const tribeComponent2 = TribeComponentArray.getComponent(entity2);
   return tribeComponent1.tribe === tribeComponent2.tribe;
}