import { ServerComponentType } from "../../shared/src/components.js";
import { Entity, EntityType } from "../../shared/src/entities.js";
import { Settings } from "../../shared/src/settings.js";
import { assert } from "../../shared/src/utils.js";
import Layer from "./Layer.js";
import { removeEntityFromCensus, runTileCensuses } from "./census.js";
import { ComponentArray, ComponentArrays, getComponentArrayRecord } from "./components/ComponentArray.js";
import { registerEntityDestruction, registerEntityShelving } from "./server/player-clients.js";
import Tribe from "./Tribe.js";
import { addLayerBuildingBlockingTiles } from "./layers.js";
import OPTIONS from "./options.js";
import { tileHasWallSubtile } from "./world-generation/terrain-generation-utils.js";
import { markWallTileInPathfinding } from "./pathfinding.js";
import { generateSurfaceTerrain } from "./world-generation/surface-layer-generation.js";
import { generateUndergroundTerrain } from "./world-generation/underground-layer-generation.js";
import { EntityConfig, entityConfigAttachInfoIsTethered } from "./components.js";
import { attachLightToHitbox } from "./lights.js";
import { attachEntityWithTether, attachHitboxRaw } from "./components/TransformComponent.js";
import { getEntityComponentTypes } from "./entity-component-types.js";
import { removeEntityFromSpawnDistributions, SPAWN_INFOS } from "./entity-spawn-info.js";

const enum Vars {
   START_TIME = 8
   // START_TIME = 22
}

interface EntityJoinInfo {
   readonly entity: Entity;
   readonly entityConfig: EntityConfig;
   readonly layer: Layer;
   readonly entityComponentTypes: readonly ServerComponentType[];
}

let ticks = 0;
/** The time of day the server is currently in. Interval: [0, 24) */
let time = Vars.START_TIME;

const entityTypes: Partial<Record<Entity, EntityType>> = {};
const entityLayers: Partial<Record<Entity, Layer>> = {};
const entitySpawnTicks: Partial<Record<Entity, number>> = {};

const tribes: Tribe[] = [];

// Array of join infos, sorted by the ticks remaining until they join.
const entityJoinBuffer: EntityJoinInfo[] = [];
const entityRemoveBuffer: Entity[] = [];

// Skip 0 as that is reserved as a no-entity marker
let entityIDCounter: Entity = 1;

export let surfaceLayer: Layer;
export let undergroundLayer: Layer;
export const layers: Layer[] = [];

// @Cleanup: this should probs be in the layers file
export function generateLayers(): void {
   surfaceLayer = generateSurfaceTerrain(0);
   undergroundLayer = generateUndergroundTerrain(1, surfaceLayer);
   layers.push(surfaceLayer);
   layers.push(undergroundLayer);

   runTileCensuses();

   // @Cleanup: make into function
   for (const layer of layers) {
      // @Incomplete: investigate whether generate walls mode actually does anything
      // This check isn't strictly necessary but it improves speed
      if (OPTIONS.generateWalls) {
         for (let tileY = 0; tileY < Settings.WORLD_SIZE_TILES; tileY++) {
            for (let tileX = 0; tileX < Settings.WORLD_SIZE_TILES; tileX++) {
               if (tileHasWallSubtile(layer.wallSubtileDatas, tileX, tileY)) {
                  // Mark which chunks have wall tiles
                  const chunkX = Math.floor(tileX / Settings.CHUNK_SIZE);
                  const chunkY = Math.floor(tileY / Settings.CHUNK_SIZE);
                  const chunk = layer.getChunk(chunkX, chunkY);
                  chunk.hasWallTiles = true;
                  
                  // @Incomplete: This system is outdated! Should account for wall subtiles
                  // Mark inaccessible pathfinding nodes
                  markWallTileInPathfinding(layer, tileX, tileY);
               }
            }
         }
      }

      addLayerBuildingBlockingTiles(layer);
   }
}

export function getGameTicks(): number {
   return ticks;
}

export function getGameTime(): number {
   return time;
}

/* ----------- */
/* TRIBE STUFF */
/* ----------- */

export function addTribe(tribe: Tribe): void {
   tribes.push(tribe);
}

