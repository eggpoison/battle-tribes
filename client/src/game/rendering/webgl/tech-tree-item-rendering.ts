import { ItemType } from "../../../../../shared/src/items/items";
import { Settings } from "../../../../../shared/src/settings";
import { _point, Point, polarVec2, randAngle, randFloat, randSign, rotatePointAroundPoint } from "../../../../../shared/src/utils";
import { Bytes } from "../../../../../shared/src/constants";
import { createWebGLProgram, gl, halfWindowHeight, halfWindowWidth } from "../../webgl";
import { getTextureAtlasInfo, getTextureAtlas } from "../../texture-atlases";
import CLIENT_ITEM_INFO_RECORD from "../../client-item-info";
import { UBOBindingIndex, bindUBOToProgram, getEntityTextureAtlasUBO } from "../ubos";
import { getTechTreePosX, getTechTreePosY, getTechTreeZoom } from "../../../ui/game/tech-tree/TechTree";

// @COPYNPASTE a LOT from entity-rendering

interface TechTreeItem {
   readonly itemType: ItemType;
   readonly position: Point;
   readonly velocity: Point;
   rotation: number;
   angularVelocity: number;
   age: number;
   readonly lifetime: number;
}

const items: TechTreeItem[] = [];

let program: WebGLProgram;
let vao: WebGLVertexArrayObject;
let buffer: WebGLBuffer;
let indexBuffer: WebGLBuffer;

export function createTechTreeItem(itemType: ItemType, position: Point): void {
   const item: TechTreeItem = {
      itemType: itemType,
      position: position,
      velocity: polarVec2(randFloat(10, 15), randAngle()),
      rotation: randAngle(),
      angularVelocity: randFloat(2, 3) * randSign(),
      age: 0,
      lifetime: randFloat(1, 1.25)
   };
   items.push(item);
}

