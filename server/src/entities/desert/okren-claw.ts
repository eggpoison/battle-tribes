import { createRectangularBox, HitboxCollisionType, HitboxTag, setBoxPivotType, PivotPointType, boxIsFlipped, BoxFlagBit } from "../../../../shared/dist/boxes.js";
import { CollisionBit, DEFAULT_COLLISION_MASK } from "../../../../shared/dist/collision.js";
import { EntityType } from "../../../../shared/dist/entities.js";
import { Point } from "../../../../shared/dist/utils.js";
import { EntityConfig } from "../../components.js";
import { EdibleComponent } from "../../components/EdibleComponent.js";
import { HealthComponent } from "../../components/HealthComponent.js";
import { OkrenClawComponent, OkrenClawGrowthStage } from "../../components/OkrenClawComponent.js";
import { OkrenAgeStage } from "../../components/OkrenComponent.js";
import { StatusEffectComponent } from "../../components/StatusEffectComponent.js";
import { addHitboxToTransformComponent, TransformComponent } from "../../components/TransformComponent.js";
import { createHitbox, setHitboxFlipX, setHitboxTag } from "../../hitboxes.js";

const MAX_HEALTHS = [20, 25, 30, 35, 40];
const ENERGIES = [400, 600, 800, 1000, 1200];

export function getOkrenClawBigArmSegmentSize(size: OkrenAgeStage, growthStage: OkrenClawGrowthStage): Point {
   switch (size) {
      case OkrenAgeStage.juvenile: return new Point(36, 72);
      case OkrenAgeStage.youth:    return new Point(36, 72);
      case OkrenAgeStage.adult:    return new Point(36, 72);
      case OkrenAgeStage.elder:    return new Point(36, 72);
      case OkrenAgeStage.ancient: {
         switch (growthStage) {
            case OkrenClawGrowthStage.ONE:   return new Point(28, 56);
            case OkrenClawGrowthStage.TWO:   return new Point(36, 72);
            case OkrenClawGrowthStage.THREE: return new Point(36, 72);
            case OkrenClawGrowthStage.FOUR:  return new Point(36, 72);
         }
      }
   }
}

export function getOkrenClawBigArmSegmentOffset(size: OkrenAgeStage, growthStage: OkrenClawGrowthStage): Point {
   switch (size) {
      case OkrenAgeStage.juvenile: return new Point(52, 66);
      case OkrenAgeStage.youth:    return new Point(64, 68);
      case OkrenAgeStage.adult:    return new Point(74, 72);
      case OkrenAgeStage.elder:    return new Point(80, 84);
      case OkrenAgeStage.ancient: {
         switch (growthStage) {
            case OkrenClawGrowthStage.ONE:   return new Point(72, 70);
            case OkrenClawGrowthStage.TWO:   return new Point(74, 72);
            case OkrenClawGrowthStage.THREE: return new Point(80, 84);
            case OkrenClawGrowthStage.FOUR:  return new Point(86, 90);
         }
      }
   }
}

export function getOkrenClawMediumArmSegmentSize(size: OkrenAgeStage, growthStage: OkrenClawGrowthStage): Point {
   switch (size) {
      case OkrenAgeStage.juvenile: return new Point(20, 40);
      case OkrenAgeStage.youth:    return new Point(20, 40);
      case OkrenAgeStage.adult:    return new Point(20, 40);
      case OkrenAgeStage.elder:    return new Point(20, 40);
      case OkrenAgeStage.ancient:  {
         switch (growthStage) {
            case OkrenClawGrowthStage.ONE:   return new Point(20, 40);
            case OkrenClawGrowthStage.TWO:   return new Point(20, 40);
            case OkrenClawGrowthStage.THREE: return new Point(28, 60);
            case OkrenClawGrowthStage.FOUR:  return new Point(36, 72);
         }
      }
   }
}

