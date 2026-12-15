import { ServerComponentType } from "../../../shared/src/components.js";
import { Entity, DamageSource } from "../../../shared/src/entities.js";
import { Packet } from "../../../shared/src/packets.js";
import { Point, assert } from "../../../shared/src/utils.js";
import { EntityConfig } from "../components.js";
import Layer from "../Layer.js";
import { HitboxCollisionPair } from "../collision-detection.js";
import { Hitbox } from "../hitboxes.js";

const enum ComponentArrayPriority {
   low,
   medium,
   high
}

export const ComponentArrays: ComponentArray[] = [];
const ComponentArrayRecord = {} as { [T in ServerComponentType]: ComponentArray<object, T> };

export function getComponentArrayRecord(): typeof ComponentArrayRecord {
   return ComponentArrayRecord;
}

export class ComponentArray<Component extends object = object, T extends ServerComponentType = ServerComponentType> {
   public readonly componentType: ServerComponentType;

   public readonly isActiveByDefault: boolean;
   /** The index at which the default-active-state components begin. */
   public upperSectionIdx = 0;

   public components: Component[] = [];

   /** Maps entity IDs to component indexes */
   public entityToIndexMap: Partial<Record<Entity, number>> = {};
   /** Maps component indexes to entity IDs */
   public indexToEntityMap: Partial<Record<number, Entity>> = {};

   private componentBuffer: Component[] = [];
   public componentBufferEntities: Entity[] = [];

   private deactivateBuffer: number[] = [];
   
   // @Cleanup: Layer should probs be in entity config
   // @Bug @Incomplete: This function shouldn't create an entity, as that will cause a crash. (Can't add components to the join buffer while iterating it). solution: make it not crash
   /** Called after all the components for an entity are created, before the entity is added to the join buffer. */
   public onInitialise?(config: EntityConfig, entity: Entity, layer: Layer): void;
   // @Bug @Incomplete: This function shouldn't create an entity, as that will cause a crash.
   public onJoin?(entity: Entity): void;
   public onTick?: {
      readonly tickInterval: number;
      func(entity: Entity): void;
   };
   /** Called whenever the entity collides with a wall */
   public onWallCollision?(entity: Entity): void;
   /** Groups all collision events with any one colliding entity together. Note: Called BEFORE the physics for the collision is applied. */
   public onEntityCollision?(affectedEntity: Entity, collidingEntity: Entity, collidingHitboxPairs: readonly HitboxCollisionPair[]): void;
   public onHitboxCollision?(affectedHitbox: Hitbox, collidingHitbox: Hitbox, collisionPoint: Point): void;
   /** Called immediately after an entity is marked for removal. */
   public preRemove?(entity: Entity): void;
   /** Called just before the entity is removed from the world. Should be used to clean up all data related to the entity, so that the entity no longer exists in the world. */
   public onRemove?(entity: Entity): void;
   // @Cleanup: make getDataLength not return an extra float length
   /** Returns the length of the data that would be added to the packet */
   public getDataLength: (entity: Entity, player: Entity | null) => number;
   public addDataToPacket: (packet: Packet, entity: Entity, player: Entity | null) => void;

   /** Called when the entity takes damage. Only relevant for entities with health components */
   public onTakeDamage?(entity: Entity, hitHitbox: Hitbox, attackingEntity: Entity | null, damageSource: DamageSource, damageTaken: number): void;
   /** Called when the entity deals damage to another entity. Only relevant for entities with health components */
   public onDealDamage?(entity: Entity, attackedEntity: Entity, damageSource: DamageSource): void;

   public getDamageTakenMultiplier?(entity: Entity, hitHitbox: Hitbox): number;
   
   /** Called when the entity is killed (their health is reduced to 0.) Only relevant for entities with health components */
   public onDeath?(entity: Entity, attackingEntity: Entity | null, damageSource: DamageSource): void;
   /** Called when an entity with the component kills another entity (reduces their health to 0.) */
   public onKill?(entity: Entity, killedEntity: Entity): void;
   
   constructor(componentType: T, isActiveByDefault: boolean, getDataLength: (entity: Entity, player: Entity | null) => number, addDataToPacket: (packet: Packet, entity: Entity, player: Entity | null) => void) {
      this.componentType = componentType;
      this.isActiveByDefault = isActiveByDefault;

      this.getDataLength = getDataLength;
      this.addDataToPacket = addDataToPacket;

      assert(ComponentArrayRecord[componentType] === undefined);

      ComponentArrays.push(this);
      // @Cleanup: cast
      ComponentArrayRecord[componentType] = this as any;
   }
   
