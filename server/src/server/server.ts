import { VisibleChunkBounds } from "../../../shared/dist/client-server-types.js";
import { CowSpecies, Entity, EntityType } from "../../../shared/dist/entities.js";
import { PacketReader, ClientPacketType } from "../../../shared/dist/packets.js";
import { Settings } from "../../../shared/dist/settings.js";
import { TribeType } from "../../../shared/dist/tribes.js";
import { Point, randInt } from "../../../shared/dist/utils.js";
import WebSocket, { WebSocketServer } from "ws";
import { runSpawnAttempt, spawnInitialEntities } from "../entity-spawning.js";
import Tribe from "../Tribe.js";
import SRandom from "../SRandom.js";
import { updateDynamicPathfindingNodes } from "../pathfinding.js";
import { updateGrassBlockers } from "../grass-blockers.js";
import { broadcastSimulationStatus, createGameDataPacket } from "./packet-sending.js";
import PlayerClient from "./PlayerClient.js";
import { addPlayerClient, generatePlayerSpawnPosition, getPlayerClients, handlePlayerDisconnect, processCommandPacket, resetDirtyEntities } from "./player-clients.js";
import { createPlayerConfig } from "../entities/tribes/player.js";
import { processAcquireTamingSkillPacket, processActivatePacket, processAnimalStaffFollowCommandPacket, processAscendPacket, processEndEntityInteractionPacket, processCompleteTamingTierPacket, processDeactivatePacket, processDevChangeTribeTypePacket, processDevCreateTribePacket, processDevGiveItemPacket, processDevGiveTitlePacket, processDevRemoveTitlePacket, processDevSetViewedSpawnDistribution, processDismountCarrySlotPacket, processEntitySummonPacket, processForceAcquireTamingSkillPacket, processForceCompleteTamingTierPacket, processForceUnlockTechPacket, processItemDropPacket, processItemPickupPacket, processItemReleasePacket, processItemTransferPacket, processModifyBuildingPacket, processMountCarrySlotPacket, processStartEntityInteractionPacket, processPickUpEntityPacket, processPlaceBlueprintPacket, processPlayerAttackPacket, processPlayerCraftingPacket, processPlayerDataPacket, processRecruitTribesmanPacket, processRenameAnimalPacket, processRespawnPacket, processRespondToTitleOfferPacket, processSelectTechPacket, processSetAttackTargetPacket, processSetAutogiveBaseResourcesPacket, processSetCarryTargetPacket, processSetDebugEntityPacket, processSetMoveTargetPositionPacket, processSetSignMessagePacket, processSetSpectatingPositionPacket, processSpectateEntityPacket, processStartItemUsePacket, processStopItemUsePacket, processStructureInteractPacket, processStructureUninteractPacket, processSyncRequestPacket, processTechStudyPacket, processTechUnlockPacket, processToggleSimulationPacket, processTPToEntityPacket, processUseItemPacket, receiveChatMessagePacket, receiveSelectRiderDepositLocation } from "./packet-receiving.js";
import { SpikesComponentArray } from "../components/SpikesComponent.js";
import { TribeComponentArray } from "../components/TribeComponent.js";
import { TransformComponentArray } from "../components/TransformComponent.js";
import { forceMaxGrowAllIceSpikes } from "../components/IceSpikesComponent.js";
import { sortComponentArrays } from "../components/ComponentArray.js";
import { destroyFlaggedEntities, entityExists, getEntityLayer, pushEntityJoinBuffer, tickGameTime, tickEntities, generateLayers, markNearbyDestroyedEntities, createEntity, getGameTicks, tickIntervalHasPassed, surfaceLayer, layers, getEntityType, undergroundLayer } from "../world.js";
import { resolveEntityCollisions } from "../collision-detection.js";
import { runCollapses } from "../collapses.js";
import { updateTribes } from "../tribes.js";
import { generateReeds } from "../world-generation/reed-generation.js";
import { riverMainTiles } from "../world-generation/surface-layer-generation.js";
import { updateWind } from "../wind.js";
import { applyAngularConstraints, applyAngularTethers, applyTethers } from "../tethers.js";
import { generateGrassStrands } from "../world-generation/grass-generation.js";
import { Hitbox } from "../hitboxes.js";
import { generateDecorations } from "../world-generation/decoration-generation.js";
import { createDevGameDataPacket } from "./dev-packets.js";
import { createCowConfig } from "../entities/mobs/cow.js";
import { TamingComponent, TamingComponentArray } from "../components/TamingComponent.js";
import { ServerComponentType } from "../../../shared/dist/components.js";
import { getTamingSkill, TamingSkillID } from "../../../shared/dist/taming.js";
import { getConfigComponent, getConfigTransformComponent } from "../components.js";
import { getEntityComponentTypes } from "../entity-component-types.js";
import { createTribeWorkerConfig } from "../entities/tribes/tribe-worker.js";
import { createTukmokConfig } from "../entities/tundra/tukmok.js";
import { createKrumblidConfig } from "../entities/mobs/krumblid.js";
import { createOkrenConfig } from "../entities/desert/okren.js";
import { OkrenAgeStage } from "../components/OkrenComponent.js";

