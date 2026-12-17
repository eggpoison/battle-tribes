import { setLoadingScreenStateToError } from "../ui/LoadingScreen";
import { loadImage } from "./utils";
import { gl } from "./webgl";

// @COPYNPASTE!!! From vite-plugin-texture-atlas
export interface TextureAtlasMetadata {
   readonly atlasSize: number;
   /** The widths of all inputted textures, in the original order */
   readonly textureWidths: number[];
   /** The heights of all inputted textures, in the original order */
   readonly textureHeights: number[];
   /** The indexes of all inputted textures in the texture atlas */
   readonly textureSlotIndexes: number[];
   /** Number of textures inside the atlas */
   readonly numTextures: number;
   readonly atlasSlotSize: number;
}

let textureAtlasInfo: TextureAtlasMetadata;
let textureAtlasTexture: WebGLTexture;

export async function loadTextureAtlas(): Promise<void> {
   const [atlasMetadata, atlasImage] = await Promise.all([
      fetch("/atlas-meta.json").then(res => res.json() as Promise<TextureAtlasMetadata>),
      loadImage("atlas.png")
   // eslint-disable-next-line @typescript-eslint/use-unknown-in-catch-callback-variable
   ]).catch((reason: string) => {
      setLoadingScreenStateToError(reason);
      throw new Error(reason);
   });
         
   // DEBUGGING: Uncomment to see the texture atlas visually :D
   // document.body.appendChild(atlasImage);
   // atlasImage.style.position = "absolute";

   textureAtlasInfo = atlasMetadata;

   const canvas = document.createElement("canvas");
   canvas.width = atlasImage.width;
   canvas.height = atlasImage.height;

   textureAtlasTexture = gl.createTexture();
   gl.bindTexture(gl.TEXTURE_2D, textureAtlasTexture);
   // Set parameters
   gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
   gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlasImage);
   gl.bindTexture(gl.TEXTURE_2D, null);
}

export function getTextureAtlasInfo(): TextureAtlasMetadata {
   return textureAtlasInfo;
}

export function getTextureAtlas(): WebGLTexture {
   return textureAtlasTexture;
}