   public addComponentToQueue(entity: Entity, component: Component): void {
      if (this.entityToIndexMap[entity] !== undefined) {
         throw new Error("Component added to same entity twice.");
      }

      this.componentBuffer.push(component);
      this.componentBufferEntities.push(entity);
   }

   public pushComponentQueue(): void {
      for (let i = 0; i < this.componentBuffer.length; i++) {
         const entity = this.componentBufferEntities[i];
         const component = this.componentBuffer[i];

         // 
         // Add the component.
         // The component will automatically be considered active/inactive based on isActiveByDefault.
         // 
         
         // Put new entry at end and update the maps
         const newIndex = this.components.length;
         this.entityToIndexMap[entity] = newIndex;
         this.indexToEntityMap[newIndex] = entity;
         this.components.push(component);
      }
   }

   public clearComponentQueue(numPushed: number): void {
      this.componentBuffer.splice(0, numPushed);
      this.componentBufferEntities.splice(0, numPushed);
   }

   public getComponent(entity: Entity): Component {
      return this.components[this.entityToIndexMap[entity]!];
   }

   public tryGetComponent(entity: Entity): Component | undefined {
      const idx = this.entityToIndexMap[entity];
      if (idx === undefined) {
         return undefined;
      }
      
      return this.components[idx];
   }

   public removeComponent(entity: Entity): void {
      const idx = this.entityToIndexMap[entity]!;

      const isUpper = idx >= this.upperSectionIdx;

      if (isUpper) {
         // In upper part

         // Replace with the final upper component
         const replacementIdx = this.components.length - 1;
         
         if (replacementIdx !== idx) {
            // Copy element at end into deleted element's place to maintain density
            this.components[idx] = this.components[replacementIdx];

            // Update map to point to moved spot
            const replacementEntity = this.indexToEntityMap[replacementIdx]!;
            this.entityToIndexMap[replacementEntity] = idx;
            this.indexToEntityMap[idx] = replacementEntity;

            delete this.entityToIndexMap[entity];
            delete this.indexToEntityMap[replacementIdx];
         }
      } else {
         // In lower part

         // Replace with the final lower component
         const replacementIdx = this.upperSectionIdx - 1;
         if (idx !== replacementIdx) {
            // Copy element at end into deleted element's place to maintain density
            this.components[idx] = this.components[replacementIdx];

            // Update map to point to moved spot
            const replacementEntity = this.indexToEntityMap[replacementIdx]!;
            this.entityToIndexMap[replacementEntity] = idx;
            this.indexToEntityMap[idx] = replacementEntity;
         }

         this.upperSectionIdx--;

         // Move the final upper component to where the replacement was
         
         this.components[replacementIdx] = this.components[this.components.length - 1];

         // Update map to point to moved spot
         const finalEntity = this.indexToEntityMap[this.components.length - 1]!;
         this.entityToIndexMap[finalEntity] = replacementIdx;
         this.indexToEntityMap[replacementIdx] = finalEntity;

         // The component's entity is removed, and the final index is removed.
         delete this.entityToIndexMap[entity];
         delete this.indexToEntityMap[this.components.length - 1];
      }
      
      this.components.pop();
   }

   public hasComponent(entity: Entity): boolean {
      return this.entityToIndexMap[entity] !== undefined;
   }

   private swapComponents(idx: number, entity: Entity, newIdx: number): void {
      const swappedEntity = this.indexToEntityMap[newIdx];
      assert(swappedEntity);
      
      const component = this.components[idx];
      const swappedComponent = this.components[newIdx];
      
      // Swap with the new slot and update the maps
      this.components[newIdx] = component;
      this.components[idx] = swappedComponent;
      this.entityToIndexMap[entity] = newIdx;
      this.entityToIndexMap[swappedEntity] = idx;
      this.indexToEntityMap[newIdx] = entity;
      this.indexToEntityMap[idx] = swappedEntity;
   }