/*

Reference for future self:
node --prof-process isolate-0xnnnnnnnnnnnn-v8.log > processed.txt

NODE_OPTIONS="--cpu-prof --cpu-prof-dir=. --cpu-prof-name=gameserver.cpuprofile" npx tsx src/server/server.ts
*/

const entityIsHiddenFromPlayer = (entity: Entity, playerTribe: Tribe): boolean => {
   if (SpikesComponentArray.hasComponent(entity) && TribeComponentArray.hasComponent(entity)) {
      const tribeComponent = TribeComponentArray.getComponent(entity);
      const spikesComponent = SpikesComponentArray.getComponent(entity);
      
      if (spikesComponent.isCovered && tribeComponent.tribe !== playerTribe) {
         return true;
      }
   }

   return false;
}

const addHitboxHeirarchyToEntities = (playerClient: PlayerClient, entitiesToSend: Set<Entity>, hitbox: Hitbox): void => {
   entitiesToSend.add(hitbox.entity);
   for (const child of hitbox.children) {
      addHitboxHeirarchyToEntities(playerClient, entitiesToSend, child);
   }
}

const getPlayerVisibleEntities = (playerClient: PlayerClient): Set<Entity> => {
   const layer = playerClient.lastLayer;

   const visibleEntities = new Set<Entity>();
   
   const minVisibleX = playerClient.minVisibleX;
   const maxVisibleX = playerClient.maxVisibleX;
   const minVisibleY = playerClient.minVisibleY;
   const maxVisibleY = playerClient.maxVisibleY;
   
   for (let chunkY = playerClient.minVisibleChunkY; chunkY <= playerClient.maxVisibleChunkY; chunkY++) {
      for (let chunkX = playerClient.minVisibleChunkX; chunkX <= playerClient.maxVisibleChunkX; chunkX++) {
         const chunk = layer.getChunk(chunkX, chunkY);
         const entities = chunk.entities;

         for (let i = 0; i < entities.length; i++) {
            const entity = entities[i];
            if (entityIsHiddenFromPlayer(entity, playerClient.tribe)) {
               continue;
            }

            const transformComponent = TransformComponentArray.getComponent(entity);
            // The entity's bounding area needs to be fully contained in the visible area (so that no hitboxes are over unsent tiles for the client)
            if (transformComponent.boundingAreaMinX >= minVisibleX && transformComponent.boundingAreaMaxX <= maxVisibleX && transformComponent.boundingAreaMinY >= minVisibleY && transformComponent.boundingAreaMaxY <= maxVisibleY) {
               // Add the roots of the entity
               const rootHitboxes = transformComponent.rootHitboxes;
               for (let j = 0; j < rootHitboxes.length; j++) {
                  const rootHitbox = rootHitboxes[j];
                  const rootEntity = rootHitbox.rootEntity;
                  const rootTransformComponent = TransformComponentArray.getComponent(rootEntity);
                  // @Cleanup lolllllllll
                  for (const rootRootHitbox of rootTransformComponent.rootHitboxes) {
                     addHitboxHeirarchyToEntities(playerClient, visibleEntities, rootRootHitbox);
                  }
               }
            }
         }
      }
   }

   return visibleEntities;
}