export function getOkrenClawMediumArmSegmentOffset(size: OkrenAgeStage, growthStage: OkrenClawGrowthStage): Point {
   switch (size) {
      case OkrenAgeStage.juvenile: return new Point(0, 64);
      case OkrenAgeStage.youth:    return new Point(4, 68);
      case OkrenAgeStage.adult:    return new Point(4, 72);
      case OkrenAgeStage.elder:    return new Point(4, 74);
      case OkrenAgeStage.ancient:  {
         switch (growthStage) {
            case OkrenClawGrowthStage.ONE:   return new Point(4, 40);
            case OkrenClawGrowthStage.TWO:   return new Point(4, 48);
            case OkrenClawGrowthStage.THREE: return new Point(4, 62);
            case OkrenClawGrowthStage.FOUR:  return new Point(4, 76);
         }
      }
   }
}

export function getOkrenClawSlashingArmSegmentSize(size: OkrenAgeStage, growthStage: OkrenClawGrowthStage): Point {
   switch (size) {
      case OkrenAgeStage.juvenile: return new Point(20, 80);
      case OkrenAgeStage.youth:    return new Point(20, 80);
      case OkrenAgeStage.adult:    return new Point(20, 80);
      case OkrenAgeStage.elder:    return new Point(20, 80);
      case OkrenAgeStage.ancient:  {
         switch (growthStage) {
            case OkrenClawGrowthStage.ONE:   return new Point(12, 32);
            case OkrenClawGrowthStage.TWO:   return new Point(16, 42);
            case OkrenClawGrowthStage.THREE: return new Point(16, 56);
            case OkrenClawGrowthStage.FOUR:  return new Point(20, 80);
         }
      }
   }
}

export function getOkrenClawSlashingArmSegmentOffset(size: OkrenAgeStage, growthStage: OkrenClawGrowthStage): Point {
   switch (size) {
      case OkrenAgeStage.juvenile: return new Point(0, 56);
      case OkrenAgeStage.youth:    return new Point(0, 60);
      case OkrenAgeStage.adult:    return new Point(0, 68);
      case OkrenAgeStage.elder:    return new Point(0, 78);
      case OkrenAgeStage.ancient:  {
         switch (growthStage) {
            case OkrenClawGrowthStage.ONE:   return new Point(0, 36);
            case OkrenClawGrowthStage.TWO:   return new Point(0, 48);
            case OkrenClawGrowthStage.THREE: return new Point(0, 56);
            case OkrenClawGrowthStage.FOUR:  return new Point(0, 78);
         }
      }
   }
}

