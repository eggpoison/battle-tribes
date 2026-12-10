import { generateOctavePerlinNoise } from "../perlin-noise.js";
import { Hitbox } from "../hitboxes.js";
import { createRiverSteppingStoneConfig, RiverSteppingStoneSize } from "../entities/plains/river-stepping-stone.js";
import { createEntityImmediate } from "../world.js";
import Layer from "../Layer.js";
import { getDistanceFromPointToHitbox } from "../ai-shared.js";
import { getConfigTransformComponent } from "../components.js";
import { CircularBox } from "../../../shared/dist/boxes.js";
import { WaterRockData } from "../../../shared/dist/client-server-types.js";
import { Settings } from "../../../shared/dist/settings.js";
import { TileCoordinates, Point, randFloat, randAngle, randInt, lerp } from "../../../shared/dist/utils.js";
import { tileIsInWorld } from "../../../shared/dist/tiles.js";
import { getRenderChunkIndex } from "../../../shared/dist/render-chunks.js";

// Kinda hacky, used to be just set to 20, but that meant the density of rivers changed with the world size, no good.
const NUM_RIVERS = 20 * ((Settings.WORLD_SIZE_CHUNKS / 64) ** 2);

const ADJACENT_TILE_OFFSETS: readonly [xOffset: number, yOffset: number][] = [
   [1, 0],
   [0, -1],
   [0, 1],
   [-1, 0]
];

const NEIGHBOUR_TILE_OFFSETS: readonly [xOffset: number, yOffset: number][] = [
   [1, 1],
   [1, 0],
   [1, -1],
   [0, -1],
   [0, 1],
   [-1, 1],
   [-1, 0],
   [-1, -1]
];

/** Amount of tiles of padding around the edge of the border */
const BORDER_PADDING = Settings.EDGE_GENERATION_DISTANCE + 5;

export interface WaterTileGenerationInfo {
   readonly tileX: number;
   readonly tileY: number;
   /** Index of the river flow direction */
   readonly flowDirectionIdx: number;
}

export interface RiverGenerationInfo {
   readonly waterTiles: readonly WaterTileGenerationInfo[];
   readonly riverMainTiles: readonly WaterTileGenerationInfo[];
}

const getFlowDirectionIdx = (flowDirection: number): number => {
   // @Hack

   if (flowDirection >= 2 * Math.PI) {
      flowDirection -= 2 * Math.PI;
   } else if (flowDirection < 0) {
      flowDirection += 2 * Math.PI;
   }

   for (let i = 0; i < 8; i++) {
      const angle = i / 4 * Math.PI;
      if (Math.abs(angle - flowDirection) < 0.01) {
         return i;
      }
   }

   throw new Error();
}