// @Cleanup: Remove class, just have functions
/** Communicates between the server and players */
class GameServer {
   private server: WebSocketServer | null = null;

   private tickInterval: NodeJS.Timeout | undefined;

   public trackedEntityID = 0;

   public isRunning = false;
   public isSimulating = true;

   public setTrackedGameObject(id: number): void {
      SERVER.trackedEntityID = id;
   }

   public async start(): Promise<void> {
      // Seed the random number generator
      // if (OPTIONS.inBenchmarkMode) {
      //    SRandom.seed(40404040404);
      // } else {
         // SRandom.seed(randInt(0, Number.MAX_SAFE_INTEGER));
         SRandom.seed(6027994568880011);
      // }

      // SRandom.seed(2845700342);

      // Desert:
      // SRandom.seed(2767843904);

      // Tundra:
      // SRandom.seed(2763196645);

      // Cave:
      // SRandom.seed(2950872542);

      // br river
      // SRandom.seed(9028422602);

      // slime goop
      // SRandom.seed(2965725785);

      // terrain morph shit
      // SRandom.seed(2131378176);

      const builtinRandomFunc = Math.random;
      Math.random = () => SRandom.next();

      // Setup
      sortComponentArrays();
      generateLayers();
      generateReeds(surfaceLayer, riverMainTiles);

      spawnInitialEntities();
      forceMaxGrowAllIceSpikes();
      generateGrassStrands();
      generateDecorations();
      // spawnGuardians();

      Math.random = builtinRandomFunc;

      this.server = new WebSocketServer({
         port: Settings.SERVER_PORT
      });

      // Handle player connections
      this.server.on("connection", (socket: WebSocket) => {
         let playerClient: PlayerClient | undefined;

         socket.on("close", () => {
            // If the connection closes before the intial player data is sent then the player client will be undefined
            if (playerClient !== undefined) {
               handlePlayerDisconnect(playerClient);
            }
         });
         
         socket.on("message", (message: Buffer) => {
            const reader = new PacketReader(message.buffer as ArrayBuffer, message.byteOffset);
            const packetType: ClientPacketType = reader.readNumber();

            if (packetType === ClientPacketType.initialPlayerData) {
               const username = reader.readString();
               // @Temporary
               const tribeType = reader.readNumber() as TribeType;
               const deviceAspectRatio = reader.readNumber();

               const isSpectating = reader.readBool();

               // const spawnPosition = generatePlayerSpawnPosition(tribeType);
               // const spawnPosition = new Point(8775, 5067);
               // const spawnPosition = new Point(9520, 5167);
               const spawnPosition = new Point(6254 - 200, 7975 - 200);
   
               const tribe = new Tribe(tribeType, false, spawnPosition.copy());
               // @TEMPORARY @HACK
               // const layer = isSpectating ? undergroundLayer : surfaceLayer;
               const layer = surfaceLayer;
   
               // @Temporary @Incomplete
               const isDev = true;

               playerClient = new PlayerClient(socket, tribe, layer, deviceAspectRatio, spawnPosition, 0, username, isSpectating, isDev);
   
               if (!isSpectating) {
                  const config = createPlayerConfig(spawnPosition.x, spawnPosition.y, 0, tribe, playerClient);
                  const PLAY = createEntity(config, layer, 0);

                  let currX = spawnPosition.x;
                  let currY = spawnPosition.y;



                  // const E = createTukmokConfig(spawnPosition.x + 100, spawnPosition.y, 0);
                  // for (const e of E) {
                  //    createEntity(e, layer, 0);
                  // }

                  setTimeout(() => {
                     for (let i = 0; i < 4; i++) {
                        switch (i) {
                           case 0: {
                              currX -= 300;
                              currY -= 60;
                              break;
                           }
                           default: {
                              currX -= 150;
                              currY -= 60;
                           }
                        }

                        const okren = createOkrenConfig(currX, currY, 0, OkrenAgeStage.adult);
                        const tamingComponent = getConfigComponent(okren.components, getEntityComponentTypes(EntityType.cow), ServerComponentType.taming);
                        tamingComponent.tamingTier = 2;
                        tamingComponent.tameTribe = tribe;
                        tamingComponent.acquiredSkills.push(getTamingSkill(TamingSkillID.follow));
                        tamingComponent.acquiredSkills.push(getTamingSkill(TamingSkillID.attack));
                        createEntity(okren, layer, 0);
                     }
                  }, 3000);
               }

               // @SQUEAM
               setTimeout(() => {
                  if (username === "Clementus") {
                     const config = createCowConfig(spawnPosition.x + 200, spawnPosition.y, 0, CowSpecies.brown);
                     const tamingComponent = getConfigComponent(config.components, getEntityComponentTypes(EntityType.cow), ServerComponentType.taming);
                     tamingComponent.tameTribe = tribe;
                     tamingComponent.acquiredSkills.push(getTamingSkill(TamingSkillID.riding));
                     createEntity(config, layer, 0);

                     for (let i = 0; i < 2; i++) {
                        const layer = undergroundLayer;
                        
                        const x = i === 0 ? 8814 : 8748;
                        const y = i === 0 ? 7530 : 7177;
                        const angle = i === 0 ? Math.PI * 1.25 : Math.PI * 1.7;
                        const tribesman = createTribeWorkerConfig(x, y, 0, tribe);
                        const tribesmanTransformComponent = getConfigTransformComponent(tribesman.components);
                        
                        const cow = createCowConfig(x, y, angle, CowSpecies.brown);
                        const transformComponent = getConfigTransformComponent(cow.components);
                        const tamingComponent = getConfigComponent(cow.components, getEntityComponentTypes(EntityType.cow), ServerComponentType.taming);
                        tamingComponent.tameTribe = tribe;
                        tamingComponent.acquiredSkills.push(getTamingSkill(TamingSkillID.riding));
                        cow.childConfigs = [{
                           entityConfig: tribesman,
                           attachedHitbox: tribesmanTransformComponent.hitboxes[0],
                           isPartOfParent: false,
                           parentHitbox: transformComponent.hitboxes[0]
                        }];
                        createEntity(cow, layer, 0);
                     }
                  }
               }, 1000);
               
               addPlayerClient(playerClient, surfaceLayer, spawnPosition.x, spawnPosition.y);

               return;
            }

            if (playerClient === undefined) {
               return;
            }
            
            // @Cleanup: so weird to have this in server.ts
            switch (packetType) {
               case ClientPacketType.playerData:                    processPlayerDataPacket(playerClient, reader); break;
               case ClientPacketType.activate:                      processActivatePacket(playerClient); break;
               case ClientPacketType.deactivate:                    processDeactivatePacket(playerClient); break;
               case ClientPacketType.syncRequest:                   processSyncRequestPacket(playerClient); break;
               case ClientPacketType.attack:                        processPlayerAttackPacket(playerClient, reader); break;
               case ClientPacketType.devGiveItem:                   processDevGiveItemPacket(playerClient, reader); break;
               case ClientPacketType.respawn:                       processRespawnPacket(playerClient); break;
               case ClientPacketType.startItemUse:                  processStartItemUsePacket(playerClient, reader); break;
               case ClientPacketType.useItem:                       processUseItemPacket(playerClient, reader); break;
               case ClientPacketType.stopItemUse:                   processStopItemUsePacket(playerClient); break;
               case ClientPacketType.dropItem:                      processItemDropPacket(playerClient, reader); break;
               case ClientPacketType.itemPickup:                    processItemPickupPacket(playerClient, reader); break;
               case ClientPacketType.itemTransfer:                  processItemTransferPacket(playerClient, reader); break;
               case ClientPacketType.itemRelease:                   processItemReleasePacket(playerClient, reader); break;
               case ClientPacketType.summonEntity:                  processEntitySummonPacket(playerClient, reader); break;
               case ClientPacketType.toggleSimulation:              processToggleSimulationPacket(playerClient, reader); break;
               case ClientPacketType.placeBlueprint:                processPlaceBlueprintPacket(playerClient, reader); break;
               case ClientPacketType.craftItem:                     processPlayerCraftingPacket(playerClient, reader); break;
               case ClientPacketType.ascend:                        processAscendPacket(playerClient); break;
               case ClientPacketType.devSetDebugEntity:             processSetDebugEntityPacket(reader); break;
               case ClientPacketType.devTPToEntity:                 processTPToEntityPacket(playerClient, reader); break;
               case ClientPacketType.devSpectateEntity:             processSpectateEntityPacket(playerClient, reader); break;
               case ClientPacketType.devSetAutogiveBaseResource:    processSetAutogiveBaseResourcesPacket(reader); break;
               case ClientPacketType.structureInteract:             processStructureInteractPacket(playerClient, reader); break;
               case ClientPacketType.unlockTech:                    processTechUnlockPacket(playerClient, reader); break;
               case ClientPacketType.selectTech:                    processSelectTechPacket(playerClient, reader); break;
               case ClientPacketType.studyTech:                     processTechStudyPacket(playerClient, reader); break;
               case ClientPacketType.animalStaffFollowCommand:      processAnimalStaffFollowCommandPacket(playerClient, reader); break;
               case ClientPacketType.mountCarrySlot:                processMountCarrySlotPacket(playerClient, reader); break;
               case ClientPacketType.dismountCarrySlot:             processDismountCarrySlotPacket(playerClient); break;
               case ClientPacketType.pickUpEntity:                  processPickUpEntityPacket(playerClient, reader); break;
               case ClientPacketType.modifyBuilding:                processModifyBuildingPacket(playerClient, reader); break;
               case ClientPacketType.setMoveTargetPosition:         processSetMoveTargetPositionPacket(playerClient, reader); break;
               case ClientPacketType.setCarryTarget:                processSetCarryTargetPacket(playerClient, reader); break;
               case ClientPacketType.selectRiderDepositLocation:    receiveSelectRiderDepositLocation(reader); break;
               case ClientPacketType.setAttackTarget:               processSetAttackTargetPacket(playerClient, reader); break;
               case ClientPacketType.completeTamingTier:            processCompleteTamingTierPacket(playerClient, reader); break;
               case ClientPacketType.forceCompleteTamingTier:       processForceCompleteTamingTierPacket(playerClient, reader); break;
               case ClientPacketType.acquireTamingSkill:            processAcquireTamingSkillPacket(playerClient, reader); break;
               case ClientPacketType.forceAcquireTamingSkill:       processForceAcquireTamingSkillPacket(playerClient, reader); break;
               case ClientPacketType.setSpectatingPosition:         processSetSpectatingPositionPacket(playerClient, reader); break;
               case ClientPacketType.devSetViewedSpawnDistribution: processDevSetViewedSpawnDistribution(playerClient, reader); break;
               case ClientPacketType.setSignMessage:                processSetSignMessagePacket(reader); break;
               case ClientPacketType.renameAnimal:                  processRenameAnimalPacket(reader); break;
               case ClientPacketType.chatMessage:                   receiveChatMessagePacket(reader, playerClient); break;
               case ClientPacketType.forceUnlockTech:               processForceUnlockTechPacket(playerClient, reader); break;
               case ClientPacketType.structureUninteract:           processStructureUninteractPacket(playerClient, reader); break;
               case ClientPacketType.recruitTribesman:              processRecruitTribesmanPacket(playerClient, reader); break;
               case ClientPacketType.respondToTitleOffer:           processRespondToTitleOfferPacket(playerClient, reader); break;
               case ClientPacketType.devGiveTitle:                  processDevGiveTitlePacket(playerClient, reader); break;
               case ClientPacketType.devRemoveTitle:                processDevRemoveTitlePacket(playerClient, reader); break;
               case ClientPacketType.devCreateTribe:                processDevCreateTribePacket(); break;
               case ClientPacketType.devChangeTribeType:            processDevChangeTribeTypePacket(reader); break;
               case ClientPacketType.terminalCommand:               processCommandPacket(playerClient, reader); break;
               case ClientPacketType.startEntityInteraction:        processStartEntityInteractionPacket(playerClient, reader); break;
               case ClientPacketType.endEntityInteraction:          processEndEntityInteractionPacket(playerClient, reader); break;
               default: {
                  console.log("Unknown packet type: " + packetType);
               }
            }
         });
      });

      SERVER.isRunning = true;
      
      if (SERVER.tickInterval === undefined) {
         console.log("Server started on port " + Settings.SERVER_PORT);
         // @SQUEAM to test low TPS scenario
         setInterval(SERVER.tick, 1000 / Settings.TICK_RATE);
         // setInterval(SERVER.tick, 1000 / Settings.TICK_RATE * 2);
      }
   }