   private swapComponentSection(entity: Entity, shouldBeActive: boolean): void {
      const idx = this.entityToIndexMap[entity]!;

      if (shouldBeActive === this.isActiveByDefault) {
         // Should be moved into the upper part

         // Don't do anything if the component is already there
         if (idx >= this.upperSectionIdx) {
            return;
         }

         this.upperSectionIdx--;
         const newIndex = this.upperSectionIdx;

         if (idx !== newIndex) {
            this.swapComponents(idx, entity, newIndex);
         }
      } else {
         // Should be moved into the lower part

         // Don't do anything if the component is already there
         if (idx < this.upperSectionIdx) {
            return;
         }

         // Swap with whatever's at the lowest upper section idx currently. Then increment the section idx
            
         const newIndex = this.upperSectionIdx;
         this.upperSectionIdx++;

         if (idx !== newIndex) {
            this.swapComponents(idx, entity, newIndex);
         }
      }
   }

   public activateComponent(entity: Entity): void {
      this.swapComponentSection(entity, true);
   }

   private deactivateComponent(entity: Entity): void {
      this.swapComponentSection(entity, false);
   }

   /** Queues a component to be deactivated */
   public queueComponentDeactivate(entity: Entity): void {
      this.deactivateBuffer.push(entity);
   }

   public deactivateQueue(): void {
      for (let i = 0; i < this.deactivateBuffer.length; i++) {
         const entityID = this.deactivateBuffer[i];
         this.deactivateComponent(entityID);
      }
      this.deactivateBuffer = [];
   }

   /** VERY slow function. Should only be used for debugging purposes. */
   public getEntityFromComponentNONOSQUARE(component: Component): Entity {
      let idx: number | undefined;
      for (let i = 0; i < this.components.length; i++) {
         const currentComponent = this.components[i];
         if (currentComponent === component) {
            idx = i;
            break;
         }
      }
      assert(idx !== undefined);

      const entity = this.indexToEntityMap[idx];
      assert(entity !== undefined);

      return entity;
   }
}