export function createTechTreeItemShaders(): void {
   const vertexShaderText = `#version 300 es
   precision highp float;
   
   layout(std140) uniform Camera {
      uniform vec2 u_playerPos;
      uniform vec2 u_halfWindowSize;
      uniform float u_zoom;
   };

   ${getEntityTextureAtlasUBO()}
   
   layout(location = 0) in vec2 a_position;
   layout(location = 1) in vec2 a_texCoord;
   layout(location = 2) in float a_textureIndex;
   layout(location = 3) in float a_opacity;
   
   out vec2 v_texCoord;
   out float v_textureSlotIndex;
   out vec2 v_textureSize;
   out float v_opacity;
   out float v_atlasSize;
   out float v_atlasSlotSize;
    
   void main() {
      float textureSlotIndex;
      vec2 textureSize;

      int idx = int(a_textureIndex);

      // Unpack the texture slot indices
      uvec4 slotIndexGroup = u_textureSlotIndices[idx / 8];
      switch (idx % 8) {
         case 0:
            textureSlotIndex = float(slotIndexGroup.x & 0xFFFFu);
            break;
         case 1:
            textureSlotIndex = float(slotIndexGroup.x >> 16u);
            break;
         case 2:
            textureSlotIndex = float(slotIndexGroup.y & 0xFFFFu);
            break;
         case 3:
            textureSlotIndex = float(slotIndexGroup.y >> 16u);
            break;
         case 4:
            textureSlotIndex = float(slotIndexGroup.z & 0xFFFFu);
            break;
         case 5:
            textureSlotIndex = float(slotIndexGroup.z >> 16u);
            break;
         case 6:
            textureSlotIndex = float(slotIndexGroup.w & 0xFFFFu);
            break;
         default:
            textureSlotIndex = float(slotIndexGroup.w >> 16u);
            break;
      }

      // Unpack the texture sizes
      uvec4 textureSizeGroup = u_textureSizes[idx / 4];
      switch (idx % 4) {
         case 0:
            textureSize = vec2(textureSizeGroup.x & 0xFFFFu, textureSizeGroup.x >> 16u);
            break;
         case 1:
            textureSize = vec2(textureSizeGroup.y & 0xFFFFu, textureSizeGroup.y >> 16u);
            break;
         case 2:
            textureSize = vec2(textureSizeGroup.z & 0xFFFFu, textureSizeGroup.z >> 16u);
            break;
         default:
            textureSize = vec2(textureSizeGroup.w & 0xFFFFu, textureSizeGroup.w >> 16u);
            break;
      }

      // vec2 screenPos = (a_position - u_playerPos) * u_zoom + u_halfWindowSize;
      // vec2 clipSpacePos = screenPos / u_halfWindowSize - 1.0;
      // gl_Position = vec4(clipSpacePos, 0.0, 1.0);
      gl_Position = vec4(a_position, 0.0, 1.0);
   
      v_texCoord = a_texCoord;
      v_textureSlotIndex = textureSlotIndex;
      v_textureSize = textureSize;
      v_opacity = a_opacity;
      v_atlasSize = float(u_atlasSize); // @HACK
      v_atlasSlotSize = ATLAS_SLOT_SIZE; // @HACK
   }
   `;
   
   const fragmentShaderText = `#version 300 es
   precision highp float;

   uniform sampler2D u_textureAtlas;
   
   in vec2 v_texCoord;
   in float v_textureSlotIndex;
   in vec2 v_textureSize;
   in float v_opacity;
   in float v_atlasSize;
   in float v_atlasSlotSize;
   
   out vec4 outputColour;
   
   void main() {
      float atlasPixelSize = v_atlasSize * 16.0;

      // Calculate the coordinates of the top left corner of the texture
      float textureXOffset = mod(v_textureSlotIndex, v_atlasSize) * 16.0;
      float textureYOffset = floor(v_textureSlotIndex / v_atlasSize) * 16.0;

      float textureX = clamp(floor(v_texCoord.x * v_textureSize.x), 0.0, v_textureSize.x - 1.0);
      float textureY = clamp(floor(v_texCoord.y * v_textureSize.y), 0.0, v_textureSize.y - 1.0);
      
      float x = textureXOffset + textureX;
      float y = textureYOffset + textureY;
      float u = (x + 0.5) / atlasPixelSize;
      float v = (y + 0.5) / atlasPixelSize;

      outputColour = texture(u_textureAtlas, vec2(u, v));
   
      outputColour.a *= v_opacity;
   }
   `;

   program = createWebGLProgram(gl, vertexShaderText, fragmentShaderText);
   bindUBOToProgram(gl, program, UBOBindingIndex.CAMERA);
   bindUBOToProgram(gl, program, UBOBindingIndex.ENTITY_TEXTURE_ATLAS);

   const textureUniformLocation = gl.getUniformLocation(program, "u_textureAtlas")!;

   gl.useProgram(program);
   gl.uniform1i(textureUniformLocation, 0);

   // 
   // Create VAO
   // 

   vao = gl.createVertexArray();
   gl.bindVertexArray(vao);

   buffer = gl.createBuffer();
   gl.bindBuffer(gl.ARRAY_BUFFER, buffer);

   gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 6 * Bytes.Float32, 0);
   gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 6 * Bytes.Float32, 2 * Bytes.Float32);
   gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 6 * Bytes.Float32, 4 * Bytes.Float32);
   gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 6 * Bytes.Float32, 5 * Bytes.Float32);
   
   gl.enableVertexAttribArray(0);
   gl.enableVertexAttribArray(1);
   gl.enableVertexAttribArray(2);
   gl.enableVertexAttribArray(3);

   indexBuffer = gl.createBuffer();
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);

   gl.bindVertexArray(null);
}

export function updateTechTreeItems(): void {
   for (let i = 0; i < items.length; i++) {
      const item = items[i];
      item.age += Settings.DT_S;
      if (item.age >= item.lifetime) {
         items.splice(i, 1);
         i--;
         continue;
      }
      
      const vx = item.velocity.x * Settings.DT_S;
      const vy = item.velocity.y * Settings.DT_S;

      item.position.x += vx;
      item.position.y += vy;

      item.rotation += item.angularVelocity * Settings.DT_S;
   }
}

// @Cleanup: Copy and paste

/** X position in the screen (0 = left, windowWidth = right) */
const calculateXScreenPos = (x: number): number => {
   // Account for the player position
   let position = x + getTechTreePosX();
   // Account for zoom
   position = position * getTechTreeZoom() + halfWindowWidth;
   position = position / halfWindowWidth - 1;
   return position;
}

/** Y position in the screen (0 = bottom, windowHeight = top) */
const calculateYScreenPos = (y: number): number => {
   // Account for the player position
   let position = y - getTechTreePosY();
   // Account for zoom
   position = position * getTechTreeZoom() + halfWindowHeight;
   position = position / halfWindowHeight - 1;
   return position;
}