   private async tick(): Promise<void> {
      // These are done before each tick to account for player packets causing entities to be removed/added between ticks.
      pushEntityJoinBuffer(false);
      markNearbyDestroyedEntities();
      destroyFlaggedEntities();

      if (SERVER.isSimulating) {
         updateTribes();
         
         updateGrassBlockers();
         runCollapses();

         updateWind();
         
         tickEntities();
         
         applyTethers();
         applyAngularTethers();
         applyAngularConstraints();

         updateDynamicPathfindingNodes();

         for (const layer of layers) {
            resolveEntityCollisions(layer);
         }
         
         // if (getGameTicks() % Settings.TICK_RATE === 0) {
            // @Incomplete
            // updateResourceDistributions();
            runSpawnAttempt();
         // }

         // @Bug @Incomplete: Called twice!!!!
         updateTribes();
         
         pushEntityJoinBuffer(true);
      } else {
         // If not simulating, regularly broadcast as such to all players
         if (tickIntervalHasPassed(0.5)) {
            broadcastSimulationStatus(SERVER.isSimulating);
         }
      }

      // @HUH????
      if (getGameTicks() % 2 === 0) {
         destroyFlaggedEntities();
      }

      markNearbyDestroyedEntities();

      // @HACKKK @HACK only works for this specific network send rate!!
      // seems to reduce jitters, cuz there were some moments when packets were sent at server ticks with a diff 3 instead of 2.
      // @INCOMPLETE ^^^ investigate that!!! It should look smooth even with a tick send interval of 5!
      if (getGameTicks() % 2 === 0) {
         SERVER.sendGameDataPackets();
      }
      // const deltaTime = tickTime - lastTickTime;
      // packetSendTimer -= deltaTime;
      // if (packetSendTimer <= 0) {
      //    SERVER.sendGameDataPackets();
      //    while (packetSendTimer <= 0) {
      //       packetSendTimer += 1000 / Settings.SERVER_PACKET_SEND_RATE;
      //    }
      // }

      destroyFlaggedEntities();

      // Update server ticks and time
      // This is done at the end of the tick so that information sent by players is associated with the next tick to run
      tickGameTime();
   }

