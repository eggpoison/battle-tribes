import { ServerComponentType } from "../../../shared/src/components.js";
import { Entity } from "../../../shared/src/entities.js";
import { Packet } from "../../../shared/src/packets.js";
import { Settings } from "../../../shared/src/settings.js";
import { TileType } from "../../../shared/src/tiles.js";
import { Bytes } from "../../../shared/src/constants.js";
import { destroyEntity, getEntityLayer } from "../world.js";
import { AIHelperComponentArray, AIType } from "./AIHelperComponent.js";
import { ComponentArray } from "./ComponentArray.js";
import { detachHitbox, TransformComponentArray } from "./TransformComponent.js";
import { getBoxTile } from "../hitboxes.js";

export class SandBallComponent {
   public size = 1;
}

export const SandBallComponentArray = new ComponentArray<SandBallComponent>(ServerComponentType.sandBall, true, getDataLength, addDataToPacket);
SandBallComponentArray.onTick = {
   tickInterval: 1,
   func: onTick
};
 
function onTick(sandBall: Entity): void {
   const transformComponent = TransformComponentArray.getComponent(sandBall);
   const hitbox = transformComponent.hitboxes[0];
   
   // @HACK @SPEED
   if (hitbox.parent !== null) {
      const aiHelperComponent = AIHelperComponentArray.getComponent(hitbox.parent.entity);
      if (aiHelperComponent.currentAIType !== AIType.sandBalling) {
         detachHitbox(hitbox);
      }
   }

   // While in water sand balls have a chance of disintegrating
   const tile = getBoxTile(hitbox.box);
   const layer = getEntityLayer(sandBall);
   if (layer.getTileType(tile) === TileType.water && Math.random() < 0.3 * Settings.DT_S) {
      destroyEntity(sandBall);
   }
}

function getDataLength(): number {
   return Bytes.Float32;
}

function addDataToPacket(packet: Packet, entity: Entity): void {
   const sandBallComponent = SandBallComponentArray.getComponent(entity);
   packet.writeNumber(Math.floor(sandBallComponent.size));
}