export function sortComponentArrays(): void {
   const PRIORITIES: Record<ServerComponentType, ComponentArrayPriority> = {
      [ServerComponentType.aiHelper]: ComponentArrayPriority.low,
      [ServerComponentType.berryBush]: ComponentArrayPriority.medium,
      [ServerComponentType.blueprint]: ComponentArrayPriority.medium,
      [ServerComponentType.boulder]: ComponentArrayPriority.medium,
      [ServerComponentType.cactus]: ComponentArrayPriority.medium,
      [ServerComponentType.cooking]: ComponentArrayPriority.medium,
      [ServerComponentType.cow]: ComponentArrayPriority.medium,
      [ServerComponentType.door]: ComponentArrayPriority.medium,
      [ServerComponentType.fish]: ComponentArrayPriority.medium,
      [ServerComponentType.golem]: ComponentArrayPriority.medium,
      [ServerComponentType.hut]: ComponentArrayPriority.medium,
      [ServerComponentType.iceShard]: ComponentArrayPriority.medium,
      [ServerComponentType.iceSpikes]: ComponentArrayPriority.medium,
      [ServerComponentType.inventory]: ComponentArrayPriority.medium,
      [ServerComponentType.inventoryUse]: ComponentArrayPriority.medium,
      [ServerComponentType.itemEntity]: ComponentArrayPriority.medium,
      [ServerComponentType.fleshSwordItem]: ComponentArrayPriority.medium,
      [ServerComponentType.pebblum]: ComponentArrayPriority.medium,
      [ServerComponentType.player]: ComponentArrayPriority.medium,
      [ServerComponentType.slime]: ComponentArrayPriority.medium,
      [ServerComponentType.slimeSpit]: ComponentArrayPriority.medium,
      [ServerComponentType.slimewisp]: ComponentArrayPriority.medium,
      [ServerComponentType.snowball]: ComponentArrayPriority.medium,
      [ServerComponentType.statusEffect]: ComponentArrayPriority.medium,
      [ServerComponentType.throwingProjectile]: ComponentArrayPriority.medium,
      [ServerComponentType.tombstone]: ComponentArrayPriority.medium,
      [ServerComponentType.totemBanner]: ComponentArrayPriority.medium,
      [ServerComponentType.tree]: ComponentArrayPriority.medium,
      [ServerComponentType.tribe]: ComponentArrayPriority.medium,
      [ServerComponentType.tribeMember]: ComponentArrayPriority.medium,
      [ServerComponentType.tribesman]: ComponentArrayPriority.medium,
      [ServerComponentType.tribesmanAI]: ComponentArrayPriority.medium,
      [ServerComponentType.turret]: ComponentArrayPriority.medium,
      [ServerComponentType.yeti]: ComponentArrayPriority.medium,
      [ServerComponentType.zombie]: ComponentArrayPriority.medium,
      [ServerComponentType.ammoBox]: ComponentArrayPriority.medium,
      [ServerComponentType.researchBench]: ComponentArrayPriority.medium,
      [ServerComponentType.tunnel]: ComponentArrayPriority.medium,
      [ServerComponentType.buildingMaterial]: ComponentArrayPriority.medium,
      [ServerComponentType.spikes]: ComponentArrayPriority.medium,
      [ServerComponentType.punjiSticks]: ComponentArrayPriority.medium,
      [ServerComponentType.tribeWarrior]: ComponentArrayPriority.medium,
      [ServerComponentType.healingTotem]: ComponentArrayPriority.medium,
      [ServerComponentType.planterBox]: ComponentArrayPriority.medium,
      [ServerComponentType.planted]: ComponentArrayPriority.medium,
      [ServerComponentType.treePlanted]: ComponentArrayPriority.medium,
      [ServerComponentType.berryBushPlanted]: ComponentArrayPriority.medium,
      [ServerComponentType.iceSpikesPlanted]: ComponentArrayPriority.medium,
      [ServerComponentType.structure]: ComponentArrayPriority.medium,
      [ServerComponentType.fence]: ComponentArrayPriority.medium,
      [ServerComponentType.fenceGate]: ComponentArrayPriority.medium,
      [ServerComponentType.craftingStation]: ComponentArrayPriority.medium,
      [ServerComponentType.projectile]: ComponentArrayPriority.medium,
      [ServerComponentType.iceArrow]: ComponentArrayPriority.medium,
      [ServerComponentType.layeredRod]: ComponentArrayPriority.medium,
      [ServerComponentType.decoration]: ComponentArrayPriority.medium,
      [ServerComponentType.riverSteppingStone]: ComponentArrayPriority.medium,
      [ServerComponentType.spitPoisonArea]: ComponentArrayPriority.medium,
      [ServerComponentType.battleaxeProjectile]: ComponentArrayPriority.medium,
      [ServerComponentType.spearProjectile]: ComponentArrayPriority.medium,
      [ServerComponentType.krumblid]: ComponentArrayPriority.medium,
      [ServerComponentType.guardian]: ComponentArrayPriority.medium,
      [ServerComponentType.guardianGemQuake]: ComponentArrayPriority.medium,
      [ServerComponentType.guardianGemFragmentProjectile]: ComponentArrayPriority.medium,
      [ServerComponentType.guardianSpikyBall]: ComponentArrayPriority.medium,
      [ServerComponentType.bracings]: ComponentArrayPriority.medium,
      [ServerComponentType.ballista]: ComponentArrayPriority.medium,
      [ServerComponentType.barrel]: ComponentArrayPriority.medium,
      [ServerComponentType.slingTurret]: ComponentArrayPriority.medium,
      [ServerComponentType.campfire]: ComponentArrayPriority.medium,
      [ServerComponentType.furnace]: ComponentArrayPriority.medium,
      [ServerComponentType.fireTorch]: ComponentArrayPriority.medium,
      [ServerComponentType.spikyBastard]: ComponentArrayPriority.medium,
      [ServerComponentType.glurbHeadSegment]: ComponentArrayPriority.medium,
      [ServerComponentType.glurbBodySegment]: ComponentArrayPriority.medium,
      [ServerComponentType.glurbSegment]: ComponentArrayPriority.medium,
      [ServerComponentType.slurbTorch]: ComponentArrayPriority.medium,
      [ServerComponentType.attackingEntities]: ComponentArrayPriority.medium,
      [ServerComponentType.aiAssignment]: ComponentArrayPriority.medium,
      [ServerComponentType.treeRootBase]: ComponentArrayPriority.medium,
      [ServerComponentType.treeRootSegment]: ComponentArrayPriority.medium,
      [ServerComponentType.mithrilOreNode]: ComponentArrayPriority.medium,
      [ServerComponentType.scrappy]: ComponentArrayPriority.medium,
      [ServerComponentType.cogwalker]: ComponentArrayPriority.medium,
      [ServerComponentType.automatonAssembler]: ComponentArrayPriority.medium,
      [ServerComponentType.mithrilAnvil]: ComponentArrayPriority.medium,
      [ServerComponentType.rideable]: ComponentArrayPriority.medium,
      [ServerComponentType.slingTurretRock]: ComponentArrayPriority.medium,
      [ServerComponentType.taming]: ComponentArrayPriority.medium,
      [ServerComponentType.loot]: ComponentArrayPriority.medium,  
      [ServerComponentType.moss]: ComponentArrayPriority.medium,
      [ServerComponentType.floorSign]: ComponentArrayPriority.medium,
      [ServerComponentType.desertBushLively]: ComponentArrayPriority.medium,
      [ServerComponentType.desertBushSandy]: ComponentArrayPriority.medium,
      [ServerComponentType.desertSmallWeed]: ComponentArrayPriority.medium,
      [ServerComponentType.desertShrub]: ComponentArrayPriority.medium,
      [ServerComponentType.tumbleweedLive]: ComponentArrayPriority.medium,
      [ServerComponentType.tumbleweedDead]: ComponentArrayPriority.medium,
      [ServerComponentType.palmTree]: ComponentArrayPriority.medium,
      [ServerComponentType.pricklyPear]: ComponentArrayPriority.medium,
      [ServerComponentType.pricklyPearFragmentProjectile]: ComponentArrayPriority.medium,
      [ServerComponentType.hunger]: ComponentArrayPriority.medium,
      [ServerComponentType.edible]: ComponentArrayPriority.medium,
      [ServerComponentType.dustflea]: ComponentArrayPriority.medium,
      [ServerComponentType.sandstoneRock]: ComponentArrayPriority.medium,
      [ServerComponentType.okren]: ComponentArrayPriority.medium,
      [ServerComponentType.okrenClaw]: ComponentArrayPriority.medium,
      [ServerComponentType.dustfleaMorphCocoon]: ComponentArrayPriority.medium,
      [ServerComponentType.sandBall]: ComponentArrayPriority.medium,
      [ServerComponentType.krumblidMorphCocoon]: ComponentArrayPriority.medium,
      [ServerComponentType.okrenTongue]: ComponentArrayPriority.medium,
      [ServerComponentType.aiPathfinding]: ComponentArrayPriority.medium,
      [ServerComponentType.dustfleaEgg]: ComponentArrayPriority.medium,
      [ServerComponentType.spruceTree]: ComponentArrayPriority.medium,
      [ServerComponentType.tundraRock]: ComponentArrayPriority.medium,
      [ServerComponentType.tundraRockFrozen]: ComponentArrayPriority.medium,
      [ServerComponentType.snowberryBush]: ComponentArrayPriority.medium,
      [ServerComponentType.snobe]: ComponentArrayPriority.medium,
      [ServerComponentType.snobeMound]: ComponentArrayPriority.medium,
      [ServerComponentType.inguSerpent]: ComponentArrayPriority.medium,
      [ServerComponentType.tukmok]: ComponentArrayPriority.medium,
      [ServerComponentType.tukmokTrunk]: ComponentArrayPriority.medium,
      [ServerComponentType.tukmokTailClub]: ComponentArrayPriority.medium,
      [ServerComponentType.tukmokSpur]: ComponentArrayPriority.medium,
      [ServerComponentType.inguYetuksnoglurblidokowflea]: ComponentArrayPriority.medium,
      [ServerComponentType.inguYetuksnoglurblidokowfleaSeekerHead]: ComponentArrayPriority.medium,
      [ServerComponentType.inguYetukLaser]: ComponentArrayPriority.medium,
      [ServerComponentType.rock]: ComponentArrayPriority.medium,
      [ServerComponentType.stick]: ComponentArrayPriority.medium,
      [ServerComponentType.flintRock]: ComponentArrayPriority.medium,
      [ServerComponentType.health]: ComponentArrayPriority.high,
      // The transform component ticking must be done at the end so there is time for the positionIsDirty and hitboxesAreDirty flags to collect
      [ServerComponentType.transform]: ComponentArrayPriority.high
   };

   for (let i = 0; i < ComponentArrays.length - 1; i++) {
      for (let j = 0; j < ComponentArrays.length - i - 1; j++) {
         const elem1 = ComponentArrays[j];
         const elem2 = ComponentArrays[j + 1];
         
         const priority1 = PRIORITIES[elem1.componentType];
         const priority2 = PRIORITIES[elem2.componentType];
         
         if (priority1 > priority2) {
            const temp = ComponentArrays[j];
            ComponentArrays[j] = ComponentArrays[j + 1];
            ComponentArrays[j + 1] = temp;
         }
      }
  }
}