export function renderTechTreeItems(): void {
   if (items.length === 0) {
      return;
   }

   const a = 16; // @Cleanup @Hack: what is this?

   const textureAtlas = getTextureAtlasInfo();
   
   const vertexData = new Float32Array(items.length * 4 * 6);
   const indicesData = new Uint16Array(items.length * 6);
   
   for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const vertexDataOffset = i * 4 * 6;

      const clientItemInfo = CLIENT_ITEM_INFO_RECORD[item.itemType];
      const textureIndex = clientItemInfo.entityTextureIndex;

      // @Cleanup: constant
      const width = textureAtlas.textureWidths[textureIndex] * 0.015 * a;
      const height = textureAtlas.textureHeights[textureIndex] * 0.015 * a;

      let opacity = item.age / item.lifetime;
      opacity = 1 - opacity * opacity;
      
      // @Incomplete
      const scale = 1;

      const x = item.position.x * a;
      const y = item.position.y * a;
      
      // @Incomplete: use render position
      const x1 = x - width / 2 * a * scale;
      const x2 = x + width / 2 * a * scale;
      const y1 = y - height / 2 * a * scale;
      const y2 = y + height / 2 * a * scale;

      // Rotate the render part to match its rotation
      // @Speed: hopefully remove the need for this with instanced rendering
      rotatePointAroundPoint(x1, y2, x, y, item.rotation)
      const topLeftX = calculateXScreenPos(_point.x);
      const topLeftY = calculateYScreenPos(_point.y);
      rotatePointAroundPoint(x2, y2, x, y, item.rotation)
      const topRightX = calculateXScreenPos(_point.x);
      const topRightY = calculateYScreenPos(_point.y);
      rotatePointAroundPoint(x1, y1, x, y, item.rotation)
      const bottomLeftX = calculateXScreenPos(_point.x);
      const bottomLeftY = calculateYScreenPos(_point.y);
      rotatePointAroundPoint(x2, y1, x, y, item.rotation)
      const bottomRightX = calculateXScreenPos(_point.x);
      const bottomRightY = calculateYScreenPos(_point.y);

      vertexData[vertexDataOffset] = bottomLeftX;
      vertexData[vertexDataOffset + 1] = bottomLeftY;
      vertexData[vertexDataOffset + 2] = 0;
      vertexData[vertexDataOffset + 3] = 0;
      vertexData[vertexDataOffset + 4] = textureIndex;
      vertexData[vertexDataOffset + 5] = opacity;

      vertexData[vertexDataOffset + 6] = bottomRightX;
      vertexData[vertexDataOffset + 7] = bottomRightY;
      vertexData[vertexDataOffset + 8] = 1;
      vertexData[vertexDataOffset + 9] = 0;
      vertexData[vertexDataOffset + 10] = textureIndex;
      vertexData[vertexDataOffset + 11] = opacity;

      vertexData[vertexDataOffset + 12] = topLeftX;
      vertexData[vertexDataOffset + 13] = topLeftY;
      vertexData[vertexDataOffset + 14] = 0;
      vertexData[vertexDataOffset + 15] = 1;
      vertexData[vertexDataOffset + 16] = textureIndex;
      vertexData[vertexDataOffset + 17] = opacity;

      vertexData[vertexDataOffset + 18] = topRightX;
      vertexData[vertexDataOffset + 19] = topRightY;
      vertexData[vertexDataOffset + 20] = 1;
      vertexData[vertexDataOffset + 21] = 1;
      vertexData[vertexDataOffset + 22] = textureIndex;
      vertexData[vertexDataOffset + 23] = opacity;

      const indicesDataOffset = i * 6;

      indicesData[indicesDataOffset] = i * 4;
      indicesData[indicesDataOffset + 1] = i * 4 + 1;
      indicesData[indicesDataOffset + 2] = i * 4 + 2;
      indicesData[indicesDataOffset + 3] = i * 4 + 2;
      indicesData[indicesDataOffset + 4] = i * 4 + 1;
      indicesData[indicesDataOffset + 5] = i * 4 + 3;
   }

   gl.useProgram(program);

   gl.enable(gl.BLEND);
   gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

   // Bind texture atlas
   gl.activeTexture(gl.TEXTURE0);
   gl.bindTexture(gl.TEXTURE_2D, getTextureAtlas());

   gl.bindVertexArray(vao);

   gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
   gl.bufferData(gl.ARRAY_BUFFER, vertexData, gl.STATIC_DRAW);

   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indicesData, gl.STATIC_DRAW);
   
   gl.drawElements(gl.TRIANGLES, items.length * 6, gl.UNSIGNED_SHORT, 0);

   gl.disable(gl.BLEND);
   gl.blendFunc(gl.ONE, gl.ZERO);

   gl.bindVertexArray(null);
}