export function removeTribe(tribe: Tribe): void {
   const idx = tribes.indexOf(tribe);
   if (idx !== -1) {
      tribes.splice(idx, 1);
   }
}

export function getTribes(): readonly Tribe[] {
   return tribes;
}

export function getTribe(tribeID: number): Tribe | null {
   for (let i = 0; i < tribes.length; i++) {``
      const tribe = tribes[i];
      if (tribe.id === tribeID) {
         return tribe;
      }
   }

   return null;
}

export function isNight(): boolean {
   return time < 6 || time >= 18;
}

export function tickGameTime(): void {
   ticks++;
   // @SQUEAM
   // time += Settings.TIME_PASS_RATE * Settings.DT_S / 3600;
   if (time >= 24) {
      time -= 24;
   }
}

export function ticksToGameHours(ticks: number): number {
   return ticks * (Settings.TIME_PASS_RATE * Settings.DT_S / 3600);
}

export function getEntityType(entity: Entity): EntityType {
   const entityType = entityTypes[entity];
   assert(entityType !== undefined);
   return entityType;
}

/** Cleanup: obscure, only used in 1 situation. Rework so this can be remvoed */
export function validateEntity(entity: Entity): Entity | 0 {
   return entityTypes[entity] !== undefined ? entity : 0;
}

export function entityExists(entity: Entity): boolean {
   return entityTypes[entity] !== undefined;
}

export function getEntityLayer(entity: Entity): Layer {
   const layer = entityLayers[entity];
   if (layer === undefined) {
      throw new Error("Entity doesn't exist!");
   }
   return layer;
}

export function getEntityAgeTicks(entity: Entity): number {
   if (entitySpawnTicks[entity] === undefined) {
      throw new Error();
   }
   return ticks - entitySpawnTicks[entity]!;
}

export function getEntitySpawnTicks(entity: Entity): number {
   const spawnTicks = entitySpawnTicks[entity];
   if (spawnTicks === undefined) {
      throw new Error("Entity doesn't exist!");
   }
   return spawnTicks;
}

export function setEntityLayer(entity: Entity, layer: Layer): void {
   entityLayers[entity] = layer;
}

export function pushEntityJoinBuffer(): void {
   if (entityJoinBuffer.length === 0) {
      return;
   }

   // Push entities
   for (let i = 0; i < entityJoinBuffer.length; i++) {
      const joinInfo = entityJoinBuffer[i];

      entityTypes[joinInfo.entity] = joinInfo.entityConfig.entityType;
      entityLayers[joinInfo.entity] = joinInfo.layer;
      entitySpawnTicks[joinInfo.entity] = ticks;

      // Add lights
      for (const lightCreationInfo of joinInfo.entityConfig.lights) {
         attachLightToHitbox(lightCreationInfo.light, lightCreationInfo.attachedHitbox, joinInfo.entity);
      }
   }
   
   // Push components
   const componentArrayQueueLengths = [];
   for (let i = 0; i < ComponentArrays.length; i++) {
      const componentArray = ComponentArrays[i];
      componentArray.pushComponentQueue();
      componentArrayQueueLengths.push(componentArray.componentBufferEntities.length)
   }

   // Do this before the onJoin function so that child configs get registered to the parent transformComponetns in time for the onJoin functions
   // Check if there are any entities which are immediately being carried or have children
   for (let i = 0; i < entityJoinBuffer.length; i++) {
      const joinInfo = entityJoinBuffer[i];

      const attachInfo = joinInfo.entityConfig.attachInfo;
      if (attachInfo !== undefined) {
         if (entityConfigAttachInfoIsTethered(attachInfo)) {
            attachEntityWithTether(joinInfo.entity, attachInfo.parentHitbox.entity, attachInfo.parentHitbox, attachInfo.idealDistance, attachInfo.springConstant, attachInfo.damping, attachInfo.isPartOfParent);
         } else {
            attachHitboxRaw(attachInfo.attachedHitbox, attachInfo.parentHitbox, attachInfo.isPartOfParent);
         }
      }

      const childConfigs = joinInfo.entityConfig.childConfigs;
      if (childConfigs !== undefined) {
         for (const childConfig of childConfigs) {
            // Find the join info for the child
            // @Speed !
            let childJoinInfo: EntityJoinInfo | undefined;
            for (let j = 0; j < entityJoinBuffer.length; j++) {
               const currentJoinInfo = entityJoinBuffer[j];
               if (currentJoinInfo.entityConfig === childConfig.entityConfig) {
                  childJoinInfo = currentJoinInfo
                  break;
               }
            }
            assert(childJoinInfo !== undefined);
            
            attachHitboxRaw(childConfig.attachedHitbox, childConfig.parentHitbox, childConfig.isPartOfParent);
         }
      }
   }

   const numJoinedEntities = entityJoinBuffer.length;
   
   // Once all new components are added, call on join functions and clear buffers
   for (let i = 0; i < ComponentArrays.length; i++) {
      const componentArray = ComponentArrays[i];

      // NOTE: For this to work correctly, a component should never be inserted at
      // or before the final joining idx by an onJoin function.

      const onJoin = componentArray.onJoin;
      if (onJoin !== undefined) {
         const componentBufferEntities = componentArray.componentBufferEntities;

         const numEntities = componentArrayQueueLengths[i];
         for (let j = 0; j < numEntities; j++) {
            const entityID = componentBufferEntities[j];
            onJoin(entityID);
         }
      }

      componentArray.clearComponentQueue(componentArrayQueueLengths[i]);
   }

   // Clear pushed entities from queue
   entityJoinBuffer.splice(0, numJoinedEntities);
}

