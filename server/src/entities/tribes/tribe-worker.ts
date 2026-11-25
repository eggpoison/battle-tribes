import { LimbConfiguration, LimbState, QUIVER_PULL_LIMB_STATE, RESTING_LIMB_STATES } from "../../../../shared/dist/attack-patterns.js";
import { createCircularBox, HitboxCollisionType, CircularBox, HitboxTag } from "../../../../shared/dist/boxes.js";
import { CollisionBit, DEFAULT_COLLISION_MASK } from "../../../../shared/dist/collision.js";
import { EntityType, LimbAction } from "../../../../shared/dist/entities.js";
import { TribeType, TRIBE_INFO_RECORD } from "../../../../shared/dist/tribes.js";
import { rotatePoint } from "../../../../shared/dist/utils.js";
import Tribe from "../../Tribe.js";
import { TribesmanAIComponent } from "../../components/TribesmanAIComponent.js";
import { TribeComponent } from "../../components/TribeComponent.js";
import { EntityConfig } from "../../components.js";
import { AIHelperComponent, AIType } from "../../components/AIHelperComponent.js";
import { HealthComponent } from "../../components/HealthComponent.js";
import { InventoryComponent } from "../../components/InventoryComponent.js";
import { getCurrentLimbState, getLimbStateOffset, InventoryUseComponent } from "../../components/InventoryUseComponent.js";
import { StatusEffectComponent } from "../../components/StatusEffectComponent.js";
import { addHitboxToTransformComponent, TransformComponent } from "../../components/TransformComponent.js";
import { TribeMemberComponent } from "../../components/TribeMemberComponent.js";
import { PatrolAI } from "../../ai/PatrolAI.js";
import { AIAssignmentComponent } from "../../components/AIAssignmentComponent.js";
import { generateTribesmanName } from "../../tribesman-names.js";
import { TribesmanComponent } from "../../components/TribesmanComponent.js";
import { createHitbox, setHitboxFlipX, setHitboxIgnoresWallCollisions, setHitboxTag } from "../../hitboxes.js";
import { AIPathfindingComponent } from "../../components/AIPathfindingComponent.js";
import { BowItemInfo, InventoryName, ITEM_INFO_RECORD, ItemType, QUIVER_ACCESS_TIME_TICKS, QUIVER_PULL_TIME_TICKS } from "../../../../shared/dist/items/items.js";
import { BOW_HOLDING_LIMB_STATE } from "./player.js";

const moveFunc = () => {
   throw new Error();
}

const turnFunc = () => {
   throw new Error();
}

const getHitboxRadius = (tribeType: TribeType): number => {
   switch (tribeType) {
      case TribeType.barbarians:
      case TribeType.frostlings:
      case TribeType.goblins:
      case TribeType.plainspeople: {
         return 28;
      }
      case TribeType.dwarves: {
         return 24;
      }
   }
}

// @SQUEAM @TEMPORARY
let A = 0;
export function createTribeWorkerConfig(x: number, y: number, angle: number, tribe: Tribe): EntityConfig {
   const transformComponent = new TransformComponent();

   transformComponent.traction = 1.4;

   const bodyHitbox = createHitbox(transformComponent, null, createCircularBox(x, y, 0, 0, angle, getHitboxRadius(tribe.tribeType)), 1, HitboxCollisionType.soft, CollisionBit.default, DEFAULT_COLLISION_MASK);
   addHitboxToTransformComponent(transformComponent, bodyHitbox);
   
   const humanoidRadius = (bodyHitbox.box as CircularBox).radius;
   
   // The hands
   // @Copynpaste from player
   for (let i = 0; i < 2; i++) {
      const limbConfiguration = LimbConfiguration.twoHanded;
      const limbState = RESTING_LIMB_STATES[limbConfiguration];
      
      const isFlipped = i === 1;

      const offset = getLimbStateOffset(limbState, humanoidRadius);
      const rotatedOffset = rotatePoint(offset, angle);

      const hitbox = createHitbox(transformComponent, bodyHitbox, createCircularBox(x + rotatedOffset.x, y + rotatedOffset.y, offset.x, offset.y, 0, 12), 0.125, HitboxCollisionType.soft, CollisionBit.default, DEFAULT_COLLISION_MASK);
      setHitboxTag(hitbox, HitboxTag.hand);
      setHitboxIgnoresWallCollisions(hitbox);
      setHitboxFlipX(hitbox, isFlipped);
      addHitboxToTransformComponent(transformComponent, hitbox);
   }

   const tribeInfo = TRIBE_INFO_RECORD[tribe.tribeType];
   const healthComponent = new HealthComponent(tribeInfo.maxHealthWorker);

   const statusEffectComponent = new StatusEffectComponent(0);

   const tribeComponent = new TribeComponent(tribe);

   // @SQUEAM
   // const tribeMemberComponent = new TribeMemberComponent(generateTribesmanName(tribe.tribeType));
   const name = A++ === 0 ? "Chlamydia" : "Claymation"
   const tribeMemberComponent = new TribeMemberComponent(name);

   const tribesmanComponent = new TribesmanComponent();
   
   const tribesmanAIComponent = new TribesmanAIComponent();

   const aiHelperComponent = new AIHelperComponent(bodyHitbox, 500, moveFunc, turnFunc);
   aiHelperComponent.ais[AIType.patrol] = new PatrolAI();

   const aiPathfindingComponent = new AIPathfindingComponent();

   const aiAssignmentComponent = new AIAssignmentComponent();
   
   const inventoryComponent = new InventoryComponent();

   const inventoryUseComponent = new InventoryUseComponent();

   // @SQUEAM
   setTimeout(() => {

      const holdingLimb = inventoryUseComponent.getLimbInfo(InventoryName.hotbar);
      const startHoldingLimbState = getCurrentLimbState(holdingLimb);
      
      holdingLimb.action = LimbAction.engageBow;
      holdingLimb.currentActionElapsedTicks = 0;
      holdingLimb.currentActionDurationTicks = QUIVER_ACCESS_TIME_TICKS + QUIVER_PULL_TIME_TICKS;
      holdingLimb.currentActionRate = 1;
      holdingLimb.currentActionStartLimbState = startHoldingLimbState;
      holdingLimb.currentActionEndLimbState = BOW_HOLDING_LIMB_STATE;

      // Meanwhile the drawing limb pulls an arrow out
      
      const drawingLimb = inventoryUseComponent.getLimbInfo(InventoryName.offhand);
      const startDrawingLimbState = getCurrentLimbState(drawingLimb);
      
      drawingLimb.action = LimbAction.moveLimbToQuiver;
      drawingLimb.currentActionElapsedTicks = 0;
      drawingLimb.currentActionDurationTicks = QUIVER_ACCESS_TIME_TICKS;
      drawingLimb.currentActionRate = 1;
      drawingLimb.currentActionStartLimbState = startDrawingLimbState;
      drawingLimb.currentActionEndLimbState = QUIVER_PULL_LIMB_STATE;
   }, 500);
   
   return {
      entityType: EntityType.tribeWorker,
      components: [
         transformComponent,
         healthComponent,
         statusEffectComponent,
         tribeComponent,
         tribeMemberComponent,
         tribesmanComponent,
         tribesmanAIComponent,
         aiHelperComponent,
         aiPathfindingComponent,
         aiAssignmentComponent,
         inventoryComponent,
         inventoryUseComponent
      ],
      lights: []
   };
}