import { Settings } from "../../../../shared/src/settings";
import { entityDebugData, getVisibleRenderChunks, maxVisibleChunkX, maxVisibleChunkY, maxVisibleRenderChunkX, maxVisibleRenderChunkY, minVisibleChunkX, minVisibleChunkY, minVisibleRenderChunkX, minVisibleRenderChunkY, refreshCameraPosition, refreshCameraView } from "../camera";
import { getHighlightedEntity, getHighlightedRenderObject, getSelectedEntity } from "../entity-selection";
import Layer from "../Layer";
import { updatePlayerDirection } from "../player";
import { RenderLayer, MAX_RENDER_LAYER } from "../render-layers";
import { beginLoadingSounds } from "../sound";
import { createTextCanvasContext, renderText } from "../text-canvas";
import { loadTextureAtlas } from "../texture-atlases";
import { loadTextures, TextureInfoCollection } from "../textures";
import { gl, windowWidth, windowHeight, createTexture, setupWebGL } from "../webgl";
import { layers, getCurrentLayer, entityExists, getEntityRenderObject } from "../world";
import { renderLightLevelsText } from "./light-levels-text-rendering";
import { clearRenderChunks, createLayerRenderChunks } from "./render-chunks";
import { resetRenderOrder, renderNextRenderables } from "./render-loop";
import { getClientInterpEntities, getMatrixPosition, updateRenderPartMatrices } from "./render-part-matrices";
import { createUBOs, updateUBOs } from "./ubos";
import { createHitboxShaders, renderHitboxes } from "./webgl/box-wireframe-rendering";
import { createBuildingBlockingTileShaders, renderBuildingBlockingTiles } from "./webgl/building-blocking-tiles-rendering";
import { createChunkBorderShaders, renderChunkBorders } from "./webgl/chunk-border-rendering";
import { refreshChunkedEntityRenderingBuffers } from "./webgl/chunked-entity-rendering";
import { renderTriangleDebugData, renderLineDebugData, createDebugDataShaders } from "./webgl/debug-data-rendering";
import { createDebugImageShaders, renderDebugImages } from "./webgl/debug-image-rendering";
import { renderGhostEntities } from "./webgl/entity-ghost-rendering";
import { createEntityShaders } from "./webgl/entity-rendering";
import { createStructureHighlightShaders, renderEntitySelection } from "./webgl/entity-selection-rendering";
import { setupFrameGraph } from "./webgl/frame-graph-rendering";
import { createGrassBlockerShaders, renderGrassBlockers } from "./webgl/grass-blocker-rendering";
import { createHealingBeamShaders, renderHealingBeams } from "./webgl/healing-beam-rendering";
import { createDarkeningShaders, renderLayerDarkening } from "./webgl/layer-darkening-rendering";
import { createLightDebugShaders, renderLightingDebug } from "./webgl/light-debug-rendering";
import { createLightLevelsBGShaders, renderLightLevelsBG } from "./webgl/light-levels-bg-rendering";
import { createNightShaders, renderLighting } from "./webgl/lighting-rendering";
import { createMithrilRichTileRenderingShaders, renderMithrilRichTileOverlays } from "./webgl/mithril-rich-tile-rendering";
import { createEntityOverlayShaders } from "./webgl/overlay-rendering";
import { renderMonocolourParticles, ParticleRenderLayer, renderTexturedParticles, createParticleShaders } from "./webgl/particle-rendering";
import { createPathfindNodeShaders, renderPathfindingNodes } from "./webgl/pathfinding-node-rendering";
import { createResearchOrbShaders, renderResearchOrb } from "./webgl/research-orb-rendering";
import { createRestrictedBuildingAreaShaders, renderRestrictedBuildingAreas } from "./webgl/restricted-building-areas-rendering";
import { calculateVisibleRiverInfo, createRiverShaders, renderLowerRiverFeatures, renderUpperRiverFeatures } from "./webgl/river-rendering";
import { createSafetyNodeShaders, renderSafetyNodes } from "./webgl/safety-node-rendering";
import { createSlimeTrailShaders, renderSlimeTrails } from "./webgl/slime-trail-rendering";
import { createSolidTileShaders, renderSolidTiles } from "./webgl/solid-tile-rendering";
import { createSubtileSupportShaders, renderSubtileSupports } from "./webgl/subtile-support-rendering";
import { createTechTreeItemShaders, renderTechTreeItems } from "./webgl/tech-tree-item-rendering";
import { createTechTreeGLContext, createTechTreeShaders, renderTechTree } from "./webgl/tech-tree-rendering";
import { createTileBreakProgressShaders, renderTileBreakProgress } from "./webgl/tile-break-progress-rendering";
import { createTileShadowShaders, renderTileShadows, TileShadowType } from "./webgl/tile-shadow-rendering";
import { createTurretRangeShaders, renderTurretRange } from "./webgl/turret-range-rendering";
import { createWallBorderShaders, renderWallBorders } from "./webgl/wall-border-rendering";
import { createWallConnectionShaders, renderWallConnections } from "./webgl/wall-connection-rendering";
import { createForcefieldShaders, renderForcefield } from "./webgl/world-border-forcefield-rendering";
import { createWorldBorderShaders, renderWorldBorder } from "./webgl/world-border-rendering";
import { playerIsHoldingPlaceableItem } from "../player-action-handling";
import { debugDisplayState } from "../../ui-state/debug-display-state";
import { MenuType, getMenu, menuIsOpen } from "../../ui/menus";
import { IntermediateInitialisationInfo } from "../networking/packet-receiving";
import { RenderChunkVars } from "../../../../shared/src/render-chunks";
import { nerdVisionIsVisible } from "../../ui/game/dev/NerdVision";
import { Entity } from "../../../../shared/src/entities";
import { CowComponentArray } from "../entity-components/server-components/CowComponent";
import { assert } from "../../../../shared/src/utils";