export function generateRiverTiles(): RiverGenerationInfo {
   const rootTiles: WaterTileGenerationInfo[] = [];

   for (let i = 0; i < NUM_RIVERS; i++) {
      const riverNoise = generateOctavePerlinNoise(Settings.WORLD_SIZE_TILES + BORDER_PADDING * 2, Settings.WORLD_SIZE_TILES + BORDER_PADDING * 2, 200, 5, 2, 0.5);

      let maxWeight = -1;
      let currentTileCoordinates: TileCoordinates | undefined;
      for (let tileY = 0; tileY < Settings.WORLD_SIZE_TILES; tileY++) {
         for (let tileX = 0; tileX < Settings.WORLD_SIZE_TILES; tileX++) {
            const weight = riverNoise[(tileY + BORDER_PADDING) * (Settings.WORLD_SIZE_TILES + BORDER_PADDING * 2) + tileX + BORDER_PADDING];
            if (weight > maxWeight) {
               maxWeight = weight;
               currentTileCoordinates = {
                  x: tileX,
                  y: tileY
               };
            }
         }  
      }

      if (currentTileCoordinates === undefined) {
         throw new Error();
      }

      for (;;) {
         // Move to neighbour tile with lowest weight
         let minWeight = riverNoise[(currentTileCoordinates.y + BORDER_PADDING) * (Settings.WORLD_SIZE_TILES + BORDER_PADDING * 2) + currentTileCoordinates.x + BORDER_PADDING];
         let minTileCoordinates: TileCoordinates | undefined;
         let secondMinTileCoordinates: TileCoordinates | undefined;
         for (const offset of NEIGHBOUR_TILE_OFFSETS) {
            const tileX = currentTileCoordinates.x + offset[0];
            const tileY = currentTileCoordinates.y + offset[1];
            if (tileX < -BORDER_PADDING || tileX >= Settings.WORLD_SIZE_TILES + BORDER_PADDING || tileY < -BORDER_PADDING || tileY >= Settings.WORLD_SIZE_TILES + BORDER_PADDING) {
               continue;
            }
            const weight = riverNoise[(tileY + BORDER_PADDING) * (Settings.WORLD_SIZE_TILES + BORDER_PADDING * 2) + tileX + BORDER_PADDING];
            if (weight < minWeight) {
               minWeight = weight;
               secondMinTileCoordinates = minTileCoordinates;
               minTileCoordinates = {
                  x: tileX,
                  y: tileY
               };
            }
         }

         if (minTileCoordinates === undefined) {
            break;
         }

         let flowDirectionIdx: number;
         if (rootTiles.length > 0 && secondMinTileCoordinates !== undefined && Math.random() < 0.3) {
            minTileCoordinates = secondMinTileCoordinates;
            flowDirectionIdx = rootTiles[rootTiles.length - 1].flowDirectionIdx;
         } else {
            const startPos = new Point(currentTileCoordinates.x, currentTileCoordinates.y);
            const endPos = new Point(minTileCoordinates.x, minTileCoordinates.y);
            flowDirectionIdx = 1 + getFlowDirectionIdx(startPos.angleTo(endPos));
         }

         rootTiles.push({
            tileX: currentTileCoordinates.x,
            tileY: currentTileCoordinates.y,
            flowDirectionIdx: flowDirectionIdx
         });
         currentTileCoordinates = minTileCoordinates;
      }

      rootTiles.push({
         tileX: currentTileCoordinates.x,
         tileY: currentTileCoordinates.y,
         flowDirectionIdx: rootTiles[rootTiles.length - 2].flowDirectionIdx
      });
   }

   const tiles: WaterTileGenerationInfo[] = [];
   
   for (const rootTile of rootTiles) {
      let minTileX = rootTile.tileX - 1;
      if (minTileX < -BORDER_PADDING) {
         minTileX = -BORDER_PADDING;
      }
      let maxTileX = rootTile.tileX + 1;
      if (maxTileX >= Settings.WORLD_SIZE_TILES + BORDER_PADDING) {
         maxTileX = Settings.WORLD_SIZE_TILES + BORDER_PADDING - 1;
      }
      let minTileY = rootTile.tileY - 1;
      if (minTileY < -BORDER_PADDING) {
         minTileY = -BORDER_PADDING;
      }
      let maxTileY = rootTile.tileY + 1;
      if (maxTileY >= Settings.WORLD_SIZE_TILES + BORDER_PADDING) {
         maxTileY = Settings.WORLD_SIZE_TILES + BORDER_PADDING - 1;
      }
      for (let tileX = minTileX; tileX <= maxTileX; tileX++) {
         outerLoop: for (let tileY = minTileY; tileY <= maxTileY; tileY++) {
            if (tileX < -Settings.EDGE_GENERATION_DISTANCE || tileX >= Settings.WORLD_SIZE_TILES + Settings.EDGE_GENERATION_DISTANCE || tileY < -Settings.EDGE_GENERATION_DISTANCE || tileY >= Settings.WORLD_SIZE_TILES + Settings.EDGE_GENERATION_DISTANCE) {
               continue;
            }
            
            // Make sure the tile isn't already in the tiles array
            // @Speed
            for (const tile of tiles) {
               if (tile.tileX === tileX && tile.tileY === tileY) {
                  continue outerLoop;
               }
            }
            tiles.push({
               tileX: tileX,
               tileY: tileY,
               flowDirectionIdx: rootTile.flowDirectionIdx
            });
         }
      }
   }

   return {
      waterTiles: tiles,
      riverMainTiles: rootTiles
   };
}

