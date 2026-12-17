import { AttackPatternInfo, AttackTimingsInfo, AXE_ATTACK_TIMINGS, UNARMED_ATTACK_PATTERNS, DEFAULT_ATTACK_TIMINGS, DEFAULT_ITEM_DAMAGE_BOX_INFO, HAMMER_ATTACK_TIMINGS, LimbHeldItemDamageBoxInfo, PICKAXE_ATTACK_PATTERNS, PICKAXE_ATTACK_TIMINGS, PICKAXE_ITEM_DAMAGE_BOX_INFO, SHIELD_BLOCKING_DAMAGE_BOX_INFO, SPEAR_ATTACK_PATTERNS, SPEAR_ATTACK_TIMINGS, SPEAR_DAMAGE_BOX_INFO, SWORD_ATTACK_TIMINGS, SWORD_ITEM_DAMAGE_BOX_INFO, TOOL_ITEM_DAMAGE_BOX_INFO, LimbConfiguration, IVORY_SPEAR_DAMAGE_BOX_INFO } from "../attack-patterns.js";
import { Entity, EntityType } from "../entities.js";
import { Settings } from "../settings.js";
import { StructureType } from "../structures.js";
import { assert } from "../utils.js";

export const enum ItemType {
   wood,
   workbench,
   woodenSword,
   woodenAxe,
   woodenPickaxe,
   woodenHammer,
   woodenSpear,
   berry,
   rawBeef,
   cookedBeef,
   stoneChunk,
   stoneSword,
   stoneAxe,
   stonePickaxe,
   stoneHammer,
   stoneSpear,
   leather,
   leatherBackpack,
   cactusSpine,
   yetiHide,
   frostcicle,
   slimeball,
   eyeball,
   fleshSword,
   tribeTotem,
   workerHut,
   barrel,
   frostSword,
   frostPickaxe,
   frostAxe,
   frostArmour,
   campfire,
   furnace,
   woodenBow,
   meatSuit,
   deepfrostHeart,
   rawFish,
   cookedFish,
   fishlordSuit,
   gatheringGloves,
   leatherArmour,
   paper,
   researchBench,
   woodenWall,
   stoneBattleaxe,
   livingRock,
   planterBox,
   reinforcedBow,
   crossbow,
   iceBow,
   poop,
   woodenSpikes,
   punjiSticks,
   ballista,
   slingTurret,
   healingTotem,
   leaf,
   herbalMedicine,
   leafSuit,
   seed,
   gardeningGloves,
   woodenFence,
   fertiliser,
   frostshaper,
   stonecarvingTable,
   woodenShield,
   slingshot,
   woodenBracings,
   fireTorch,
   slurb,
   slurbTorch,
   rawYetiFlesh,
   cookedYetiFlesh,
   mithrilOre,
   mithrilBar,
   mithrilSword,
   mithrilPickaxe,
   mithrilAxe,
   mithrilArmour,
   scrappy,
   cogwalker,
   automatonAssembler,
   mithrilAnvil,
   animalStaff,
   woodenArrow,
   tamingAlmanac,
   floorSign,
   pricklyPear,
   rawCrabMeat,
   cookedCrabMeat,
   chitin,
   crabplateArmour,
   dustfleaEgg,
   snowberry,
   rawSnobeMeat,
   snobeStew,
   snobeHide,
   inguSerpentTooth,
   iceWringer,
   rawTukmokMeat,
   cookedTukmokMeat,
   tukmokFurHide,
   winterskinArmour,
   ivoryTusk,
   ivorySpear,
   rock,
   stick,
   flintRock,
   rudimentaryStoneAxe
}

// @Cleanup @Robustness: pretty sure there's a C++ thing to automatically do this
export const ItemTypeString: Record<ItemType, string> = {
   [ItemType.wood]: "wood",
   [ItemType.workbench]: "workbench",
   [ItemType.woodenSword]: "wooden_sword",
   [ItemType.woodenAxe]: "wooden_axe",
   [ItemType.woodenPickaxe]: "wooden_pickaxe",
   [ItemType.berry]: "berry",
   [ItemType.rawBeef]: "raw beef",
   [ItemType.cookedBeef]: "cooked_beef",
   [ItemType.stoneChunk]: "stone_chunk",
   [ItemType.stoneSword]: "stone_sword",
   [ItemType.stoneAxe]: "stone_axe",
   [ItemType.stonePickaxe]: "stone_pickaxe",
   [ItemType.stoneHammer]: "stone_hammer",
   [ItemType.leather]: "leather",
   [ItemType.leatherBackpack]: "leather_backpack",
   [ItemType.cactusSpine]: "cactus_spine",
   [ItemType.yetiHide]: "yeti_hide",
   [ItemType.frostcicle]: "frostcicle",
   [ItemType.slimeball]: "slimeball",
   [ItemType.eyeball]: "eyeball",
   [ItemType.fleshSword]: "flesh_sword",
   [ItemType.tribeTotem]: "tribe_totem",
   [ItemType.workerHut]: "worker_hut",
   [ItemType.barrel]: "barrel",
   [ItemType.frostSword]: "Frost Sword",
   [ItemType.frostPickaxe]: "Frost Pickaxe",
   [ItemType.frostAxe]: "Frost Axe",
   [ItemType.frostArmour]: "Frost Armour",
   [ItemType.campfire]: "campfire",
   [ItemType.furnace]: "furnace",
   [ItemType.woodenBow]: "wooden_bow",
   [ItemType.meatSuit]: "meat_suit",
   [ItemType.deepfrostHeart]: "deepfrost_heart",
   [ItemType.rawFish]: "raw_fish",
   [ItemType.cookedFish]: "cooked_fish",
   [ItemType.fishlordSuit]: "fishlord_suit",
   [ItemType.gatheringGloves]: "gathering_gloves",
   [ItemType.leatherArmour]: "leather_armour",
   [ItemType.woodenSpear]: "Wooden Spear",
   [ItemType.stoneSpear]: "Stone Spear",
   [ItemType.paper]: "paper",
   [ItemType.researchBench]: "research_bench",
   [ItemType.woodenWall]: "wooden_wall",
   [ItemType.woodenHammer]: "wooden_hammer",
   [ItemType.stoneBattleaxe]: "stone_battleaxe",
   [ItemType.livingRock]: "living_rock",
   [ItemType.planterBox]: "planter_box",
   [ItemType.reinforcedBow]: "reinforced_bow",
   [ItemType.crossbow]: "crossbow",
   [ItemType.iceBow]: "ice_bow",
   [ItemType.poop]: "poop",
   [ItemType.woodenSpikes]: "wooden_spikes",
   [ItemType.punjiSticks]: "punji_sticks",
   [ItemType.ballista]: "ballista",
   [ItemType.slingTurret]: "sling_turret",
   [ItemType.healingTotem]: "healing_totem",
   [ItemType.leaf]: "leaf",
   [ItemType.herbalMedicine]: "herbal_medicine",
   [ItemType.leafSuit]: "leaf_suit",
   [ItemType.seed]: "seed",
   [ItemType.gardeningGloves]: "gardening_gloves",
   [ItemType.woodenFence]: "wooden_fence",
   [ItemType.fertiliser]: "fertiliser",
   [ItemType.frostshaper]: "frostshaper",
   [ItemType.stonecarvingTable]: "stonecarving_table",
   [ItemType.woodenShield]: "Wooden Shield",
   [ItemType.slingshot]: "Slingshot",
   [ItemType.woodenBracings]: "Wooden Bracings",
   [ItemType.fireTorch]: "Fire Torch",
   [ItemType.slurb]: "Slurb",
   [ItemType.slurbTorch]: "Slurb Torch",
   [ItemType.rawYetiFlesh]: "Raw Yeti Flesh",
   [ItemType.cookedYetiFlesh]: "Cooked Yeti Flesh",
   [ItemType.mithrilOre]: "Mithril Ore",
   [ItemType.mithrilBar]: "Mithril Bar",
   [ItemType.mithrilSword]: "Mithril Sword",
   [ItemType.mithrilPickaxe]: "Mithril Pickaxe",
   [ItemType.mithrilAxe]: "Mithril Axe",
   [ItemType.mithrilArmour]: "Mithril Armour",
   [ItemType.scrappy]: "Scrappy",
   [ItemType.cogwalker]: "Cogwalker",
   [ItemType.automatonAssembler]: "Automaton Assembler",
   [ItemType.mithrilAnvil]: "Mithril Anvil",
   [ItemType.animalStaff]: "Animal Staff",
   [ItemType.woodenArrow]: "Wooden Arrow",
   [ItemType.tamingAlmanac]: "Taming Almanac",
   [ItemType.floorSign]: "Floor Sign",
   [ItemType.pricklyPear]: "Prickly Pear",
   [ItemType.rawCrabMeat]: "Raw Crab Meat",
   [ItemType.cookedCrabMeat]: "Cooked Crab Meat",
   [ItemType.chitin]: "Chitin",
   [ItemType.crabplateArmour]: "Crabplate Armour",
   [ItemType.dustfleaEgg]: "Dustflea Egg",
   [ItemType.snowberry]: "Snowberry",
   [ItemType.rawSnobeMeat]: "Snobe Meat",
   [ItemType.snobeStew]: "Snobe Stew",
   [ItemType.snobeHide]: "Snobe Hide",
   [ItemType.inguSerpentTooth]: "Ingu Serpent Tooth",
   [ItemType.iceWringer]: "Ice Wringer",
   [ItemType.rawTukmokMeat]: "Raw Tukmok Meat",
   [ItemType.cookedTukmokMeat]: "Cooked Tukmok Meat",
   [ItemType.tukmokFurHide]: "Tukmok Fur Hide",
   [ItemType.winterskinArmour]: "Winterskin Armour",
   [ItemType.ivoryTusk]: "Ivory Tusk",
   [ItemType.ivorySpear]: "Ivory Spear",
   [ItemType.rock]: "Rock",
   [ItemType.stick]: "Stick",
   [ItemType.flintRock]: "Flint",
   [ItemType.rudimentaryStoneAxe]: "Rudimentary Stone Axe"
};