export let gameFramebuffer: WebGLFramebuffer;
export let gameFramebufferTexture: WebGLTexture;

// @Cleanup: this is ambiguous... what texture?
let lastTextureWidth = 0;
let lastTextureHeight = 0;

export let hasSetupRendering = false;

// LOCATION: shouldn't be render.ts
export async function initialiseGame(intermediateInitialisationInfo: IntermediateInitialisationInfo): Promise<void> {
   if (!hasSetupRendering) {
      setupWebGL();
      createTechTreeGLContext();
      createTextCanvasContext();

      for (let i = 0; i < layers.length; i++) {
         const layer = layers[i];
         createLayerRenderChunks(layer, intermediateInitialisationInfo);
      }

      await loadTextureAtlas();
      const textureInfoCollection = await loadTextures();
      
      // Done after creating texture atlases as the data from them is used in a ubo
      createUBOs();

      // @Cleanup: Move to separate function
      gameFramebuffer = gl.createFramebuffer();

      await createShaders(textureInfoCollection);
      
      // Lazy load sound effects while the game is being played
      beginLoadingSounds();

      hasSetupRendering = true;
   } else {
      clearRenderChunks();
      for (const layer of layers) {
         createLayerRenderChunks(layer, intermediateInitialisationInfo);
      }
   }
}

