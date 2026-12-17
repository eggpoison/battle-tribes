import { TribesmanAIType, ServerComponentType } from "../../../shared/src/components.js";
import { Entity } from "../../../shared/src/entities.js";
import { ItemType } from "../../../shared/src/items/items.js";
import { Packet } from "../../../shared/src/packets.js";
import { Settings } from "../../../shared/src/settings.js";
import { CRAFTING_RECIPES } from "../../../shared/src/items/crafting-recipes.js";
import { Bytes } from "../../../shared/src/constants.js";
import { ComponentArray } from "./ComponentArray.js";
import Tribe from "../Tribe.js";
import { EntityRelationship, TribeComponentArray } from "./TribeComponent.js";
import { tickTribesman } from "../entities/tribes/tribesman-ai/tribesman-ai.js";
import { entityExists, getGameTicks } from "../world.js";
import { HutComponentArray } from "./HutComponent.js";
import { TribesmanComponentArray } from "./TribesmanComponent.js";

// @Incomplete: periodically remove dead entities from the relations object
// @Incomplete: only keep track of tribesman relations

const enum Vars {
   ITEM_THROW_COOLDOWN_TICKS = (0.2 * Settings.TICK_RATE) | 0
}

/** Stores how much gifting an item to a tribesman increases your relations with them */
const GIFT_APPRECIATION_WEIGHTS: Record<ItemType, number> = {
   [ItemType.wood]: 1,
   [ItemType.workbench]: 3,
   [ItemType.woodenSword]: 5,
   [ItemType.woodenAxe]: 5,
   [ItemType.woodenPickaxe]: 5,
   [ItemType.woodenHammer]: 5,
   [ItemType.berry]: 1,
   [ItemType.rawBeef]: 1,
   [ItemType.cookedBeef]: 2,
   [ItemType.stoneChunk]: 1,
   [ItemType.stoneSword]: 8,
   [ItemType.stoneAxe]: 8,
   [ItemType.stonePickaxe]: 8,
   [ItemType.stoneHammer]: 8,
   [ItemType.leather]: 2,
   [ItemType.leatherBackpack]: 8,
   [ItemType.cactusSpine]: 0.5,
   [ItemType.yetiHide]: 2.5,
   [ItemType.frostcicle]: 1,
   [ItemType.slimeball]: 1,
   [ItemType.eyeball]: 1,
   [ItemType.fleshSword]: 8,
   [ItemType.tribeTotem]: 10,
   [ItemType.workerHut]: 15,
   [ItemType.barrel]: 8,
   [ItemType.frostSword]: 10,
   [ItemType.frostPickaxe]: 10,
   [ItemType.frostAxe]: 10,
   [ItemType.frostArmour]: 10,
   [ItemType.campfire]: 5,
   [ItemType.furnace]: 9,
   [ItemType.woodenBow]: 7,
   [ItemType.meatSuit]: 4,
   [ItemType.deepfrostHeart]: 4,
   [ItemType.rawFish]: 1,
   [ItemType.cookedFish]: 2,
   [ItemType.fishlordSuit]: 4,
   [ItemType.gatheringGloves]: 5,
   [ItemType.leatherArmour]: 8,
   [ItemType.woodenSpear]: 5,
   [ItemType.stoneSpear]: 5,
   [ItemType.paper]: 2,
   [ItemType.researchBench]: 12,
   [ItemType.woodenWall]: 3,
   [ItemType.stoneBattleaxe]: 10,
   [ItemType.livingRock]: 2,
   [ItemType.planterBox]: 7,
   [ItemType.reinforcedBow]: 10,
   [ItemType.crossbow]: 10,
   [ItemType.iceBow]: 7,
   [ItemType.poop]: -2,
   [ItemType.woodenSpikes]: 3,
   [ItemType.punjiSticks]: 4,
   [ItemType.ballista]: 20,
   [ItemType.slingTurret]: 10,
   [ItemType.healingTotem]: 10,
   [ItemType.leaf]: 0,
   [ItemType.herbalMedicine]: 3,
   [ItemType.leafSuit]: 3,
   [ItemType.seed]: 1,
   [ItemType.gardeningGloves]: 9,
   [ItemType.woodenFence]: 2,
   [ItemType.fertiliser]: 2,
   [ItemType.frostshaper]: 5,
   [ItemType.stonecarvingTable]: 6,
   [ItemType.woodenShield]: 3,
   [ItemType.slingshot]: 1,
   [ItemType.woodenBracings]: 1,
   [ItemType.fireTorch]: 1,
   [ItemType.slurb]: 1,
   [ItemType.slurbTorch]: 1,
   [ItemType.rawYetiFlesh]: 1,
   [ItemType.cookedYetiFlesh]: 1,
   [ItemType.mithrilOre]: 1,
   [ItemType.mithrilBar]: 1,
   [ItemType.mithrilSword]: 1,
   [ItemType.mithrilPickaxe]: 1,
   [ItemType.mithrilAxe]: 1,
   [ItemType.mithrilArmour]: 1,
   [ItemType.scrappy]: 1,
   [ItemType.cogwalker]: 1,
   [ItemType.automatonAssembler]: 1,
   [ItemType.mithrilAnvil]: 1,
   [ItemType.animalStaff]: 1,
   [ItemType.woodenArrow]: 1,
   [ItemType.tamingAlmanac]: 1,
   [ItemType.floorSign]: 1,
   [ItemType.pricklyPear]: 1,
   [ItemType.rawCrabMeat]: 1,
   [ItemType.cookedCrabMeat]: 1,
   [ItemType.chitin]: 1,
   [ItemType.crabplateArmour]: 1,
   [ItemType.dustfleaEgg]: 1,
   [ItemType.snowberry]: 1,
   [ItemType.rawSnobeMeat]: 1,
   [ItemType.snobeStew]: 1,
   [ItemType.snobeHide]: 1,
   [ItemType.inguSerpentTooth]: 1,
   [ItemType.iceWringer]: 1,
   [ItemType.rawTukmokMeat]: 1,
   [ItemType.cookedTukmokMeat]: 1,
   [ItemType.tukmokFurHide]: 1,
   [ItemType.winterskinArmour]: 1,
   [ItemType.ivoryTusk]: 1,
   [ItemType.ivorySpear]: 1,
   [ItemType.rock]: 1,
   [ItemType.stick]: 1,
   [ItemType.flintRock]: 3
};