const tileIsWater = (tileX: number, tileY: number, riverTiles: readonly WaterTileGenerationInfo[]): boolean => {
   for (const tile of riverTiles) {
      if (tile.tileX === tileX && tile.tileY === tileY) {
         return true;
      }
   }
   return false;
}

const tileIsAdjacentToLand = (tileX: number, tileY: number, riverTiles: readonly WaterTileGenerationInfo[]): boolean => {
   for (const offset of ADJACENT_TILE_OFFSETS) {
      const currentTileX = tileX + offset[0];
      const currentTileY = tileY + offset[1];
      if (tileIsInWorld(currentTileX, currentTileY) && !tileIsWater(currentTileX, currentTileY, riverTiles)) {
         return true;
      }
   }

   return false;
}

const tileAtOffsetIsWater = (startTileX: number, startTileY: number, direction: number, riverTiles: readonly WaterTileGenerationInfo[]): boolean => {
   const tileX = Math.floor(startTileX + 0.5 + Math.sin(direction));
   const tileY = Math.floor(startTileY + 0.5 + Math.cos(direction));
   return tileIsWater(tileX, tileY, riverTiles);
}

interface RiverCrossingInfo {
   readonly startTileX: number;
   readonly startTileY: number;
   readonly endTileX: number;
   readonly endTileY: number;
   readonly direction: number;
}

const calculateRiverCrossingPositions = (riverTiles: readonly WaterTileGenerationInfo[]): readonly RiverCrossingInfo[] => {
   const riverCrossings: RiverCrossingInfo[] = [];
   
   for (const startTile of riverTiles) {
      if (!tileIsAdjacentToLand(startTile.tileX, startTile.tileY, riverTiles)) {
         continue;
      }

      const sign = Math.random() < 0.5 ? 1 : -1;
      const directionOffset = randFloat(0, Math.PI/10) * sign;

      let crossingDirection: number | undefined;
      const clockwiseIsWater = tileAtOffsetIsWater(startTile.tileX, startTile.tileY, startTile.flowDirectionIdx + directionOffset + Math.PI/2, riverTiles);
      const anticlockwiseIsWater = tileAtOffsetIsWater(startTile.tileX, startTile.tileY, startTile.flowDirectionIdx + directionOffset - Math.PI/2, riverTiles);

      // Only generate a river if only one side of the river is water
      if ((!clockwiseIsWater && !anticlockwiseIsWater) || (clockwiseIsWater && anticlockwiseIsWater)) {
         continue;
      }
      if (clockwiseIsWater) {
         crossingDirection = startTile.flowDirectionIdx + directionOffset + Math.PI/2;
      } else {
         crossingDirection = startTile.flowDirectionIdx + directionOffset - Math.PI/2;
      }

      // Calculate distance of crossing
      let currentTileX = startTile.tileX + 0.5;
      let currentTileY = startTile.tileY + 0.5;
      let endTileIsValid = true;
      for (;;) {
         const newTileX = currentTileX + Math.sin(crossingDirection);
         const newTileY = currentTileY + Math.cos(crossingDirection);

         if (!tileIsInWorld(newTileX - 0.5, newTileY - 0.5)) {
            endTileIsValid = false;
            break;
         }

         if (!tileIsWater(Math.floor(newTileX - 0.5), Math.floor(newTileY - 0.5), riverTiles)) {
            break;
         }

         currentTileX = newTileX;
         currentTileY = newTileY;
      }
      if (!endTileIsValid) {
         continue;
      }

      const crossingDistance = Math.sqrt(Math.pow(startTile.tileX + 0.5 - currentTileX, 2) + Math.pow(startTile.tileY + 0.5 - currentTileY, 2));
      
      // Don't try to make a crossing if the crossing would be too short or too long
      if (crossingDistance < 2.5 || crossingDistance > 5) {
         continue;
      }

      riverCrossings.push({
         startTileX: startTile.tileX,
         startTileY: startTile.tileY,
         endTileX: Math.floor(currentTileX - 0.5),
         endTileY: Math.floor(currentTileY - 0.5),
         direction: crossingDirection
      });
   }

   return riverCrossings;
}