export const NUM_ITEM_TYPES = Object.keys(ItemTypeString).length;

export const ALL_ITEM_TYPES: ItemType[] = [];
for (let i = 0; i < NUM_ITEM_TYPES; i++) {
   ALL_ITEM_TYPES.push(i);
}

export function getItemTypeFromString(itemTypeString: string): ItemType | null {
   for (let itemType: ItemType = 0; itemType < NUM_ITEM_TYPES; itemType++) {
      if (ItemTypeString[itemType] === itemTypeString) {
         return itemType;
      }
   }

   return null;
}

export interface BaseItemInfo {
   /** The type of entity the item represents. Will be EntityType.itemEntity if there is no specific entity. */
   readonly entityType: EntityType;
}

export interface StackableItemInfo extends BaseItemInfo {
   readonly stackSize: number;
}

export enum ConsumableItemCategory {
   food,
   medicine
}

export interface ConsumableItemInfo extends StackableItemInfo {
   readonly healAmount: number;
   readonly consumeTime: number;
   readonly consumableItemCategory: ConsumableItemCategory;
}

// @Cleanup: Is this necessary?
export type ToolType = "sword" | "bow" | "axe" | "pickaxe" | "spear" | "hammer" | "battleaxe";

export interface ToolItemInfo extends StackableItemInfo {
   readonly toolType: ToolType;
   readonly damage: number;
   readonly knockback: number;
}

export interface SwordItemInfo extends ToolItemInfo {
   readonly toolType: "sword";
}

export interface BowItemInfo extends BaseItemInfo {
   readonly projectileDamage: number;
   readonly projectileKnockback: number;
   readonly shotChargeTimeTicks: number;
   readonly projectileSpeed: number;
   /** The units of speed that the arrow's velocity gets decreased by each second */
   readonly airResistance: number;
}

export interface CrossbowItemInfo extends BowItemInfo {}

export interface AxeItemInfo extends ToolItemInfo {
   readonly toolType: "axe";
}

export interface PickaxeItemInfo extends ToolItemInfo {
   readonly toolType: "pickaxe";
   readonly wallDamage: number;
}

export interface HammerItemInfo extends ToolItemInfo {
   readonly toolType: "hammer";
   /** Health that the hammer restores when hitting friendly buildings */
   readonly repairAmount: number;
   readonly workAmount: number;
}

export interface PlaceableItemInfo extends StackableItemInfo {}

export interface BackpackItemInfo extends BaseItemInfo {
   /** Width of the backpack inventory in terms of item slots. */
   readonly inventoryWidth: number;
   /** Width of the backpack inventory in terms of item slots. */
   readonly inventoryHeight: number
}

export interface ArmourItemInfo extends BaseItemInfo {
   readonly defence: number;
}

export interface GloveItemInfo extends BaseItemInfo {}

export interface SpearItemInfo extends ToolItemInfo {}

export interface BattleaxeItemInfo extends ToolItemInfo {}

export interface ShieldItemInfo extends BaseItemInfo {}

export interface SlingshotItemInfo extends BaseItemInfo {}

export interface AnimalStaffItemInfo extends BaseItemInfo {
   readonly controlRange: number;
}

export interface TamingAlmanacItemInfo extends BaseItemInfo {}

export interface ItemInfoRecord {
   stackable: StackableItemInfo;
   healing: ConsumableItemInfo;
   sword: SwordItemInfo;
   bow: BowItemInfo;
   axe: AxeItemInfo;
   pickaxe: PickaxeItemInfo
   placeable: PlaceableItemInfo;
   backpack: BackpackItemInfo;
   armour: ArmourItemInfo;
   glove: GloveItemInfo;
   spear: SpearItemInfo;
   hammer: HammerItemInfo;
   battleaxe: BattleaxeItemInfo;
   crossbow: CrossbowItemInfo;
   shield: ShieldItemInfo;
   slingshot: SlingshotItemInfo;
   animalStaff: AnimalStaffItemInfo;
   tamingAlmanac: TamingAlmanacItemInfo;
}