export const enum TribesmanPathType {
   default,
   haulingToBarrel,
   /** Indicates that the path was caused by another tribesman wanting them to come */
   tribesmanRequest
}

export class TribesmanAIComponent {
   /** ID of the hut which spawned the tribesman */
   public hut: Entity = 0;

   public currentAIType = TribesmanAIType.idle;

   // @Memory @Speed: This is only used to clear the ResearchBenchComponent's preemptiveOccupeeID value when
   // the tribesmen finishes researching, is there some better way which doesn't need having this value?
   public targetResearchBenchID = 0;

   /** Artificial cooldown added to tribesmen to make them a bit worse at bow combat */
   public extraBowCooldownTicks = 0;

   /** The number of ticks that had occured when the tribesman last had line of sight to an enemy */
   public lastEnemyLineOfSightTicks = 0;

   // @Cleanup: name
   public helpX = 0;
   public helpY = 0;
   public ticksSinceLastHelpRequest = 99999;

   /** Stores relations with tribesman from other tribes */
   public tribesmanRelations: Partial<Record<number, number>> = {};

   public currentCraftingRecipeIdx = 0;
   public currentCraftingTicks = 0;

   public lastItemThrowTicks = 0;

   // @Hack
   public targetEntity: Entity = 0;
}

export const TribesmanAIComponentArray = new ComponentArray<TribesmanAIComponent>(ServerComponentType.tribesmanAI, true, getDataLength, addDataToPacket);
TribesmanAIComponentArray.onJoin = onJoin;
TribesmanAIComponentArray.onTick = {
   tickInterval: 1,
   func: tickTribesman
};
TribesmanAIComponentArray.onRemove = onRemove;

function onJoin(entity: Entity): void {
   const tribesmanAIComponent = TribesmanAIComponentArray.getComponent(entity);
   tribesmanAIComponent.lastEnemyLineOfSightTicks = getGameTicks();
}

function getDataLength(): number {
   return 4 * Bytes.Float32;
}