   // @Cleanup: maybe move this function to player-clients?
   /** Send data about the server to all players */
   public sendGameDataPackets(): void {
      if (this.server === null) return;
      
      // @Cleanup: should this all be in this file?
      
      const playerClients = getPlayerClients();
      for (let i = 0; i < playerClients.length; i++) {
         const playerClient = playerClients[i];
         if (!playerClient.isActive) {
            continue;
         }

         // @Cleanup: so much logic here shouldn't be in the main server.ts file.

         const viewedEntity = playerClient.cameraSubject;

         // Update player client info
         if (entityExists(viewedEntity)) {
            const transformComponent = TransformComponentArray.getComponent(viewedEntity);
            const hitbox = transformComponent.hitboxes[0];
            playerClient.updatePosition(hitbox.box.posX, hitbox.box.posY);

            playerClient.lastLayer = getEntityLayer(viewedEntity);
         }
      
         const visibleEntities = getPlayerVisibleEntities(playerClient);
         
         const entitiesToSend = new Set<Entity>();

         // Always send the viewed entity (if alive)
         if (entityExists(viewedEntity)) {
            entitiesToSend.add(viewedEntity);
         }
         // Also always add the player instance. This is so that the player instance can fly far away from the spectated entity and not make the client die
         if (entityExists(playerClient.instance)) {
            entitiesToSend.add(playerClient.instance);
         }

         // Add newly visible entities
         for (const entity of visibleEntities) {
            if (!playerClient.visibleEntities.has(entity)) {
               entitiesToSend.add(entity);
            }
         }

         // Add removed entities - any entity that was previously visible but no longer.
         const removedEntities: Entity[] = [];
         for (const entity of playerClient.visibleEntities) {
            if (!visibleEntities.has(entity)) {
               removedEntities.push(entity);
            }
         }

         // Send dirty entities
         for (const entity of playerClient.visibleDirtiedEntities) {
            // Sometimes entities are simultaneously removed from the board and on the visible dirtied list, this catches that
            if (entityExists(entity)) {
               entitiesToSend.add(entity);
            }
         }
         
         const nearbyRenderChunks = playerClient.calculateNearbyRenderChunks();

         const newRenderChunks: number[] = [];
         const oldRenderChunks: number[] = [];
         // Add new render chunks
         for (let i = 0; i < nearbyRenderChunks.length; i++) {
            const renderChunkIdx = nearbyRenderChunks[i];

            if (playerClient.nearbyRenderChunks.indexOf(renderChunkIdx) === -1) {
               newRenderChunks.push(renderChunkIdx);
               playerClient.nearbyRenderChunks.push(renderChunkIdx);
            }
         }
         // Remove old render chunks
         for (let i = 0; i < playerClient.nearbyRenderChunks.length; i++) {
            const renderChunkIdx = playerClient.nearbyRenderChunks[i];

            if (nearbyRenderChunks.indexOf(renderChunkIdx) === -1) {
               oldRenderChunks.push(renderChunkIdx);
               playerClient.nearbyRenderChunks.splice(i, 1);
               i--;
            }
         }
         
         // Send the game data to the player
         playerClient.visibleEntities = visibleEntities; // Done just before creating the game data packet, as adding the lights data requires .visibleEntities to be up-to-date.
         const gameDataPacket = createGameDataPacket(playerClient, entitiesToSend, removedEntities, newRenderChunks, oldRenderChunks);
         playerClient.socket.send(gameDataPacket);

         // @Cleanup: should these be here?
         playerClient.visibleHits = [];
         playerClient.playerKnockbacks = [];
         playerClient.heals = [];
         playerClient.orbCompletes = [];
         playerClient.hasPickedUpItem = false;
         playerClient.entityTickEvents = [];
         playerClient.visibleDirtiedEntities = [];

         if (playerClient.isDev) {
            const packet = createDevGameDataPacket(playerClient);
            playerClient.socket.send(packet.buffer);
         }
      }

      // @Hack?
      for (const layer of layers) {
         layer.tileUpdateCoordinates.clear();
         
         const wallSubtileUpdates = layer.getWallSubtileUpdates();
         wallSubtileUpdates.clear();
      }

      resetDirtyEntities();
   }
}

export const SERVER = new GameServer();
SERVER.start();

// need this for cpu profiling :\
process.on("SIGINT", () => {
    console.log("Shutting down game server gracefully...");
    process.exit(0);
});