export interface AttackInfo {
   readonly attackPatterns: Record<LimbConfiguration, AttackPatternInfo> | null;
   readonly attackTimings: AttackTimingsInfo;
   readonly heldItemDamageBoxInfo: LimbHeldItemDamageBoxInfo;
}

const UNARMED_ATTACK_INFO: Readonly<AttackInfo> = {
   attackPatterns: UNARMED_ATTACK_PATTERNS,
   attackTimings: DEFAULT_ATTACK_TIMINGS,
   heldItemDamageBoxInfo: DEFAULT_ITEM_DAMAGE_BOX_INFO
};

/** If an entry is null, then that item category can't attack. */
const ITEM_CATEGORY_ATTACK_INFO_RECORD: Record<keyof ItemInfoRecord, Readonly<AttackInfo>> = {
   stackable: {
      attackPatterns: UNARMED_ATTACK_PATTERNS,
      attackTimings: DEFAULT_ATTACK_TIMINGS,
      heldItemDamageBoxInfo: DEFAULT_ITEM_DAMAGE_BOX_INFO
   },
   healing: {
      attackPatterns: UNARMED_ATTACK_PATTERNS,
      attackTimings: DEFAULT_ATTACK_TIMINGS,
      heldItemDamageBoxInfo: DEFAULT_ITEM_DAMAGE_BOX_INFO
   },
   sword: {
      attackPatterns: UNARMED_ATTACK_PATTERNS,
      attackTimings: SWORD_ATTACK_TIMINGS,
      heldItemDamageBoxInfo: SWORD_ITEM_DAMAGE_BOX_INFO
   },
   bow: {
      attackPatterns: UNARMED_ATTACK_PATTERNS,
      attackTimings: DEFAULT_ATTACK_TIMINGS,
      heldItemDamageBoxInfo: DEFAULT_ITEM_DAMAGE_BOX_INFO
   },
   axe: {
      attackPatterns: UNARMED_ATTACK_PATTERNS,
      attackTimings: AXE_ATTACK_TIMINGS,
      heldItemDamageBoxInfo: TOOL_ITEM_DAMAGE_BOX_INFO
   },
   pickaxe: {
      attackPatterns: UNARMED_ATTACK_PATTERNS,
      attackTimings: PICKAXE_ATTACK_TIMINGS,
      heldItemDamageBoxInfo: PICKAXE_ITEM_DAMAGE_BOX_INFO
   },
   placeable: {
      attackPatterns: UNARMED_ATTACK_PATTERNS,
      attackTimings: DEFAULT_ATTACK_TIMINGS,
      heldItemDamageBoxInfo: DEFAULT_ITEM_DAMAGE_BOX_INFO
   },
   backpack: {
      attackPatterns: UNARMED_ATTACK_PATTERNS,
      attackTimings: DEFAULT_ATTACK_TIMINGS,
      heldItemDamageBoxInfo: DEFAULT_ITEM_DAMAGE_BOX_INFO
   },
   armour: {
      attackPatterns: UNARMED_ATTACK_PATTERNS,
      attackTimings: DEFAULT_ATTACK_TIMINGS,
      heldItemDamageBoxInfo: DEFAULT_ITEM_DAMAGE_BOX_INFO
   },
   glove: {
      attackPatterns: UNARMED_ATTACK_PATTERNS,
      attackTimings: DEFAULT_ATTACK_TIMINGS,
      heldItemDamageBoxInfo: DEFAULT_ITEM_DAMAGE_BOX_INFO
   },
   spear: {
      attackPatterns: SPEAR_ATTACK_PATTERNS,
      attackTimings: SPEAR_ATTACK_TIMINGS,
      heldItemDamageBoxInfo: SPEAR_DAMAGE_BOX_INFO
   },
   hammer: {
      attackPatterns: UNARMED_ATTACK_PATTERNS,
      attackTimings: HAMMER_ATTACK_TIMINGS,
      heldItemDamageBoxInfo: TOOL_ITEM_DAMAGE_BOX_INFO
   },
   battleaxe: {
      attackPatterns: UNARMED_ATTACK_PATTERNS,
      attackTimings: HAMMER_ATTACK_TIMINGS,
      heldItemDamageBoxInfo: SWORD_ITEM_DAMAGE_BOX_INFO
   },
   crossbow: {
      attackPatterns: UNARMED_ATTACK_PATTERNS,
      attackTimings: DEFAULT_ATTACK_TIMINGS,
      heldItemDamageBoxInfo: DEFAULT_ITEM_DAMAGE_BOX_INFO
   },
   shield: {
      attackPatterns: null,
      attackTimings: {
         windupTimeTicks: 0,
         swingTimeTicks: 0,
         returnTimeTicks: 0,
         restTimeTicks: 0,
         /** If null, then the attack cannot block. */
         blockTimeTicks: Math.floor(0.2 * Settings.TICK_RATE)
      },
      heldItemDamageBoxInfo: SHIELD_BLOCKING_DAMAGE_BOX_INFO
   },
   slingshot: {
      attackPatterns: UNARMED_ATTACK_PATTERNS,
      attackTimings: DEFAULT_ATTACK_TIMINGS,
      heldItemDamageBoxInfo: DEFAULT_ITEM_DAMAGE_BOX_INFO
   },
   animalStaff: {
      attackPatterns: UNARMED_ATTACK_PATTERNS,
      attackTimings: DEFAULT_ATTACK_TIMINGS,
      heldItemDamageBoxInfo: DEFAULT_ITEM_DAMAGE_BOX_INFO
   },
   tamingAlmanac: {
      attackPatterns: UNARMED_ATTACK_PATTERNS,
      attackTimings: DEFAULT_ATTACK_TIMINGS,
      heldItemDamageBoxInfo: DEFAULT_ITEM_DAMAGE_BOX_INFO
   }
};