function addDataToPacket(packet: Packet, entity: Entity, player: Entity | null): void {
   const tribesmanComponent = TribesmanAIComponentArray.getComponent(entity);

   let craftingProgress: number;
   let craftingItemType: ItemType;
   if (tribesmanComponent.currentAIType === TribesmanAIType.crafting) {
      const recipe = CRAFTING_RECIPES[tribesmanComponent.currentCraftingRecipeIdx];
      craftingProgress = tribesmanComponent.currentCraftingTicks / recipe.aiCraftTimeTicks;

      craftingItemType = recipe.product;
   } else {
      craftingProgress = 0;
      craftingItemType = 0;
   }

   packet.writeNumber(tribesmanComponent.currentAIType);
   const relationsWithPlayer = player !== null && tribesmanComponent.tribesmanRelations[player] !== undefined ? tribesmanComponent.tribesmanRelations[player]! : 0;
   packet.writeNumber(relationsWithPlayer);
   packet.writeNumber(craftingItemType);
   packet.writeNumber(craftingProgress);
}

const adjustTribesmanRelations = (tribesmanID: number, otherTribesmanID: number, adjustment: number): void => {
   // Players don't have relations
   if (!TribesmanAIComponentArray.hasComponent(tribesmanID)) {
      return;
   }
   
   const tribesmanComponent = TribesmanAIComponentArray.getComponent(tribesmanID);
   const relations = tribesmanComponent.tribesmanRelations;

   if (relations[otherTribesmanID] === undefined) {
      relations[otherTribesmanID] = adjustment;
   } else {
      relations[otherTribesmanID]! += adjustment;
   }

   if (relations[otherTribesmanID]! < -100) {
      relations[otherTribesmanID] = -100;
   } else if (relations[otherTribesmanID]! > 100) {
      relations[otherTribesmanID] = 100;
   }
}

export function adjustTribeRelations(attackedTribe: Tribe, attackingTribe: Tribe, attackedEntityID: number, attackedAdjustment: number, defaultAdjustment: number): void {
   if (attackedTribe === attackingTribe) {
      return;
   }
   
   // @Speed
   for (const tribesmanID of attackingTribe.entities) {
      if (!TribesmanComponentArray.hasComponent(tribesmanID)) {
         continue;
      }

      for (const attackedTribesmanID of attackedTribe.entities) {
         if (!TribesmanComponentArray.hasComponent(attackedTribesmanID)) {
            continue;
         }

         const adjustment = attackedTribesmanID === attackedEntityID ? attackedAdjustment : defaultAdjustment;
         adjustTribesmanRelations(attackedTribesmanID, tribesmanID, adjustment);
      }
   }
}

// @Incomplete @Bug: this doesn't do anything rn as the data is lost when the tribesman is removed. need to keep track of it across tribesman lives.
export function adjustTribesmanRelationsAfterKill(tribesman: Entity, attackingTribesman: Entity): void {
   if (!TribeComponentArray.hasComponent(attackingTribesman)) {
      return;
   }
   
   const tribeComponent = TribeComponentArray.getComponent(tribesman);
   const otherTribeComponent = TribeComponentArray.getComponent(attackingTribesman);

   adjustTribeRelations(tribeComponent.tribe, otherTribeComponent.tribe, tribesman, -200, -200);
}

export function adjustTribesmanRelationsAfterGift(tribesman: Entity, giftingTribesman: Entity, giftItemType: ItemType, giftItemAmount: number): void {
   const adjustment = GIFT_APPRECIATION_WEIGHTS[giftItemType] * giftItemAmount;
   adjustTribesmanRelations(tribesman, giftingTribesman, adjustment);
}

export function getItemGiftAppreciation(itemType: ItemType): number {
   return GIFT_APPRECIATION_WEIGHTS[itemType];
}

export function itemThrowIsOnCooldown(tribesmanComponent: TribesmanAIComponent): boolean {
   const ticksSinceThrow = getGameTicks() - tribesmanComponent.lastItemThrowTicks;
   return ticksSinceThrow <= Vars.ITEM_THROW_COOLDOWN_TICKS;
}

function onRemove(worker: Entity): void {
   // 
   // Attempt to respawn the tribesman when it is killed
   // 
   
   const tribesmanComponent = TribesmanAIComponentArray.getComponent(worker);

   // Only respawn the tribesman if their hut is alive
   if (!entityExists(tribesmanComponent.hut)) {
      return;
   }
   
   const hutComponent = HutComponentArray.getComponent(tribesmanComponent.hut);
   if (hutComponent.isRecalling) {
      hutComponent.hasSpawnedTribesman = false;
   } else {
      const tribeComponent = TribeComponentArray.getComponent(worker);
      tribeComponent.tribe.respawnTribesman(tribesmanComponent.hut);
   }
}