const createWaterRock = (waterRockRenderChunks: WaterRockData[][], x: number, y: number, opacity: number): void => {
   const renderChunkX = Math.floor(x / Settings.CHUNK_UNITS / 2);
   const renderChunkY = Math.floor(y / Settings.CHUNK_UNITS / 2);
   const renderChunkIndex = getRenderChunkIndex(renderChunkX, renderChunkY);
   const waterRocks = waterRockRenderChunks[renderChunkIndex];

   waterRocks.push({
      position: [x, y],
      rotation: randAngle(),
      size: randInt(0, 1),
      opacity: opacity
   });
}

export function generateRiverFeatures(surfaceLayer: Layer, riverTiles: readonly WaterTileGenerationInfo[], waterRockRenderChunks: WaterRockData[][]): void {
   const MIN_CROSSING_DISTANCE = 325;
   /** Minimum distance between crossings */
   const RIVER_CROSSING_WIDTH = 100;
   const RIVER_CROSSING_WATER_ROCK_WIDTH = 150;
   const NUM_STONE_SPAWN_ATTEMPTS_PER_RIVER = 25;
   const MIN_RIVER_STEPPING_STONE_SPACING = -5;

   // Generate random water rocks throughout all river tiles
   for (const tile of riverTiles) {
      if (Math.random() < 0.075) {
         const x = (tile.tileX + Math.random()) * Settings.TILE_SIZE;
         const y = (tile.tileY + Math.random()) * Settings.TILE_SIZE;
         createWaterRock(waterRockRenderChunks, x, y, Math.random());
      }
   }
   
   // Calculate potential river crossing positions
   const potentialRiverCrossings = calculateRiverCrossingPositions(riverTiles);

   const riverCrossings: RiverCrossingInfo[] = [];
   mainLoop:
   for (const crossingInfo of potentialRiverCrossings) {
      if (Math.random() >= 0.15) {
         continue;
      }
      
      // Make sure the crossing isn't too close to another crossing
      for (const otherCrossing of riverCrossings) {
         const dist = Math.sqrt(Math.pow(crossingInfo.startTileX - otherCrossing.startTileX, 2) + Math.pow(crossingInfo.startTileY - otherCrossing.startTileY, 2));
         if (dist < MIN_CROSSING_DISTANCE / Settings.TILE_SIZE) {
            continue mainLoop;
         }
      }

      riverCrossings.push(crossingInfo);
   }

   // 
   // Generate features for the crossings
   // 
   
   for (const crossing of riverCrossings) {
      const minX = (crossing.startTileX + 0.5) * Settings.TILE_SIZE;
      const maxX = (crossing.endTileX + 0.5) * Settings.TILE_SIZE;
      const minY = (crossing.startTileY + 0.5) * Settings.TILE_SIZE;
      const maxY = (crossing.endTileY + 0.5) * Settings.TILE_SIZE;

      const localStoneHitboxes: Hitbox[] = [];

      stoneCreationLoop:
      for (let i = 0; i < NUM_STONE_SPAWN_ATTEMPTS_PER_RIVER; i++) {
         const dist = i / (NUM_STONE_SPAWN_ATTEMPTS_PER_RIVER - 1);
         
         // Start the stone between the start and end of the crossing
         let x = lerp(minX, maxX, dist);
         let y = lerp(minY, maxY, dist);

         const offsetMultiplier = randFloat(-1, 1);
         x += RIVER_CROSSING_WIDTH/2 * Math.sin(crossing.direction + Math.PI/2) * offsetMultiplier;
         y += RIVER_CROSSING_WIDTH/2 * Math.cos(crossing.direction + Math.PI/2) * offsetMultiplier;

         // Don't create stepping stones which would be outside the world
         if (x < -Settings.EDGE_GENERATION_DISTANCE * Settings.TILE_SIZE || x >= Settings.WORLD_UNITS + Settings.EDGE_GENERATION_DISTANCE * Settings.TILE_SIZE || y < -Settings.EDGE_GENERATION_DISTANCE * Settings.TILE_SIZE || y >= Settings.WORLD_UNITS + Settings.EDGE_GENERATION_DISTANCE * Settings.TILE_SIZE) {
            continue;
         }

         // Only spawn stepping stones on water
         const tileX = Math.floor(x / Settings.TILE_SIZE);
         const tileY = Math.floor(y / Settings.TILE_SIZE);
         if (!tileIsWater(tileX, tileY, riverTiles)) {
            continue;
         }

         const stoneSize: RiverSteppingStoneSize = randInt(0, 2);
         const stoneConfig = createRiverSteppingStoneConfig(x, y, randAngle(), stoneSize);
         const stoneHitbox = getConfigTransformComponent(stoneConfig.components).hitboxes[0];

         // Don't overlap with existing stones in the crossing
         for (const otherHitbox of localStoneHitboxes) {
            // @HACK @Cleanup should use the hitboxToHitboxDist function once i make that!!!!!
            const dist = getDistanceFromPointToHitbox(stoneHitbox.box.posX, stoneHitbox.box.posY, otherHitbox) - (stoneHitbox.box as CircularBox).radius;
            if (dist < MIN_RIVER_STEPPING_STONE_SPACING) {
               continue stoneCreationLoop;
            }
         }

         localStoneHitboxes.push(stoneHitbox);
         createEntityImmediate(stoneConfig, surfaceLayer);
      }

      // Create water rocks
      const crossingDist = Math.sqrt(Math.pow(minX - maxX, 2) + Math.pow(minY - maxY, 2));
      const numWaterRocks = Math.floor(crossingDist / 6);
      for (let i = 0; i < numWaterRocks; i++) {
         const dist = Math.random();
         
         let x = lerp(minX, maxX, dist);
         let y = lerp(minY, maxY, dist);

         const offsetMultiplier = randFloat(-1, 1);
         x += RIVER_CROSSING_WATER_ROCK_WIDTH/2 * Math.sin(crossing.direction + Math.PI/2) * offsetMultiplier;
         y += RIVER_CROSSING_WATER_ROCK_WIDTH/2 * Math.cos(crossing.direction + Math.PI/2) * offsetMultiplier;

         // Don't create water rocks outside the world
         if (x < -Settings.EDGE_GENERATION_DISTANCE * Settings.TILE_SIZE || x >= Settings.WORLD_UNITS + Settings.EDGE_GENERATION_DISTANCE * Settings.TILE_SIZE || y < -Settings.EDGE_GENERATION_DISTANCE * Settings.TILE_SIZE || y >= Settings.WORLD_UNITS + Settings.EDGE_GENERATION_DISTANCE * Settings.TILE_SIZE) {
            continue;
         }

         // Only generate water rocks in water
         const tileX = Math.floor(x / Settings.TILE_SIZE);
         const tileY = Math.floor(y / Settings.TILE_SIZE);
         if (!tileIsWater(tileX, tileY, riverTiles)) {
            continue;
         }

         createWaterRock(waterRockRenderChunks, x, y, randFloat(0.6, 1));
      }
   }
}