export const ITEM_TYPE_RECORD = {
   [ItemType.wood]: "stackable",
   [ItemType.workbench]: "placeable",
   [ItemType.woodenSword]: "sword",
   [ItemType.woodenAxe]: "axe",
   [ItemType.woodenPickaxe]: "pickaxe",
   [ItemType.woodenHammer]: "hammer",
   [ItemType.berry]: "healing",
   [ItemType.rawBeef]: "healing",
   [ItemType.cookedBeef]: "healing",
   [ItemType.stoneChunk]: "stackable",
   [ItemType.stoneSword]: "sword",
   [ItemType.stoneAxe]: "axe",
   [ItemType.stonePickaxe]: "pickaxe",
   [ItemType.stoneHammer]: "hammer",
   [ItemType.leather]: "stackable",
   [ItemType.leatherBackpack]: "backpack",
   [ItemType.cactusSpine]: "stackable",
   [ItemType.yetiHide]: "stackable",
   [ItemType.frostcicle]: "stackable",
   [ItemType.slimeball]: "stackable",
   [ItemType.eyeball]: "stackable",
   [ItemType.fleshSword]: "sword",
   [ItemType.tribeTotem]: "placeable",
   [ItemType.workerHut]: "placeable",
   [ItemType.barrel]: "placeable",
   [ItemType.frostSword]: "sword",
   [ItemType.frostPickaxe]: "pickaxe",
   [ItemType.frostAxe]: "axe",
   [ItemType.frostArmour]: "armour",
   [ItemType.campfire]: "placeable",
   [ItemType.furnace]: "placeable",
   [ItemType.woodenBow]: "bow",
   [ItemType.meatSuit]: "armour",
   [ItemType.deepfrostHeart]: "stackable",
   [ItemType.rawFish]: "healing",
   [ItemType.cookedFish]: "healing",
   [ItemType.fishlordSuit]: "armour",
   [ItemType.gatheringGloves]: "glove",
   [ItemType.leatherArmour]: "armour",
   [ItemType.woodenSpear]: "spear",
   [ItemType.stoneSpear]: "spear",
   [ItemType.paper]: "stackable",
   [ItemType.researchBench]: "placeable",
   [ItemType.woodenWall]: "placeable",
   [ItemType.stoneBattleaxe]: "battleaxe",
   [ItemType.livingRock]: "stackable",
   [ItemType.planterBox]: "placeable",
   [ItemType.reinforcedBow]: "bow",
   [ItemType.crossbow]: "crossbow",
   [ItemType.iceBow]: "bow",
   [ItemType.poop]: "stackable",
   [ItemType.woodenSpikes]: "placeable",
   [ItemType.punjiSticks]: "placeable",
   [ItemType.ballista]: "placeable",
   [ItemType.slingTurret]: "placeable",
   [ItemType.healingTotem]: "placeable",
   [ItemType.leaf]: "stackable",
   [ItemType.herbalMedicine]: "healing",
   [ItemType.leafSuit]: "armour",
   [ItemType.seed]: "stackable",
   [ItemType.gardeningGloves]: "glove",
   [ItemType.woodenFence]: "placeable",
   [ItemType.fertiliser]: "stackable",
   [ItemType.frostshaper]: "placeable",
   [ItemType.stonecarvingTable]: "placeable",
   [ItemType.woodenShield]: "shield",
   [ItemType.slingshot]: "slingshot",
   [ItemType.woodenBracings]: "placeable",
   [ItemType.fireTorch]: "placeable",
   [ItemType.slurb]: "stackable",
   [ItemType.slurbTorch]: "placeable",
   [ItemType.rawYetiFlesh]: "healing",
   [ItemType.cookedYetiFlesh]: "healing",
   [ItemType.mithrilOre]: "stackable",
   [ItemType.mithrilBar]: "stackable",
   [ItemType.mithrilSword]: "sword",
   [ItemType.mithrilPickaxe]: "pickaxe",
   [ItemType.mithrilAxe]: "axe",
   [ItemType.mithrilArmour]: "armour",
   [ItemType.scrappy]: "placeable",
   [ItemType.cogwalker]: "placeable",
   [ItemType.automatonAssembler]: "placeable",
   [ItemType.mithrilAnvil]: "placeable",
   [ItemType.animalStaff]: "animalStaff",
   [ItemType.woodenArrow]: "stackable",
   [ItemType.tamingAlmanac]: "tamingAlmanac",
   [ItemType.floorSign]: "placeable",
   [ItemType.pricklyPear]: "healing",
   [ItemType.rawCrabMeat]: "healing",
   [ItemType.cookedCrabMeat]: "healing",
   [ItemType.chitin]: "stackable",
   [ItemType.crabplateArmour]: "armour",
   [ItemType.dustfleaEgg]: "healing",
   [ItemType.snowberry]: "healing",
   [ItemType.rawSnobeMeat]: "healing",
   [ItemType.snobeStew]: "healing",
   [ItemType.snobeHide]: "stackable",
   [ItemType.inguSerpentTooth]: "stackable",
   [ItemType.iceWringer]: "sword",
   [ItemType.rawTukmokMeat]: "healing",
   [ItemType.cookedTukmokMeat]: "healing",
   [ItemType.tukmokFurHide]: "stackable",
   [ItemType.winterskinArmour]: "armour",
   [ItemType.ivoryTusk]: "sword",
   [ItemType.ivorySpear]: "spear",
   [ItemType.rock]: "stackable",
   [ItemType.stick]: "stackable",
   [ItemType.flintRock]: "stackable",
   [ItemType.rudimentaryStoneAxe]: "axe",
} satisfies Record<ItemType, keyof ItemInfoRecord>;

export type ItemInfo<T extends ItemType> = ItemInfoRecord[typeof ITEM_TYPE_RECORD[T]];