// @Hack? joinDelayTicks is really only used for guardian gem smash attack
export function createEntity<ComponentTypes extends ServerComponentType>(entityConfig: EntityConfig, layer: Layer): Entity {
   const entity = entityIDCounter++;
   
   const componentTypes = getEntityComponentTypes(entityConfig.entityType);

   // Make sure the entity has the right components
   // @INCOMPLETE: Unable to check if the actual components are right!! This check needs to be deeper - or enforced automatically in entity config creation.
   assert(entityConfig.components.length === componentTypes.length);
   
   const componentArrayRecord = getComponentArrayRecord();

   // Run initialise functions
   for (let i = 0; i < componentTypes.length; i++) {
      const componentType = componentTypes[i];
      const componentArray = componentArrayRecord[componentType] as ComponentArray<object, ComponentTypes>;

      if (componentArray.onInitialise !== undefined) {
         // @Cleanup: first 2 parameters can be combined
         componentArray.onInitialise(entityConfig, entity, layer);
      }
   }
   
   // Add components
   for (let i = 0; i < componentTypes.length; i++) {
      const componentType = componentTypes[i];
      const component = entityConfig.components[i]!;

      const componentArray = componentArrayRecord[componentType] as ComponentArray<object, ComponentTypes>;
      componentArray.addComponentToQueue(entity, component);
   }

   addEntityToJoinBuffer(entity, entityConfig, layer, componentTypes);

   // @Hack? Should the child configs just be handled on the entity config when adding it to the world?
   if (entityConfig.childConfigs !== undefined) {
      for (const childConfig of entityConfig.childConfigs) {
         createEntity(childConfig.entityConfig, layer);
      }
   }

   return entity;
}

/** Takes an entity out of being interactable by the world, allowing it to return to the world at a later date. */
export function shelveEntity(entity: Entity): void {
   const entityType = getEntityType(entity);
   const componentTypes = getEntityComponentTypes(entityType);

   const componentArrayRecord = getComponentArrayRecord();
   
   // Deactivate components
   for (let i = 0; i < componentTypes.length; i++) {
      const componentType = componentTypes[i];
      const componentArray = componentArrayRecord[componentType];
      
      if (componentArray.onRemove !== undefined) {
         componentArray.onRemove(entity);
      }
      
      componentArray.queueComponentDeactivate(entity);
   }

   // Hide it from players (otherwise they would have no idea that the entity was shelved)
   registerEntityShelving(entity);
}

export function unshelveEntity(entity: Entity): void {
   const entityType = getEntityType(entity);
   const componentTypes = getEntityComponentTypes(entityType);

   const componentArrayRecord = getComponentArrayRecord();
   
   // Reactivate components
   for (let i = 0; i < componentTypes.length; i++) {
      const componentType = componentTypes[i];
      const componentArray = componentArrayRecord[componentType];

      if (componentArray.onJoin !== undefined) {
         componentArray.onJoin(entity);
      }
      
      componentArray.activateComponent(entity);
   }
}

