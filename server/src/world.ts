import { ServerComponentType } from "../../shared/src/components.js";
import { Entity, EntityType } from "../../shared/src/entities.js";
import { Settings } from "../../shared/src/settings.js";
import { assert } from "../../shared/src/utils.js";
import Layer from "./Layer.js";
import { removeEntityFromCensus, runTileCensuses } from "./census.js";
import { ComponentArray, ComponentArrays, getComponentArrayRecord } from "./components/ComponentArray.js";
import { registerEntityDestruction } from "./server/player-clients.js";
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
   /** Number of ticks remaining until the entity will be added. */
   ticksRemaining: number;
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

export function pushEntityJoinBuffer(shouldTickJoinInfos: boolean): void {
   // NOTE: The logic in here should be mirrored with the addEntityImmediate function. Changes should be made to both functions at once
   
   // Push entities
   let finalPushedIdx: number | undefined;
   for (let i = 0; i < entityJoinBuffer.length; i++) {
      const joinInfo = entityJoinBuffer[i];
      if (joinInfo.ticksRemaining === 0) {
         entityTypes[joinInfo.entity] = joinInfo.entityConfig.entityType;
         entityLayers[joinInfo.entity] = joinInfo.layer;
         entitySpawnTicks[joinInfo.entity] = ticks;

         // Add lights
         for (const lightCreationInfo of joinInfo.entityConfig.lights) {
            attachLightToHitbox(lightCreationInfo.light, lightCreationInfo.attachedHitbox, joinInfo.entity);
         }

         finalPushedIdx = i;
      } else if (shouldTickJoinInfos) {
         joinInfo.ticksRemaining--;
      }
   }
   
   const componentArrayFinalJoiningIndexes = {} as Record<ServerComponentType, number | null>;
   
   // Push components
   for (let i = 0; i < ComponentArrays.length; i++) {
      const componentArray = ComponentArrays[i];
      componentArray.pushComponentsFromBuffer();

      const finalJoiningIdx = componentArray.getFinalJoiningBufferIdx();
      componentArrayFinalJoiningIndexes[componentArray.componentType] = finalJoiningIdx;
      
      if (shouldTickJoinInfos) {
         componentArray.tickJoinInfos(finalJoiningIdx);
      }
   }

   // Do this before the onJoin function so that child configs get registered to the parent transformComponetns in time for the onJoin functions
   if (finalPushedIdx !== undefined) {
      // Check if there are any entities which are immediately being carried or have children
      for (let i = 0; i <= finalPushedIdx; i++) {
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
               for (let j = 0; j <= finalPushedIdx; j++) {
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

      // Clear pushed entities from queue
      const numPushedEntities = finalPushedIdx + 1;
      entityJoinBuffer.splice(0, numPushedEntities);
   }

   // Once all new components are added, call on join functions and clear buffers
   for (let i = 0; i < ComponentArrays.length; i++) {
      const componentArray = ComponentArrays[i];

      // NOTE: For this to work correctly, a component should never be inserted at
      // or before the final joining idx by an onJoin function.

      const finalJoiningIdx = componentArrayFinalJoiningIndexes[componentArray.componentType];
      
      const onJoin = componentArray.onJoin;
      if (onJoin !== undefined && finalJoiningIdx !== null) {
         const componentBufferIDs = componentArray.getComponentBufferIDs();

         for (let j = 0; j <= finalJoiningIdx; j++) {
            const entityID = componentBufferIDs[j];
            onJoin(entityID);
         }
      }

      componentArray.clearJoinedComponents(finalJoiningIdx);
   }
}

// @Hack? joinDelayTicks is really only used for guardian gem smash attack
export function createEntity<ComponentTypes extends ServerComponentType>(entityConfig: EntityConfig, layer: Layer, joinDelayTicks: number): Entity {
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
   
   // Add to component array buffers
   for (let i = 0; i < componentTypes.length; i++) {
      const componentType = componentTypes[i];
      const component = entityConfig.components[i]!;

      const componentArray = componentArrayRecord[componentType] as ComponentArray<object, ComponentTypes>;
      componentArray.addComponentToBuffer(entity, component, joinDelayTicks);
   }

   addEntityToJoinBuffer(entity, entityConfig, layer, componentTypes, joinDelayTicks);

   // @Hack? Should the child configs just be handled on the entity config when adding it to the world?
   if (entityConfig.childConfigs !== undefined) {
      for (const childConfig of entityConfig.childConfigs) {
         createEntity(childConfig.entityConfig, layer, joinDelayTicks);
      }
   }

   return entity;
}

export function freezeEntity(entity: Entity): void {
   const entityType = getEntityType(entity);
   const componentTypes = getEntityComponentTypes(entityType);

   const componentArrayRecord = getComponentArrayRecord();
   
   // Remove from component arrays
   for (let i = 0; i < componentTypes.length; i++) {
      const componentType = componentTypes[i];
      
      const componentArray = componentArrayRecord[componentType];
      componentArray.removeComponent(entity);
   }
}

export function unfreezeEntity(): void {

}

/**
 * Creates the entity and immediately adds it to the board, forgoeing the entity join queue system.
 * THIS FUNCTION IS TO BE USED IN VERY SPECIFIC PLACES, NOT TO BE MEDDLED WITH!! DO NOT YOU THIKN ABOUT IT!! createEntity IS FINE N DANDY!!!!!!!!
 */
export function createEntityImmediate<ComponentTypes extends ServerComponentType>(entityConfig: EntityConfig, layer: Layer): Entity {
   // NOTE: The logic in here should be mirrored with the pushEntityJoinBuffer function. Changes should be made to both functions at once

   const entity = entityIDCounter++;

   const componentTypes = getEntityComponentTypes(entityConfig.entityType);
   const componentArrayRecord = getComponentArrayRecord();

   // Run initialise functions
   for (let i = 0; i < componentTypes.length; i++) {
      const componentType = componentTypes[i];
      const componentArray = componentArrayRecord[componentType];

      if (componentArray.onInitialise !== undefined) {
         // @Cleanup: first 2 parameters can be combined
         componentArray.onInitialise(entityConfig, entity, layer);
      }
   }

   entityTypes[entity] = entityConfig.entityType;
   entityLayers[entity] = layer;
   entitySpawnTicks[entity] = ticks;

   // Add lights
   for (const lightCreationInfo of entityConfig.lights) {
      attachLightToHitbox(lightCreationInfo.light, lightCreationInfo.attachedHitbox, entity);
   }

   for (let i = 0; i < componentTypes.length; i++) {
      const componentType = componentTypes[i];
      const component = entityConfig.components[i]!;

      const componentArray = componentArrayRecord[componentType] as ComponentArray<object, ComponentTypes>;
      componentArray.addComponent(entity, component);
   }

   const attachInfo = entityConfig.attachInfo;
   if (attachInfo !== undefined) {
      if (entityConfigAttachInfoIsTethered(attachInfo)) {
         attachEntityWithTether(entity, attachInfo.parentHitbox.entity, attachInfo.parentHitbox, attachInfo.idealDistance, attachInfo.springConstant, attachInfo.damping, attachInfo.isPartOfParent);
      } else {
         attachHitboxRaw(attachInfo.attachedHitbox, attachInfo.parentHitbox, attachInfo.isPartOfParent);
         console.log(attachInfo.parentHitbox.rootEntity);
      }
   }

   // @Hack? Should the child configs just be handled on the entity config when adding it to the world?
   const childConfigs = entityConfig.childConfigs;
   if (childConfigs !== undefined) {
      for (const childConfig of childConfigs) {
         createEntityImmediate(childConfig.entityConfig, layer);
         attachHitboxRaw(childConfig.attachedHitbox, childConfig.parentHitbox, childConfig.isPartOfParent);
      }
   }

   for (const componentType of componentTypes) {
      const componentArray = componentArrayRecord[componentType] as ComponentArray<object, ComponentTypes>;

      const onJoin = componentArray.onJoin;
      if (onJoin !== undefined) {
         onJoin(entity);
      }
   }

   return entity;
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

export function addEntityToJoinBuffer(entity: Entity, entityConfig: EntityConfig, layer: Layer, entityComponentTypes: readonly ServerComponentType[], joinDelayTicks: number): void {
   // Find a spot for the entity
   
   const joinInfo: EntityJoinInfo = {
      entity: entity,
      entityConfig: entityConfig,
      layer: layer,
      entityComponentTypes: entityComponentTypes,
      ticksRemaining: joinDelayTicks
   };

   // Find a spot for the entity
   let insertIdx = entityJoinBuffer.length;
   // @Speed: use binary sort if it matters
   for (let i = 0; i < entityJoinBuffer.length; i++) {
      if (entityJoinBuffer[i].ticksRemaining > joinDelayTicks) {
         insertIdx = i;
         break;
      }
   }
   entityJoinBuffer.splice(insertIdx, 0, joinInfo);
}

export function tickEntities(): void {
   const gameTicks = getGameTicks();
   for (const componentArray of ComponentArrays) {
      if (componentArray.onTick !== undefined && gameTicks % componentArray.onTick.tickInterval === 0) {
         const func = componentArray.onTick.func;
         for (let i = 0; i < componentArray.activeEntities.length; i++) {
            const entity = componentArray.activeEntities[i];
            func(entity);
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