export const ITEM_INFO_RECORD = {
   [ItemType.wood]: {
      entityType: EntityType.itemEntity,
      stackSize: 99
   },
   [ItemType.workbench]: {
      entityType: EntityType.workbench,
      stackSize: 99
   },
   [ItemType.woodenSword]: {
      entityType: EntityType.itemEntity,
      stackSize: 1,
      toolType: "sword",
      damage: 1,
      knockback: 150,
      // @Incomplete
      // attackCooldown: 0.3,
   },
   [ItemType.woodenAxe]: {
      entityType: EntityType.itemEntity,
      stackSize: 1,
      toolType: "axe",
      damage: 3,
      knockback: 100,
      // @Incomplete
      // attackCooldown: 0.5,
   },
   [ItemType.woodenPickaxe]: {
      entityType: EntityType.itemEntity,
      stackSize: 1,
      toolType: "pickaxe",
      damage: 5,
      knockback: 100,
      // @Incomplete
      // attackCooldown: 0.5,
      wallDamage: 1
   },
   [ItemType.woodenHammer]: {
      entityType: EntityType.itemEntity,
      stackSize: 1,
      toolType: "hammer",
      damage: 2,
      knockback: 150,
      // @Incomplete
      // attackCooldown: 0.7,
      repairAmount: 3,
      workAmount: 1
   },
   [ItemType.berry]: {
      entityType: EntityType.itemEntity,
      stackSize: 99,
      healAmount: 1,
      consumeTime: 0.75,
      consumableItemCategory: ConsumableItemCategory.food
   },
   [ItemType.rawBeef]: {
      entityType: EntityType.itemEntity,
      stackSize: 99,
      healAmount: 1,
      consumeTime: 1.5,
      consumableItemCategory: ConsumableItemCategory.food
   },
   [ItemType.cookedBeef]: {
      entityType: EntityType.itemEntity,
      stackSize: 99,
      healAmount: 3,
      consumeTime: 1.5,
      consumableItemCategory: ConsumableItemCategory.food
   },
   [ItemType.stoneChunk]: {
      entityType: EntityType.itemEntity,
      stackSize: 99
   },
   [ItemType.stoneSword]: {
      entityType: EntityType.itemEntity,
      stackSize: 1,
      toolType: "sword",
      damage: 2,
      knockback: 150
   },
   [ItemType.stonePickaxe]: {
      entityType: EntityType.itemEntity,
      stackSize: 1,
      toolType: "pickaxe",
      damage: 8,
      knockback: 100,
      wallDamage: 2
   },
   [ItemType.stoneAxe]: {
      entityType: EntityType.itemEntity,
      stackSize: 1,
      toolType: "axe",
      damage: 5,
      knockback: 100
   },
   [ItemType.stoneHammer]: {
      entityType: EntityType.itemEntity,
      stackSize: 1,
      toolType: "hammer",
      damage: 3,
      knockback: 150,
      repairAmount: 5,
      workAmount: 2
   },
   [ItemType.leather]: {
      entityType: EntityType.itemEntity,
      stackSize: 99
   },
   [ItemType.leatherBackpack]: {
      entityType: EntityType.itemEntity,
      inventoryWidth: 2,
      inventoryHeight: 2
   },
   [ItemType.cactusSpine]: {
      entityType: EntityType.itemEntity,
      stackSize: 99
   },
   [ItemType.yetiHide]: {
      entityType: EntityType.itemEntity,
      stackSize: 99
   },
   [ItemType.frostcicle]: {
      entityType: EntityType.itemEntity,
      stackSize: 99
   },
   [ItemType.slimeball]: {
      entityType: EntityType.itemEntity,
      stackSize: 99
   },
   [ItemType.eyeball]: {
      entityType: EntityType.itemEntity,
      stackSize: 99
   },
   [ItemType.fleshSword]: {
      entityType: EntityType.fleshSword,
      stackSize: 1,
      toolType: "sword",
      damage: 1,
      knockback: 0
      // @Incomplete
      // attackCooldown: 0.3,
   },
   [ItemType.tribeTotem]: {
      entityType: EntityType.tribeTotem,
      stackSize: 99,
   },
   [ItemType.workerHut]: {
      entityType: EntityType.workerHut,
      stackSize: 99,
   },
   [ItemType.barrel]: {
      entityType: EntityType.barrel,
      stackSize: 99,
   },
   [ItemType.frostSword]: {
      entityType: EntityType.itemEntity,
      stackSize: 1,
      toolType: "sword",
      // @Incomplete: shouldn't be as good as the mithril sword!
      damage: 3,
      knockback: 150
   },
   [ItemType.frostPickaxe]: {
      entityType: EntityType.itemEntity,
      stackSize: 1,
      toolType: "pickaxe",
      damage: 10,
      knockback: 100,
      wallDamage: 3
   },
   [ItemType.frostAxe]: {
      entityType: EntityType.itemEntity,
      stackSize: 1,
      toolType: "axe",
      damage: 8,
      knockback: 100
   },
   [ItemType.frostArmour]: {
      entityType: EntityType.itemEntity,
      defence: 0.25
   },
   [ItemType.campfire]: {
      entityType: EntityType.campfire,
      stackSize: 99,
   },
   [ItemType.furnace]: {
      entityType: EntityType.furnace,
      stackSize: 99
   },
   [ItemType.woodenBow]: {
      entityType: EntityType.itemEntity,
      projectileDamage: 4,
      projectileKnockback: 150,
      shotChargeTimeTicks: Settings.TICK_RATE,
      projectileSpeed: 1100,
      airResistance: 400
   },
   [ItemType.reinforcedBow]: {
      entityType: EntityType.itemEntity,
      projectileDamage: 6,
      projectileKnockback: 200,
      shotChargeTimeTicks: 1 * Settings.TICK_RATE,
      projectileSpeed: 1500,
      airResistance: 300
   },
   [ItemType.iceBow]: {
      entityType: EntityType.itemEntity,
      projectileDamage: 0,
      projectileKnockback: 0,
      shotChargeTimeTicks: 1.25 * Settings.TICK_RATE,
      projectileSpeed: 1100,
      airResistance: 400
   },
   [ItemType.crossbow]: {
      entityType: EntityType.itemEntity,
      projectileDamage: 6,
      projectileKnockback: 200,
      shotChargeTimeTicks: 1 * Settings.TICK_RATE,
      projectileSpeed: 1500,
      airResistance: 300
   },
   [ItemType.meatSuit]: {
      entityType: EntityType.itemEntity,
      defence: 0
   },
   [ItemType.deepfrostHeart]: {
      entityType: EntityType.itemEntity,
      stackSize: 99
   },
   [ItemType.rawFish]: {
      entityType: EntityType.itemEntity,
      stackSize: 99,
      consumeTime: 2,
      healAmount: 1,
      consumableItemCategory: ConsumableItemCategory.food
   },
   [ItemType.cookedFish]: {
      entityType: EntityType.itemEntity,
      stackSize: 99,
      consumeTime: 1.5,
      healAmount: 4,
      consumableItemCategory: ConsumableItemCategory.food
   },
   [ItemType.fishlordSuit]: {
      entityType: EntityType.itemEntity,
      defence: 0.1
   },
   [ItemType.gatheringGloves]: {
      entityType: EntityType.itemEntity,
   },
   [ItemType.leatherArmour]: {
      entityType: EntityType.itemEntity,
      defence: 0.1
   },
   [ItemType.woodenSpear]: {
      entityType: EntityType.itemEntity,
      stackSize: 99,
      toolType: "spear",
      damage: 2,
      knockback: 300
      // @Incomplete
      // attackCooldown: 0.8,
   },
   [ItemType.stoneSpear]: {
      entityType: EntityType.itemEntity,
      stackSize: 99,
      toolType: "spear",
      damage: 4,
      knockback: 300
      // @Incomplete
      // attackCooldown: 0.8,
   },
   [ItemType.paper]: {
      entityType: EntityType.itemEntity,
      stackSize: 99
   },
   [ItemType.researchBench]: {
      entityType: EntityType.researchBench,
      stackSize: 99,
   },
   [ItemType.woodenWall]: {
      entityType: EntityType.wall,
      stackSize: 99,
   },
   [ItemType.stoneBattleaxe]: {
      entityType: EntityType.itemEntity,
      stackSize: 1,
      toolType: "battleaxe",
      damage: 3,
      knockback: 150
      // @Incomplete
      // attackCooldown: 0.5,
   },
   [ItemType.livingRock]: {
      entityType: EntityType.itemEntity,
      stackSize: 99
   },
   [ItemType.planterBox]: {
      entityType: EntityType.planterBox,
      stackSize: 99
   },
   [ItemType.poop]: {
      entityType: EntityType.itemEntity,
      stackSize: 99
   },
   [ItemType.woodenSpikes]: {
      // @Incomplete?
      entityType: EntityType.floorSpikes,
      stackSize: 99
   },
   [ItemType.punjiSticks]: {
      // @Incomplete?
      entityType: EntityType.floorPunjiSticks,
      stackSize: 99,
   },
   [ItemType.ballista]: {
      entityType: EntityType.ballista,
      stackSize: 99
   },
   [ItemType.slingTurret]: {
      entityType: EntityType.slingTurret,
      stackSize: 99
   },
   [ItemType.healingTotem]: {
      entityType: EntityType.healingTotem,
      stackSize: 99
   },
   [ItemType.leaf]: {
      entityType: EntityType.itemEntity,
      stackSize: 99
   },
   [ItemType.herbalMedicine]: {
      entityType: EntityType.itemEntity,
      stackSize: 99,
      consumeTime: 1.5,
      healAmount: 3,
      consumableItemCategory: ConsumableItemCategory.medicine
   },
   [ItemType.leafSuit]: {
      entityType: EntityType.itemEntity,
      defence: 0
   },
   [ItemType.seed]: {
      entityType: EntityType.itemEntity,
      stackSize: 99
   },
   [ItemType.gardeningGloves]: {
      entityType: EntityType.itemEntity
   },
   [ItemType.woodenFence]: {
      entityType: EntityType.fence,
      stackSize: 99
   },
   [ItemType.fertiliser]: {
      entityType: EntityType.itemEntity,
      stackSize: 99
   },
   [ItemType.frostshaper]: {
      entityType: EntityType.frostshaper,
      stackSize: 99,
   },
   [ItemType.stonecarvingTable]: {
      entityType: EntityType.stonecarvingTable,
      stackSize: 99,
   },
   [ItemType.woodenShield]: {
      entityType: EntityType.itemEntity
   },
   [ItemType.slingshot]: {
      entityType: EntityType.itemEntity
   },
   [ItemType.woodenBracings]: {
      entityType: EntityType.bracings,
      stackSize: 99
   },
   [ItemType.fireTorch]: {
      entityType: EntityType.fireTorch,
      stackSize: 99
   },
   [ItemType.slurb]: {
      entityType: EntityType.itemEntity,
      stackSize: 99
   },
   [ItemType.slurbTorch]: {
      entityType: EntityType.slurbTorch,
      stackSize: 99,
   },
   [ItemType.rawYetiFlesh]: {
      entityType: EntityType.itemEntity,
      stackSize: 99,
      consumeTime: 1.5,
      healAmount: 1,
      consumableItemCategory: ConsumableItemCategory.food
   },
   [ItemType.cookedYetiFlesh]: {
      entityType: EntityType.itemEntity,
      stackSize: 99,
      consumeTime: 1.5,
      healAmount: 5,
      consumableItemCategory: ConsumableItemCategory.food
   },
   [ItemType.mithrilOre]: {
      entityType: EntityType.itemEntity,
      stackSize: 99
   },
   [ItemType.mithrilBar]: {
      entityType: EntityType.itemEntity,
      stackSize: 99
   },
   [ItemType.mithrilSword]: {
      entityType: EntityType.itemEntity,
      stackSize: 1,
      toolType: "sword",
      damage: 3,
      knockback: 170
   },
   [ItemType.mithrilPickaxe]: {
      entityType: EntityType.itemEntity,
      stackSize: 1,
      toolType: "pickaxe",
      damage: 13,
      knockback: 100,
      // @Temporary
      wallDamage: 12
   },
   [ItemType.mithrilAxe]: {
      entityType: EntityType.itemEntity,
      stackSize: 1,
      toolType: "axe",
      damage: 8,
      knockback: 100
   },
   [ItemType.mithrilArmour]: {
      entityType: EntityType.itemEntity,
      defence: 0.4
   },
   [ItemType.scrappy]: {
      entityType: EntityType.scrappy,
      stackSize: 99,
   },
   [ItemType.cogwalker]: {
      entityType: EntityType.cogwalker,
      stackSize: 99,
   },
   [ItemType.automatonAssembler]: {
      entityType: EntityType.automatonAssembler,
      stackSize: 99,
   },
   [ItemType.mithrilAnvil]: {
      entityType: EntityType.mithrilAnvil,
      stackSize: 99,
   },
   [ItemType.animalStaff]: {
      entityType: EntityType.itemEntity,
      controlRange: 320
   },
   [ItemType.woodenArrow]: {
      entityType: EntityType.itemEntity,
      stackSize: 16
   },
   [ItemType.tamingAlmanac]: {
      entityType: EntityType.itemEntity,
   },
   [ItemType.floorSign]: {
      entityType: EntityType.floorSign,
      stackSize: 99
   },
   [ItemType.pricklyPear]: {
      entityType: EntityType.itemEntity,
      stackSize: 99,
      consumeTime: 5,
      healAmount: 1,
      consumableItemCategory: ConsumableItemCategory.food
   },
   [ItemType.rawCrabMeat]: {
      entityType: EntityType.itemEntity,
      stackSize: 99,
      consumeTime: 3,
      healAmount: 1,
      consumableItemCategory: ConsumableItemCategory.food
   },
   [ItemType.cookedCrabMeat]: {
      entityType: EntityType.itemEntity,
      stackSize: 99,
      consumeTime: 3,
      healAmount: 5,
      consumableItemCategory: ConsumableItemCategory.food
   },
   [ItemType.chitin]: {
      entityType: EntityType.itemEntity,
      stackSize: 99,
   },
   [ItemType.crabplateArmour]: {
      entityType: EntityType.itemEntity,
      defence: 0.3
   },
   [ItemType.dustfleaEgg]: {
      entityType: EntityType.itemEntity,
      stackSize: 99,
      healAmount: 2,
      consumeTime: 0.75,
      consumableItemCategory: ConsumableItemCategory.food
   },
   [ItemType.snowberry]: {
      entityType: EntityType.itemEntity,
      stackSize: 99,
      healAmount: 1,
      consumeTime: 0.75,
      consumableItemCategory: ConsumableItemCategory.food
   },
   [ItemType.rawSnobeMeat]: {
      entityType: EntityType.itemEntity,
      stackSize: 99,
      consumeTime: 3,
      healAmount: 1,
      consumableItemCategory: ConsumableItemCategory.food
   },
   [ItemType.snobeStew]: {
      entityType: EntityType.itemEntity,
      stackSize: 99,
      consumeTime: 3,
      healAmount: 3,
      consumableItemCategory: ConsumableItemCategory.food
   },
   [ItemType.snobeHide]: {
      entityType: EntityType.itemEntity,
      stackSize: 99
   },
   [ItemType.inguSerpentTooth]: {
      entityType: EntityType.itemEntity,
      stackSize: 99
   },
   [ItemType.iceWringer]: {
      entityType: EntityType.itemEntity,
      stackSize: 1,
      toolType: "sword",
      damage: 2,
      knockback: 170
   },
   [ItemType.rawTukmokMeat]: {
      entityType: EntityType.itemEntity,
      stackSize: 99,
      consumeTime: 3,
      healAmount: 1,
      consumableItemCategory: ConsumableItemCategory.food
   },
   [ItemType.cookedTukmokMeat]: {
      entityType: EntityType.itemEntity,
      stackSize: 99,
      consumeTime: 3,
      healAmount: 5,
      consumableItemCategory: ConsumableItemCategory.food
   },
   [ItemType.tukmokFurHide]: {
      entityType: EntityType.itemEntity,
      stackSize: 99
   },
   [ItemType.winterskinArmour]: {
      entityType: EntityType.itemEntity,
      defence: 0.3
   },
   [ItemType.ivoryTusk]: {
      entityType: EntityType.itemEntity,
      stackSize: 1,
      toolType: "sword",
      damage: 3,
      knockback: 170
   },
   [ItemType.ivorySpear]: {
      entityType: EntityType.itemEntity,
      stackSize: 99,
      toolType: "spear",
      damage: 5,
      knockback: 300
   },
   [ItemType.rock]: {
      entityType: EntityType.rock,
      stackSize: 99
   },
   [ItemType.stick]: {
      entityType: EntityType.stick,
      stackSize: 99
   },
   [ItemType.flintRock]: {
      entityType: EntityType.flintRock,
      stackSize: 99
   },
   [ItemType.rudimentaryStoneAxe]: {
      entityType: EntityType.rudimentaryStoneAxe,
      stackSize: 1,
      toolType: "axe",
      damage: 2,
      knockback: 100
   }
} satisfies { [T in ItemType]: ItemInfo<T> };