export function createOkrenClawConfig(x: number, y: number, angle: number, size: OkrenAgeStage, growthStage: OkrenClawGrowthStage, sideIsFlipped: boolean): EntityConfig {
   const transformComponent = new TransformComponent();

   const bigArmSegmentSize = getOkrenClawBigArmSegmentSize(size, growthStage);
   const bigArmSegmentOffset = getOkrenClawBigArmSegmentOffset(size, growthStage);
   
   const bigArmSegmentHitbox = createHitbox(transformComponent, null, createRectangularBox(x + bigArmSegmentOffset.x, y + bigArmSegmentOffset.y, bigArmSegmentOffset.x, bigArmSegmentOffset.y, Math.PI * 0.3, bigArmSegmentSize.x, bigArmSegmentSize.y), 2 * 2, HitboxCollisionType.soft, CollisionBit.default, DEFAULT_COLLISION_MASK);
   setHitboxTag(bigArmSegmentHitbox, HitboxTag.okrenBigArmSegment);
   setHitboxFlipX(bigArmSegmentHitbox, sideIsFlipped);
   bigArmSegmentHitbox.box.pivotX = -2;
   bigArmSegmentHitbox.box.pivotY = -38;
   addHitboxToTransformComponent(transformComponent, bigArmSegmentHitbox);

   const mediumArmSegmentSize = getOkrenClawMediumArmSegmentSize(size, growthStage);
   const mediumArmSegmentOffset = getOkrenClawMediumArmSegmentOffset(size, growthStage);

   const mediumArmSegmentHitbox = createHitbox(transformComponent, bigArmSegmentHitbox, createRectangularBox(bigArmSegmentHitbox.box.posX + mediumArmSegmentOffset.x, bigArmSegmentHitbox.box.posY + mediumArmSegmentOffset.y, mediumArmSegmentOffset.x, mediumArmSegmentOffset.y, -Math.PI * 0.3, mediumArmSegmentSize.x, mediumArmSegmentSize.y), 1.5 * 2, HitboxCollisionType.soft, CollisionBit.default, DEFAULT_COLLISION_MASK);
   setHitboxTag(mediumArmSegmentHitbox, HitboxTag.okrenMediumArmSegment);
   // @Temporary?? see if this absolute stuff works right
   // let mediumArmPivotY: number;
   // switch (size) {
   //    case OkrenAgeStage.juvenile: mediumArmPivotY = -28; break;
   //    case OkrenAgeStage.youth:    mediumArmPivotY = -32; break;
   //    case OkrenAgeStage.adult:    mediumArmPivotY = -36; break;
   //    case OkrenAgeStage.elder:    mediumArmPivotY = -38; break;
   //    case OkrenAgeStage.ancient:  mediumArmPivotY = -38; break;
   // }
   // mediumArmSegmentHitbox.box.pivot = createAbsolutePivotPoint(0, mediumArmPivotY);
   mediumArmSegmentHitbox.box.pivotY = -0.5;
   setBoxPivotType(mediumArmSegmentHitbox.box, PivotPointType.normalised);
   addHitboxToTransformComponent(transformComponent, mediumArmSegmentHitbox);
   
   const slashingArmSegmentSize = getOkrenClawSlashingArmSegmentSize(size, growthStage);
   const slashingArmSegmentOffset = getOkrenClawSlashingArmSegmentOffset(size, growthStage);;

   const slashingArmSegmentHitbox = createHitbox(transformComponent, mediumArmSegmentHitbox, createRectangularBox(mediumArmSegmentHitbox.box.posX + slashingArmSegmentOffset.x, mediumArmSegmentHitbox.box.posY + slashingArmSegmentOffset.y, slashingArmSegmentOffset.x, slashingArmSegmentOffset.y, -Math.PI * 0.3, slashingArmSegmentSize.x, slashingArmSegmentSize.y), 0.8 * 2, HitboxCollisionType.soft, CollisionBit.default, DEFAULT_COLLISION_MASK);
   setHitboxTag(slashingArmSegmentHitbox, HitboxTag.okrenArmSegmentOfSlashingAndDestruction);
   // @Temporary?
   // let smallArmPivotPoint: PivotPoint;
   // switch (size) {
   //    case OkrenAgeStage.juvenile: smallArmPivotPoint = createAbsolutePivotPoint(0, -26); break;
   //    case OkrenAgeStage.youth:    smallArmPivotPoint = createAbsolutePivotPoint(0, -30); break;
   //    case OkrenAgeStage.adult:    smallArmPivotPoint = createAbsolutePivotPoint(0, -32); break;
   //    case OkrenAgeStage.elder:    smallArmPivotPoint = createAbsolutePivotPoint(0, -36); break;
   //    case OkrenAgeStage.ancient:  smallArmPivotPoint = createAbsolutePivotPoint(-4, -40); break;
   // }
   // slashingArmSegmentHitbox.box.pivot = smallArmPivotPoint;
   slashingArmSegmentHitbox.box.pivotX = -0.1;
   slashingArmSegmentHitbox.box.pivotY = -0.5;
   setBoxPivotType(slashingArmSegmentHitbox.box, PivotPointType.normalised);
   addHitboxToTransformComponent(transformComponent, slashingArmSegmentHitbox);

   const statusEffectComponent = new StatusEffectComponent(0);
   
   // @SQUEAM
   const healthComponent = new HealthComponent(MAX_HEALTHS[size] * 10);

   const edibleComponent = new EdibleComponent(ENERGIES[size]);
   
   const okrenClawComponent = new OkrenClawComponent(size, growthStage);

   return {
      entityType: EntityType.okrenClaw,
      components: [
         transformComponent,
         statusEffectComponent,
         healthComponent,
         edibleComponent,
         okrenClawComponent
      ],
      lights: []
   };
}