export function markNearbyDestroyedEntities(): void {
   for (const entity of entityRemoveBuffer) {
      registerEntityDestruction(entity);
   }
}

/** Removes game objects flagged for deletion */
export function destroyFlaggedEntities(): void {
   for (const entity of entityRemoveBuffer) {
      // @Speed: don't do per entity, do per component array
      // Call remove functions
      for (let i = 0; i < ComponentArrays.length; i++) {
         const componentArray = ComponentArrays[i];
         if (componentArray.hasComponent(entity) && componentArray.onRemove !== undefined) {
            componentArray.onRemove(entity);
         }
      }

      // @Speed: don't do per entity, do per component array
      // Remove components
      for (let i = 0; i < ComponentArrays.length; i++) {
         const componentArray = ComponentArrays[i];
         if (componentArray.hasComponent(entity)) {
            componentArray.removeComponent(entity);
         }
      }

      removeEntityFromCensus(entity);

      // @SPEED!
      for (const spawnInfo of SPAWN_INFOS) {
         const spawnDistribution = spawnInfo.spawnDistribution;
         if (spawnDistribution.entityDensityMap.has(entity)) {
            removeEntityFromSpawnDistributions(entity, spawnDistribution);
            break;
         }
      }

      delete entityTypes[entity];
      delete entityLayers[entity];
      delete entitySpawnTicks[entity];
   }

   entityRemoveBuffer.length = 0;
}

export function entityIsFlaggedForDestruction(entity: Entity): boolean {
   return entityRemoveBuffer.indexOf(entity) !== -1;
}

export function destroyEntity(entity: Entity): void {
   if (!entityExists(entity)) {
      throw new Error("Tried to destroy an entity which doesn't exist.");
   }
   if (entityIsFlaggedForDestruction(entity)) {
      return;
   }

   // Add the entity to the remove buffer
   entityRemoveBuffer.push(entity);

   // Remove the entity from the join buffer
   // @Speed ?
   for (let i = 0; i < entityJoinBuffer.length; i++) {
      const joinInfo = entityJoinBuffer[i];

      if (joinInfo.entity === entity) {
         entityJoinBuffer.splice(i, 1);
         break;
      }
   }

   // Call any preRemove functions
   const componentTypes = getEntityComponentTypes(getEntityType(entity));
   const componentArrayRecord = getComponentArrayRecord();
   for (const componentType of componentTypes) {
      const componentArray = componentArrayRecord[componentType];
      if (componentArray.preRemove !== undefined) {
         componentArray.preRemove(entity);
      }
   }
}

export function addEntityToJoinBuffer(entity: Entity, entityConfig: EntityConfig, layer: Layer, entityComponentTypes: readonly ServerComponentType[]): void {
   const joinInfo: EntityJoinInfo = {
      entity: entity,
      entityConfig: entityConfig,
      layer: layer,
      entityComponentTypes: entityComponentTypes
   };

   entityJoinBuffer.push(joinInfo);
}

export function tickEntities(): void {
   const gameTicks = getGameTicks();
   for (const componentArray of ComponentArrays) {
      if (componentArray.onTick !== undefined && gameTicks % componentArray.onTick.tickInterval === 0) {
         const tickFunc = componentArray.onTick.func;

         let minIdx: number;
         let maxIdx: number;
         if (componentArray.isActiveByDefault) {
            minIdx = componentArray.upperSectionIdx;
            maxIdx = componentArray.components.length - 1;
         } else {
            minIdx = 0;
            maxIdx = componentArray.upperSectionIdx - 1;
         }
         
         for (let i = minIdx; i <= maxIdx; i++) {
            const entity = componentArray.indexToEntityMap[i];
            assert(entity);
            tickFunc(entity);
         }
      }

      componentArray.deactivateQueue();
   }
}

export function tickIntervalHasPassed(intervalSeconds: number): boolean {
   const ticksPerInterval = intervalSeconds * Settings.TICK_RATE;
   
   const gameTicks = getGameTicks();
   const previousCheck = (gameTicks - 1) / ticksPerInterval;
   const check = gameTicks / ticksPerInterval;
   return Math.floor(previousCheck) !== Math.floor(check);
}