export async function createShaders(textureInfoCollection: TextureInfoCollection): Promise<void> {
   createSolidTileShaders(textureInfoCollection);
   createRiverShaders(textureInfoCollection);
   createEntityShaders();
   await createEntityOverlayShaders();
   createWorldBorderShaders();
   createChunkBorderShaders();
   createHitboxShaders();
   createNightShaders();
   createParticleShaders(textureInfoCollection);
   createWallBorderShaders();
   createDarkeningShaders();
   createTileShadowShaders();
   createForcefieldShaders();
   createTechTreeShaders();
   createTechTreeItemShaders();
   createResearchOrbShaders();
   createStructureHighlightShaders();
   createTurretRangeShaders();
   createPathfindNodeShaders();
   createSafetyNodeShaders();
   createRestrictedBuildingAreaShaders();
   createWallConnectionShaders();
   createHealingBeamShaders();
   createGrassBlockerShaders(textureInfoCollection);
   createTileBreakProgressShaders(textureInfoCollection);
   createSubtileSupportShaders();
   createSlimeTrailShaders();
   createBuildingBlockingTileShaders();
   createLightLevelsBGShaders();
   createMithrilRichTileRenderingShaders();

   if (__DEV__) {
      createDebugDataShaders();
      createDebugImageShaders(textureInfoCollection);
      createLightDebugShaders();
      setupFrameGraph();
   }
}

const renderLayer = (layer: Layer, clientInterp: number, serverInterp: number, visibleRenderChunks: readonly number[], clientInterpEntities: Entity[]): void => {
   if (layer === getCurrentLayer()) {
      renderText();
   }
   
   resetRenderOrder();

   gl.bindFramebuffer(gl.FRAMEBUFFER, gameFramebuffer);

   // @Incomplete: A whole lot of these are not layer specific

   renderTileShadows(layer, TileShadowType.dropdown);

   renderSolidTiles(layer, false);
   renderMithrilRichTileOverlays(layer, false);
   renderGrassBlockers();

   renderTurretRange();

   if (nerdVisionIsVisible() && entityDebugData !== null && entityExists(entityDebugData.entity)) {
      renderTriangleDebugData(entityDebugData);
   }
   renderRestrictedBuildingAreas();
   if (nerdVisionIsVisible() && debugDisplayState.showChunkBorders) {
      renderChunkBorders(minVisibleChunkX, maxVisibleChunkX, minVisibleChunkY, maxVisibleChunkY, Settings.CHUNK_SIZE, 1);
   }
   if (nerdVisionIsVisible() && debugDisplayState.showRenderChunkBorders) {
      renderChunkBorders(minVisibleRenderChunkX, maxVisibleRenderChunkX, minVisibleRenderChunkY, maxVisibleRenderChunkY, RenderChunkVars.RENDER_CHUNK_SIZE, 2);
   }

   // @Incomplete: Not layer specific
   renderHealingBeams();

   renderSlimeTrails(layer);

   refreshChunkedEntityRenderingBuffers(layer);

   const visibleRiverRenderChunks = calculateVisibleRiverInfo(layer);

   renderLowerRiverFeatures(layer, visibleRiverRenderChunks);
   // Render everything up to fish
   renderNextRenderables(layer, RenderLayer.fish);
   renderUpperRiverFeatures(layer, visibleRiverRenderChunks);
   if (debugDisplayState.showParticles) {
      renderMonocolourParticles(ParticleRenderLayer.low);
      renderTexturedParticles(ParticleRenderLayer.low);
   }
   // Render up to walls
   renderNextRenderables(layer, RenderLayer.WALL_SEPARATOR);

   // Render walls
   renderSolidTiles(layer, true);
   renderTileShadows(layer, TileShadowType.wall);
   renderMithrilRichTileOverlays(layer, true);
   renderTileBreakProgress(layer);
   renderWallBorders(layer);

   // Render everything else
   renderNextRenderables(layer, MAX_RENDER_LAYER);

   if (layer === getCurrentLayer()) {
      // @Cleanup: should this only be for the current layer?
      // @Cleanup this is so messy
      const selectedEntity = getSelectedEntity();
      if (selectedEntity !== null) {
         const renderObject = getEntityRenderObject(selectedEntity);
         renderEntitySelection(selectedEntity, renderObject, clientInterp, serverInterp, clientInterpEntities, true);
      }
      const renderObject = getHighlightedRenderObject();
      const highlightedEntity = getHighlightedEntity();
      if (renderObject !== null && highlightedEntity !== selectedEntity) {
         assert(highlightedEntity !== null);
         renderEntitySelection(highlightedEntity, renderObject, clientInterp, serverInterp, clientInterpEntities, false);
      }
   }
   
   renderForcefield();
   renderWorldBorder();
   
   if (debugDisplayState.showParticles) {
      renderMonocolourParticles(ParticleRenderLayer.high);
      renderTexturedParticles(ParticleRenderLayer.high);
   }

   renderPathfindingNodes();
   renderSafetyNodes();
   renderWallConnections();
   renderResearchOrb();

   if (debugDisplayState.showHitboxes) {
      renderHitboxes(layer);
   }
   if (nerdVisionIsVisible() && entityDebugData !== null && entityExists(entityDebugData.entity)) {
      renderLineDebugData(entityDebugData);
   }

   renderGhostEntities();

   // Should be before lighting so that the player can't use building blocking tiles to see in the dark
   if (layer === getCurrentLayer() && playerIsHoldingPlaceableItem()) {
      renderBuildingBlockingTiles(layer);
   }
      
   gl.bindFramebuffer(gl.FRAMEBUFFER, null);

   renderLighting(layer);
   if (debugDisplayState.debugLights) {
      renderLightingDebug(layer);
   }

   if (debugDisplayState.debugTethers) {
      // @Incomplete: not per layer
      renderDebugImages();
   }
}

