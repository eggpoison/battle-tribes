import { Entity } from "../../../shared/src/entities";
import { Settings } from "../../../shared/src/settings";
import { updateTextNumbers } from "./text-canvas";
import { playRiverSounds, updateSounds } from "./sound";
import { attemptToResearch, updateResearchOrb } from "./research";
import { updateEntitySelections } from "./entity-selection";
import { updateTechTreeItems } from "./rendering/webgl/tech-tree-item-rendering";
import { createCollapseParticles } from "./collapses";
import { updateSlimeTrails } from "./rendering/webgl/slime-trail-rendering";
import { updateDebugEntity } from "./entity-debugging";
import { playerInstance } from "./player";
import { resolveCollisions } from "./collision";
import { renderGame } from "./rendering/render";
import { renderFPSGraph, updateFrameMetrics } from "./rendering/webgl/fps-graph-rendering";
import { updatePlayerMovement } from "./player-action-handling";
import { sendPlayerDataPacket } from "./networking/packet-sending/player-data-packet";
import { updateParticles } from "./rendering/webgl/particle-rendering";
import { getEntityComponentArrays } from "./entity-components/component-types";
import { getEntityType, } from "./world";
import { cleanupEvents, setupEvents } from "./event-handling";
import { initialiseToFirstSnapshot, updateSnapshots } from "./networking/snapshots";
import { updateTickCallbacks } from "./tick-callbacks";
import { COMPONENT_ARRAYS } from "./entity-components/component-registry";
import { openGameScreen } from "../ui/GameScreen";
import { closeLoadingScreen } from "../ui/LoadingScreen";
import { nerdVisionIsVisible } from "../ui/game/dev/NerdVision";
import { getInventory, InventoryComponentArray } from "./entity-components/server-components/InventoryComponent";
import { InventoryName } from "../../../shared/src/items/items";
import { TransformComponentArray } from "./entity-components/server-components/TransformComponent";

let lastFrameTime = 0;

let playerPacketAccumulator = 0;

let runFrameHandle: number;

export function startGame(time: number): void {
   setupEvents();
   initialiseToFirstSnapshot();
   
   // Done after as openGameScreen requires information about the player
   closeLoadingScreen();
   openGameScreen();

   frameLoop(time); // Start the game loop
}

export function stopGame(): void {
   cleanupEvents();
   cancelAnimationFrame(runFrameHandle);
}

function tickEntities(): void {
   for (const componentArray of COMPONENT_ARRAYS) {
      if (componentArray.onTick !== undefined) {
         for (const entity of componentArray.activeEntities) {
            componentArray.onTick(entity);
         }
      }
      
      componentArray.deactivateQueue();
   }
}

function updateClientSimulatedEntities(): void {
   if (playerInstance === null) {
      return;
   }
   
   // @CLEANUP copynpaste logic. @Location feels wrong to be here

   const inventoryComponent = InventoryComponentArray.getComponent(playerInstance);
   const hotbarInventory = getInventory(inventoryComponent, InventoryName.hotbar)!;
   const offhandInventory = getInventory(inventoryComponent, InventoryName.offhand)!;
   // @Garbage
   const entities: Entity[] = [playerInstance];
   for (const inventory of [hotbarInventory, offhandInventory]) {
      for (const item of inventory.items) {
         for (const itemEntity of item.entities) {
            // @HACK to see if they're shelved
            const transformComponent = TransformComponentArray.getComponent(itemEntity);
            const hitbox = transformComponent.hitboxes[0];
            if (hitbox.parent !== null) {
               entities.push(hitbox.entity);
            }
         }
      }
   }

   for (const entity of entities) {
      const componentArrays = getEntityComponentArrays(getEntityType(entity));
      for (const componentArray of componentArrays) {
         if (componentArray.onUpdate !== undefined) {
            componentArray.onUpdate(entity);
         }
      }
   }
}

export function updateGame(): void {
   // Call this outside of the check which makes sure the player is in-client, cuz we want the movement intention to update too!
   updatePlayerMovement();

   updateClientSimulatedEntities();

   // Tick all entities (cuz the client interp loop is based on the network update rate not the tick rate)
   // @Incomplete @Bug THAT"S ACTUALLY BAD, the fact that the client interp loop is based on the network update rate. Cuz it means when the server is lagging the player is still moving at the same speeds when they should be being slowed.
   tickEntities();

   resolveCollisions();
   
   updateResearchOrb();
   attemptToResearch();

   updateEntitySelections();

   updateTechTreeItems();
   
   updateSounds();
   playRiverSounds();

   createCollapseParticles();
   updateSlimeTrails();

   updateTextNumbers();
   updateTickCallbacks();
   updateParticles();

   if (__DEV__) {
      updateDebugEntity();
   }
}

function frameLoop(frameStartTime: number): void {
   const deltaTimeMS = frameStartTime - lastFrameTime;
   lastFrameTime = frameStartTime;

   const info = updateSnapshots(deltaTimeMS);

   // Packet send loop
   playerPacketAccumulator += info.deltaTick;
   while (playerPacketAccumulator >= Settings.TICK_RATE / Settings.CLIENT_PACKET_SEND_RATE) {
      sendPlayerDataPacket();
      playerPacketAccumulator -= Settings.TICK_RATE / Settings.CLIENT_PACKET_SEND_RATE;
   }

   for (let i = 0; i < info.numGameUpdates; i++) {
      updateGame();
   }

   renderGame(info.clientInterp, info.serverInterp);

   if (__DEV__) {
      const frameEndTime = performance.now();
      updateFrameMetrics(frameStartTime, frameEndTime);
      if (nerdVisionIsVisible()) {
         renderFPSGraph(frameEndTime);
      }
   }

   runFrameHandle = requestAnimationFrame(frameLoop);
}