export function getEntityItemType(entityType: EntityType): ItemType | null {
   // @SPEED
   for (let itemType: ItemType = 0; itemType < NUM_ITEM_TYPES; itemType++) {
      const itemInfo = ITEM_INFO_RECORD[itemType];
      if (itemInfo.entityType === entityType) {
         return itemType;
      }
   }
   return null;
}

// Some typescript wizardry

type ExcludeNonPlaceableItemTypes<T extends ItemType> = typeof ITEM_TYPE_RECORD[T] extends "placeable" ? T : never;
export type PlaceableItemType = keyof {
   [T in ItemType as ExcludeNonPlaceableItemTypes<T>]: T;
}

type ExcludeNonStructureItemTypes<T extends PlaceableItemType> = (typeof ITEM_INFO_RECORD[T])["entityType"] extends StructureType ? T : never;
export type StructureItemType = keyof {
   [T in PlaceableItemType as ExcludeNonStructureItemTypes<T>]: T;
}

type ExcludeNonArmourItemTypes<T extends ItemType> = typeof ITEM_TYPE_RECORD[T] extends "armour" ? T : never;
export type ArmourItemType = keyof {
   [T in ItemType as ExcludeNonArmourItemTypes<T>]: T;
}
export const ARMOUR_ITEM_TYPES = ALL_ITEM_TYPES.filter(itemType => itemTypeIsArmour(itemType)) as readonly ArmourItemType[];