export function renderGame(clientInterp: number, serverInterp: number): void {
   // @SPEED: unnecessary!!
   gl.bindFramebuffer(gl.FRAMEBUFFER, gameFramebuffer);

   if (lastTextureWidth !== windowWidth || lastTextureHeight !== windowHeight) {
      gameFramebufferTexture = createTexture(windowWidth, windowHeight);

      lastTextureWidth = windowWidth;
      lastTextureHeight = windowHeight;
   
      // Attach the texture as the first color attachment
      const attachmentPoint = gl.COLOR_ATTACHMENT0;
      gl.framebufferTexture2D(gl.FRAMEBUFFER, attachmentPoint, gl.TEXTURE_2D, gameFramebufferTexture, 0);
   }

   const visibleRenderChunks = getVisibleRenderChunks();
   const clientInterpEntities = getClientInterpEntities();

   // Reset the framebuffer
   // @SQUEAM
   // gl.clearColor(1, 1, 1, 1);
   gl.clearColor(1, 0, 0, 1);
   gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

   // Must be done before the render part matrices so that the player is up-to-date
   updatePlayerDirection();

   updateRenderPartMatrices(clientInterp, serverInterp);

   refreshCameraPosition();
   refreshCameraView();

   // Requires the camera position
   updateUBOs();

   const cow = CowComponentArray.activeEntities[0];
   if (entityExists(cow)) {
      const renderObject = getEntityRenderObject(cow);
      const renderPart = renderObject.renderPartsByZIndex[0];
      getMatrixPosition(renderPart.modelMatrix);
   }

   // @Hack
   if (layers.indexOf(getCurrentLayer()) === 0) {
      renderLayer(layers[1], clientInterp, serverInterp, visibleRenderChunks, clientInterpEntities);
      renderLayerDarkening();
      renderLayer(layers[0], clientInterp, serverInterp, visibleRenderChunks, clientInterpEntities);
   } else {
      renderLayer(layers[1], clientInterp, serverInterp, visibleRenderChunks, clientInterpEntities);
   }

   if (debugDisplayState.showSubtileSupports) {
      renderSubtileSupports();
   }

   if (debugDisplayState.showLightLevels) {
      renderLightLevelsBG();
      renderLightLevelsText();
   }

   // @INCOMPLETE @SQUEAM
   // updateInspectHealthBar();
   
   if (menuIsOpen(getMenu(MenuType.techTree))) {
      renderTechTree();
      renderTechTreeItems();
   }
}