type ExcludeNonGloveItemTypes<T extends ItemType> = typeof ITEM_TYPE_RECORD[T] extends "glove" ? T : never;
export type GloveItemType = keyof {
   [T in ItemType as ExcludeNonGloveItemTypes<T>]: T;
}

type ExcludeNonHammerItemTypes<T extends ItemType> = typeof ITEM_TYPE_RECORD[T] extends "hammer" ? T : never;
export type HammerItemType = keyof {
   [T in ItemType as ExcludeNonHammerItemTypes<T>]: T;
}

/** Stores the items inside an inventory, indexed by their slot number. */
export type ItemSlots = Partial<{ [itemSlot: number]: Item }>;

export enum InventoryName {
   hotbar,
   offhand,
   craftingOutputSlot,
   heldItemSlot,
   armourSlot,
   backpackSlot,
   gloveSlot,
   backpack,
   fuelInventory,
   ingredientInventory,
   outputInventory,
   inventory,
   handSlot,
   ammoBoxInventory,
   devInventory
}

export const InventoryNameString: Record<InventoryName, string> = {
   [InventoryName.hotbar]: "Hotbar",
   [InventoryName.offhand]: "Offhand",
   [InventoryName.craftingOutputSlot]: "Crafting Output Slot",
   [InventoryName.heldItemSlot]: "Held Item Slot",
   [InventoryName.armourSlot]: "Armour Slot",
   [InventoryName.backpackSlot]: "Backpack Slot",
   [InventoryName.gloveSlot]: "Glove Slot",
   [InventoryName.backpack]: "Backpack",
   [InventoryName.fuelInventory]: "Fuel Inventory",
   [InventoryName.ingredientInventory]: "Ingredient Inventory",
   [InventoryName.outputInventory]: "Output Inventory",
   [InventoryName.inventory]: "Inventory",
   [InventoryName.handSlot]: "Hand Slot",
   [InventoryName.ammoBoxInventory]: "Ammo Box Inventory",
   [InventoryName.devInventory]: "Dev Inventory"
};

// @Cleanup: move to separate file?
export const INVENTORY_NAME_RECORD: Record<InventoryName, string> = {
   [InventoryName.ammoBoxInventory]: "Ammo Box Inventory",
   [InventoryName.armourSlot]: "Armour Slot",
   [InventoryName.backpack]: "Backpack",
   [InventoryName.backpackSlot]: "Backpack Slot",
   [InventoryName.craftingOutputSlot]: "Crafting Output Slot",
   [InventoryName.devInventory]: "Dev Inventory",
   [InventoryName.fuelInventory]: "Fuel Inventory",
   [InventoryName.gloveSlot]: "Glove Slot",
   [InventoryName.handSlot]: "Hand Slot",
   [InventoryName.heldItemSlot]: "Held Item Slot",
   [InventoryName.hotbar]: "Hotbar",
   [InventoryName.ingredientInventory]: "Ingredient Inventory",
   [InventoryName.inventory]: "Inventory",
   [InventoryName.offhand]: "Offhand",
   [InventoryName.outputInventory]: "Output Inventory"
};

export const NUM_INVENTORY_NAMES = Object.keys(InventoryNameString).length;

/** Inventory data sent between client and server */
export interface InventoryData {
   width: number;
   height: number;
   readonly itemSlots: ItemSlots;
   readonly name: InventoryName;
}

// @Hack: all of these
/** Time to move limb to quiver */
export const QUIVER_ACCESS_TIME_TICKS = Math.floor(0.4 * Settings.TICK_RATE);
/** Time to pull arrow from quiver to bow */
export const QUIVER_PULL_TIME_TICKS = Math.floor(0.6 * Settings.TICK_RATE);
export const ARROW_RELEASE_WAIT_TIME_TICKS = Math.floor(0.3 * Settings.TICK_RATE);
export const RETURN_FROM_BOW_USE_TIME_TICKS = Math.floor(0.3 * Settings.TICK_RATE);

export class Item {
   /** Unique identifier for the item */
   public readonly id: number;
   
   public type: ItemType;
   public count: number;

   public readonly entities: Entity[];

   public nickname = "";
   public namer = "";

   constructor(itemType: ItemType, count: number, id: number, entities: Entity[]) {
      assert(entities.length === count);
      this.type = itemType;
      this.count = count;
      this.id = id;
      this.entities = entities;
   }
}

export class Inventory {
   public width: number;
   public height: number;
   public readonly name: InventoryName;

   public readonly itemSlots: ItemSlots = {};
   public readonly items: Item[] = [];

   constructor(width: number, height: number, name: InventoryName) {
      this.width = width;
      this.height = height;
      this.name = name;
   }

   /** @returns Whether the item was added (if there was space) or not. */
   public addItem(item: Item, itemSlot: number): boolean {
      if (typeof this.itemSlots[itemSlot] !== "undefined") {
         return false;
      }
   
      this.itemSlots[itemSlot] = item;
      this.items.push(item);
      return true;
   }

   public getItem(itemSlot: number): Item | null {
      const item = this.itemSlots[itemSlot];
      if (typeof item === "undefined") {
         return null;
      }
      return item;
   }

   public removeItem(itemSlot: number): void {
      const item = this.itemSlots[itemSlot];
      if (typeof item === "undefined") {
         return;
      }
      
      delete this.itemSlots[itemSlot];

      const idx = this.items.indexOf(item);
      if (idx !== -1) {
         this.items.splice(idx, 1);
      }
   }
   
   public hasItem(itemSlot: number): boolean {
      return typeof this.itemSlots[itemSlot] !== "undefined";
   }

   /** Returns 0 if the item is not in the inventory */
   public getItemSlot(item: Item): number {
      for (let itemSlot = 1; itemSlot <= this.width * this.height; itemSlot++) {
         const currentItem = this.itemSlots[itemSlot];
         if (currentItem === item) {
            return itemSlot;
         }
      }
      
      return 0;
   }

   public getSlots(): number[] {
      const slots: number[] = [];
      for (let itemSlot = 1; itemSlot <= this.width * this.height; itemSlot++) {
         slots.push(itemSlot);
      }
      return slots;
   }
}

/** Copies and item deeply - even the entities array is deeply copied. */
export function copyItem(item: Item): Item {
   const itemCopy = new Item(item.type, item.count, item.id, item.entities.slice());
   itemCopy.nickname = item.nickname;
   itemCopy.namer = item.namer;
   return itemCopy;
}

export function copyInventoryDeep(inventory: Inventory): Inventory {
   const newInventory = new Inventory(inventory.width, inventory.height, inventory.name);

   for (let itemSlot = 1; itemSlot <= inventory.width * inventory.height; itemSlot++) {
      const item = inventory.itemSlots[itemSlot];
      if (typeof item !== "undefined") {
         const itemCopy = copyItem(item);
         newInventory.addItem(itemCopy, itemSlot);
      }
   }

   return newInventory;
}
export function copyInventoryShallow(inventory: Inventory): Inventory {
   const newInventory = new Inventory(inventory.width, inventory.height, inventory.name);

   for (let itemSlot = 1; itemSlot <= inventory.width * inventory.height; itemSlot++) {
      const item = inventory.itemSlots[itemSlot];
      if (typeof item !== "undefined") {
         newInventory.addItem(item, itemSlot);
      }
   }

   return newInventory;
}

/**
 * Checks whether a given item type is able to be stacked.
 * @param itemType The type of item to check.
 * @returns Whether the item type is able to be stacked.
 */
export function itemIsStackable(itemType: ItemType): boolean {
   return ITEM_INFO_RECORD[itemType].hasOwnProperty("stackSize");
}

export function getItemStackSize(itemType: ItemType): number {
   const stackSize = (ITEM_INFO_RECORD[itemType] as StackableItemInfo).stackSize;
   return stackSize || 1;
}

// @Cleanup: combine the two parameters to make calling it easier

export function itemInfoIsTool(itemType: ItemType, itemInfo: unknown): itemInfo is ToolItemInfo {
   const itemTypeInfo = ITEM_TYPE_RECORD[itemType];
   return itemTypeInfo === "axe" || itemTypeInfo === "sword" || itemTypeInfo === "pickaxe" || itemTypeInfo === "spear" || itemTypeInfo === "hammer" || itemTypeInfo === "battleaxe";
}

export function itemInfoIsUtility(itemType: ItemType, itemInfo: unknown): itemInfo is AxeItemInfo | SwordItemInfo | BowItemInfo | PickaxeItemInfo | SpearItemInfo | HammerItemInfo | BattleaxeItemInfo | CrossbowItemInfo {
   const itemTypeInfo = ITEM_TYPE_RECORD[itemType];
   return itemTypeInfo === "axe" || itemTypeInfo === "sword" || itemTypeInfo === "bow" || itemTypeInfo === "pickaxe" || itemTypeInfo === "spear" || itemTypeInfo === "hammer" || itemTypeInfo === "battleaxe" || itemTypeInfo === "crossbow";
}

export function itemInfoIsBow(itemType: ItemType, itemInfo: unknown): itemInfo is BowItemInfo {
   const itemTypeInfo = ITEM_TYPE_RECORD[itemType];
   return itemTypeInfo === "bow" || itemTypeInfo === "crossbow";
}

export function itemInfoIsPlaceable(itemType: ItemType, itemInfo: unknown): itemInfo is PlaceableItemInfo {
   const itemTypeInfo = ITEM_TYPE_RECORD[itemType];
   return itemTypeInfo === "placeable";
}

export function itemInfoIsConsumable(itemType: ItemType, itemInfo: unknown): itemInfo is ConsumableItemInfo {
   const itemTypeInfo = ITEM_TYPE_RECORD[itemType];
   return itemTypeInfo === "healing";
}

export function itemTypeIsArmour(itemType: ItemType): itemType is ArmourItemType {
   return ITEM_TYPE_RECORD[itemType] === "armour";
}

export function itemTypeIsBackpack(itemType: ItemType): boolean {
   return ITEM_TYPE_RECORD[itemType] === "backpack";
}

export function itemTypeIsGlove(itemType: ItemType): itemType is GloveItemType {
   return ITEM_TYPE_RECORD[itemType] === "glove";
}

export function itemTypeIsHammer(itemType: ItemType): itemType is HammerItemType {
   return ITEM_TYPE_RECORD[itemType] === "hammer";
}

export function getItemAttackInfo(itemType: ItemType | null): AttackInfo {
   if (itemType === null) {
      return UNARMED_ATTACK_INFO;
   }

   // @HACK cuz the ivory spear has a different hitbox than the other spears
   if (itemType === ItemType.ivorySpear) {
      return {
         attackPatterns: SPEAR_ATTACK_PATTERNS,
         attackTimings: SPEAR_ATTACK_TIMINGS,
         heldItemDamageBoxInfo: IVORY_SPEAR_DAMAGE_BOX_INFO
      };
   }

   const itemCategory = ITEM_TYPE_RECORD[itemType];
   return ITEM_CATEGORY_ATTACK_INFO_RECORD[itemCategory];
}

export function getItemType(item: Item | null): ItemType | null {
   return item !== null ? item.type : null;
}