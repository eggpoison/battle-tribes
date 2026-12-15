import { ItemType } from "../../../shared/src/items/items";
import { assert } from "../../../shared/src/utils";
import { TextureIndex } from "../texture-index";

export interface ClientItemInfo {
   readonly itemTextureSrc: string;
   readonly entityTextureIndex: TextureIndex;
   readonly name: string;
   /** A description of what the item is for. */
   readonly description: string;
   /** Random shit shown in small text at the bottom of the item tooltip */
   readonly flavourText?: string;
}

const itemImages = import.meta.glob("/src/images/items/*", { eager: true, query: "?url", import: "default" });

const CLIENT_ITEM_INFO_RECORD: Record<ItemType, ClientItemInfo> = {
   [ItemType.wood]: {
      itemTextureSrc: "items/wood.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_wood,
      name: "Wood",
      description: "A common material used in crafting many things."
   },
   [ItemType.woodenSword]: {
      itemTextureSrc: "items/wooden-sword.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_woodenSword,
      name: "Wooden Sword",
      description: "Basic sword.",
      flavourText: "The splinters hurt you as much as the blade hurts the enemy."
   },
   [ItemType.woodenAxe]: {
      itemTextureSrc: "items/wooden-axe.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_woodenAxe,
      name: "Wooden Axe",
      description: "Basic axe."
   },
   [ItemType.woodenPickaxe]: {
      itemTextureSrc: "items/wooden-pickaxe.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_woodenPickaxe,
      name: "Wooden Pickaxe",
      description: ""
   },
   [ItemType.berry]: {
      itemTextureSrc: "items/berry.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_berry,
      name: "Berry",
      description: "Provides little sustenance, but can be used in a pinch."
   },
   [ItemType.rawBeef]: {
      itemTextureSrc: "items/raw-beef.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_rawBeef,
      name: "Raw Beef",
      description: "The raw mutilated flesh of a deceased cow - would not recommend eating."
   },
   [ItemType.cookedBeef]: {
      itemTextureSrc: "items/cooked-beef.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_cookedBeef,
      name: "Cooked Beef",
      description: "A hearty meal. Could use some seasoning."
   },
   [ItemType.workbench]: {
      itemTextureSrc: "items/workbench.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_workbench,
      name: "Workbench",
      description: "The first crafting station available, able to craft many more complex recipes."
   },
   [ItemType.stoneChunk]: {
      itemTextureSrc: "items/stone-chunk.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_rock,
      name: "Rock",
      description: "This Grug rock. No hurt or face wrath of Grug."
   },
   [ItemType.stoneSword]: {
      itemTextureSrc: "items/stone-sword.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_stoneSword,
      name: "Stone Sword",
      description: ""
   },
   [ItemType.stoneAxe]: {
      itemTextureSrc: "items/stone-axe.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_stoneAxe,
      name: "Stone Axe",
      description: ""
   },
   [ItemType.stonePickaxe]: {
      itemTextureSrc: "items/stone-pickaxe.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_stonePickaxe,
      name: "Stone Pickaxe",
      description: ""
   },
   [ItemType.stoneHammer]: {
      itemTextureSrc: "items/stone-hammer.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_stoneHammer,
      name: "Stone Hammer",
      description: ""
   },
   [ItemType.leather]: {
      itemTextureSrc: "items/leather.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_leather,
      name: "Leather",
      description: ""
   },
   [ItemType.leatherBackpack]: {
      itemTextureSrc: "items/leather-backpack.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_leatherBackpack,
      name: "Leather Backpack",
      description: "Allows you to hold more item."
   },
   [ItemType.cactusSpine]: {
      itemTextureSrc: "items/cactus-spine.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_cactusSpine,
      name: "Cactus Spine",
      description: "It's tough and spiky and gets everywhere."
   },
   [ItemType.yetiHide]: {
      itemTextureSrc: "items/yeti-hide.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_yetiHide,
      name: "Yeti Hide",
      description: "An extremely tough half-frost half-flesh hide."
   },
   [ItemType.frostcicle]: {
      itemTextureSrc: "items/frostcicle.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_frostcicle,
      name: "Frostcicle",
      description: "A perfectly preserved ice shard."
   },
   [ItemType.slimeball]: {
      itemTextureSrc: "items/slimeball.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_slimeball,
      name: "Slimeball",
      description: ""
   },
   [ItemType.eyeball]: {
      itemTextureSrc: "items/eyeball.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_eyeball,
      name: "Eyeball",
      description: ""
   },
   [ItemType.fleshSword]: {
      itemTextureSrc: "items/flesh-sword.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_fleshSword,
      name: "Flesh Sword",
      description: ""
   },
   [ItemType.tribeTotem]: {
      itemTextureSrc: "items/tribe-totem.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_tribeTotem,
      name: "Totem",
      description: "Centerpiece of the tribe."
   },
   [ItemType.workerHut]: {
      itemTextureSrc: "items/worker-hut.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_workerHut,
      name: "Worker Hut",
      description: ""
   },
   [ItemType.barrel]: {
      itemTextureSrc: "items/barrel.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_barrel,
      name: "Barrel",
      description: ""
   },
   [ItemType.frostSword]: {
      itemTextureSrc: "items/frost-sword.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_frostSword,
      name: "Frost Sword",
      description: ""
   },
   [ItemType.frostPickaxe]: {
      itemTextureSrc: "items/frost-pickaxe.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_frostPickaxe,
      name: "Frost Pickaxe",
      description: ""
   },
   [ItemType.frostAxe]: {
      itemTextureSrc: "items/frost-axe.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_frostAxe,
      name: "Frost Axe",
      description: ""
   },
   [ItemType.frostArmour]: {
      itemTextureSrc: "items/frost-armour.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_frostArmour,
      name: "Frost Armour",
      description: ""
   },
   [ItemType.campfire]: {
      itemTextureSrc: "items/campfire.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_campfire,
      name: "Campfire",
      description: ""
   },
   [ItemType.furnace]: {
      itemTextureSrc: "items/furnace.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_furnace,
      name: "Furnace",
      description: ""
   },
   [ItemType.woodenBow]: {
      itemTextureSrc: "items/wooden-bow.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_woodenBow,
      name: "Wooden Bow",
      description: ""
   },
   [ItemType.reinforcedBow]: {
      itemTextureSrc: "items/reinforced-bow.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_reinforcedBow,
      name: "Reinforced Bow",
      description: ""
   },
   [ItemType.iceBow]: {
      itemTextureSrc: "items/ice-bow.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_iceBow,
      name: "Ice Bow",
      description: ""
   },
   [ItemType.crossbow]: {
      itemTextureSrc: "items/crossbow.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_crossbow,
      name: "Crossbow",
      description: ""
   },
   [ItemType.meatSuit]: {
      itemTextureSrc: "items/meat-suit.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_meatSuit,
      name: "Meat Suit",
      description: "You think you are Cow, but you are not. You are a mere imitation, a foolish attempt to recreate That which is divine."
   },
   [ItemType.deepfrostHeart]: {
      itemTextureSrc: "items/deepfrost-heart.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_deepfrostHeart,
      name: "Deepfrost Heart",
      description: ""
   },
   [ItemType.rawFish]: {
      itemTextureSrc: "items/raw-fish.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_rawFish,
      name: "Raw Fish",
      description: ""
   },
   [ItemType.cookedFish]: {
      itemTextureSrc: "items/cooked-fish.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_cookedFish,
      name: "Cooked Fish",
      description: ""
   },
   [ItemType.fishlordSuit]: {
      itemTextureSrc: "items/fishlord-suit.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_fishlordSuit,
      name: "Fish Suit",
      description: ""
   },
   [ItemType.gatheringGloves]: {
      itemTextureSrc: "items/gathering-gloves.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_gatheringGloves,
      name: "Gathering Gloves",
      description: ""
   },
   [ItemType.leatherArmour]: {
      itemTextureSrc: "items/leather-armour.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_leatherArmour,
      name: "Leather Armour",
      description: ""
   },
   [ItemType.woodenSpear]: {
      itemTextureSrc: "items/wooden-spear.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_woodenSpear,
      name: "Wooden Spear",
      description: "Pointy end works best."
   },
   [ItemType.stoneSpear]: {
      itemTextureSrc: "items/stone-spear.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_stoneSpear,
      name: "Stone Spear",
      description: "Pointy end works best."
   },
   [ItemType.paper]: {
      itemTextureSrc: "items/paper.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_paper,
      name: "Paper",
      description: ""
   },
   [ItemType.researchBench]: {
      itemTextureSrc: "items/research-bench.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_researchBench,
      name: "Research Bench",
      description: ""
   },
   [ItemType.woodenWall]: {
      itemTextureSrc: "items/wooden-wall.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_woodenWall,
      name: "Wooden Wall",
      description: ""
   },
   [ItemType.woodenHammer]: {
      itemTextureSrc: "items/wooden-hammer.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_woodenHammer,
      name: "Wooden Hammer",
      description: ""
   },
   [ItemType.stoneBattleaxe]: {
      itemTextureSrc: "items/stone-battleaxe.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_stoneBattleaxe,
      name: "Stone Battleaxe",
      description: ""
   },
   [ItemType.livingRock]: {
      itemTextureSrc: "items/living-rock.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_livingRock,
      name: "Living Rock",
      description: ""
   },
   [ItemType.planterBox]: {
      itemTextureSrc: "items/planter-box.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_planterBox,
      name: "Planter Box",
      description: ""
   },
   [ItemType.poop]: {
      itemTextureSrc: "items/poop.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_poop,
      name: "Poop",
      description: ""
   },
   [ItemType.woodenSpikes]: {
      itemTextureSrc: "items/wooden-spikes.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_woodenSpikes,
      name: "Wooden Spikes",
      description: ""
   },
   [ItemType.punjiSticks]: {
      itemTextureSrc: "items/punji-sticks.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_punjiSticks,
      name: "Punji Sticks",
      description: "Slightly weaker than wooden spikes, but inflicts additional poison damage."
   },
   [ItemType.ballista]: {
      itemTextureSrc: "items/ballista.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_ballista,
      name: "Ballista",
      description: "An automatic crossbow turret. Requires ammo to function."
   },
   [ItemType.slingTurret]: {
      itemTextureSrc: "items/sling-turret.png",
      // @Incomplete
      entityTextureIndex: TextureIndex.entities_itemEntity_ballista,
      name: "Sling Turret",
      description: ""
   },
   [ItemType.healingTotem]: {
      itemTextureSrc: "items/healing-totem.png",
      // @Incomplete
      entityTextureIndex: TextureIndex.entities_itemEntity_ballista,
      name: "Healing Totem",
      description: "Concentrates healing beams to heal nearby tribesmen."
   },
   [ItemType.leaf]: {
      itemTextureSrc: "items/leaf.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_leaf,
      name: "Leaf",
      description: ""
   },
   [ItemType.herbalMedicine]: {
      itemTextureSrc: "items/herbal-medicine.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_herbalMedicine,
      name: "Herbal Medicine",
      description: ""
   },
   [ItemType.leafSuit]: {
      itemTextureSrc: "items/leaf-suit.png",
      // @Incomplete
      entityTextureIndex: TextureIndex.entities_itemEntity_leatherArmour,
      name: "Leaf Suit",
      description: ""
   },
   [ItemType.seed]: {
      itemTextureSrc: "items/seed.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_seed,
      name: "Seed",
      description: ""
   },
   [ItemType.gardeningGloves]: {
      itemTextureSrc: "items/gardening-gloves.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_gardeningGloves,
      name: "Gardening Gloves",
      description: ""
   },
   [ItemType.woodenFence]: {
      itemTextureSrc: "items/fence.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_fence,
      name: "Wooden Fence",
      description: "Good for keeping cows in, not so good for defending your valuables."
   },
   [ItemType.fertiliser]: {
      itemTextureSrc: "items/fertiliser.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_fertiliser,
      name: "Fertiliser",
      description: "Speeds up plant growth when used on planter boxes."
   },
   [ItemType.frostshaper]: {
      itemTextureSrc: "items/frostshaper.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_frostshaper,
      name: "Frostshaper",
      description: "Carves ice into complex shapes."
   },
   [ItemType.stonecarvingTable]: {
      itemTextureSrc: "items/stonecarving-table.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_stonecarvingTable,
      name: "Stonecarving Table",
      description: "Carves stone into complex shapes."
   },
   [ItemType.woodenShield]: {
      itemTextureSrc: "items/wooden-shield.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_woodenShield,
      name: "Wooden Shield",
      description: "Blocks projectiles and melee attacks, poorly."
   },
   [ItemType.slingshot]: {
      itemTextureSrc: "items/slingshot.png",
      // @Incomplete
      entityTextureIndex: TextureIndex.entities_itemEntity_woodenShield,
      name: "Slingshot",
      description: "Slings rocks at people you don't like."
   },
   [ItemType.woodenBracings]: {
      itemTextureSrc: "items/wooden-bracings.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_woodenBracings,
      name: "Wooden Bracings",
      description: "Supports the surrounding stone's mental health, preventing them from collapsing."
   },
   [ItemType.fireTorch]: {
      itemTextureSrc: "items/fire-torch.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_fireTorch,
      name: "Fire Torch",
      description: "Provides a temporary light source."
   },
   [ItemType.slurb]: {
      itemTextureSrc: "items/slurb.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_slurb,
      name: "Slurb",
      description: "Gooey. Glows a bit."
   },
   [ItemType.slurbTorch]: {
      itemTextureSrc: "items/slurb-torch.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_slurbTorch,
      name: "Slurb Torch",
      description: "Less powerful than a regular torch, but doesn't burn out."
   },
   [ItemType.rawYetiFlesh]: {
      itemTextureSrc: "items/raw-yeti-flesh.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_rawYetiFlesh,
      name: "Raw Yeti Flesh",
      description: "Disgusting."
   },
   [ItemType.cookedYetiFlesh]: {
      itemTextureSrc: "items/cooked-yeti-flesh.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_cookedYetiFlesh,
      name: "Cooked Yeti Flesh",
      description: "Disgusting, but nutritious."
   },
   [ItemType.mithrilOre]: {
      itemTextureSrc: "items/mithril-ore.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_mithrilOre,
      name: "Mithril Ore",
      description: "Unrefined mithril."
   },
   [ItemType.mithrilBar]: {
      itemTextureSrc: "items/mithril-bar.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_mithrilBar,
      name: "Mithril Bar",
      description: "Refined mithril."
   },
   [ItemType.mithrilSword]: {
      itemTextureSrc: "items/mithril-sword.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_mithrilSword,
      name: "Mithril Sword",
      description: ""
   },
   [ItemType.mithrilPickaxe]: {
      itemTextureSrc: "items/mithril-pickaxe.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_mithrilPickaxe,
      name: "Mithril Pickaxe",
      description: ""
   },
   [ItemType.mithrilAxe]: {
      itemTextureSrc: "items/mithril-axe.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_mithrilAxe,
      name: "Mithril Axe",
      description: ""
   },
   [ItemType.mithrilArmour]: {
      itemTextureSrc: "items/mithril-armour.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_mithrilArmour,
      name: "Mithril Armour",
      description: ""
   },
   [ItemType.scrappy]: {
      itemTextureSrc: "items/scrappy.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_scrappy,
      name: "Scrappy",
      description: ""
   },
   [ItemType.cogwalker]: {
      itemTextureSrc: "items/cogwalker.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_cogwalker,
      name: "Cogwalker",
      description: ""
   },
   [ItemType.automatonAssembler]: {
      itemTextureSrc: "items/automaton-assembler.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_automatonAssembler,
      name: "Automaton Assembler",
      description: ""
   },
   [ItemType.mithrilAnvil]: {
      itemTextureSrc: "items/mithril-anvil.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_mithrilAnvil,
      name: "Mithril Anvil",
      description: ""
   },
   [ItemType.animalStaff]: {
      itemTextureSrc: "items/animal-staff.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_animalStaff,
      name: "Animal Staff",
      description: "Allows you to control animals."
   },
   [ItemType.woodenArrow]: {
      itemTextureSrc: "items/wooden-arrow.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_woodenArrow,
      name: "Wooden Arrow",
      description: "A primitive projectile able to be used in bows and crossbows."
   },
   [ItemType.tamingAlmanac]: {
      itemTextureSrc: "items/taming-almanac.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_tamingAlmanac,
      name: "Taming Almanac",
      description: "Allows you to see a creature's taming progress."
   },
   [ItemType.floorSign]: {
      itemTextureSrc: "items/floor-sign.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_floorSign,
      name: "Floor Sign",
      description: "Lets you write a message on the ground."
   },
   [ItemType.pricklyPear]: {
      itemTextureSrc: "items/prickly-pear.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_pricklyPear,
      name: "Prickly Pear",
      description: "Takes a very long time to eat."
   },
   [ItemType.rawCrabMeat]: {
      itemTextureSrc: "items/raw-crab-meat.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_rawCrabMeat,
      name: "Raw Crab Meat",
      description: ""
   },
   [ItemType.cookedCrabMeat]: {
      itemTextureSrc: "items/cooked-crab-meat.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_cookedCrabMeat,
      name: "Cooked Crab Meat",
      description: ""
   },
   [ItemType.chitin]: {
      itemTextureSrc: "items/chitin.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_chitin,
      name: "Chitin",
      description: ""
   },
   [ItemType.crabplateArmour]: {
      itemTextureSrc: "items/crabplate-armour.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_crabplateArmour,
      name: "Crabplate Armour",
      description: ""
   },
   [ItemType.dustfleaEgg]: {
      itemTextureSrc: "items/dustflea-egg.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_dustfleaEgg,
      name: "Dustflea Egg",
      description: ""
   },
   [ItemType.snowberry]: {
      itemTextureSrc: "items/snowberry.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_snowberry,
      name: "Snowberry",
      description: ""
   },
   [ItemType.rawSnobeMeat]: {
      itemTextureSrc: "items/raw-snobe-meat.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_rawSnobeMeat,
      name: "Raw Snobe Meat",
      description: ""
   },
   [ItemType.snobeStew]: {
      itemTextureSrc: "items/snobe-stew.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_snobeStew,
      name: "Snobe Stew",
      description: ""
   },
   [ItemType.snobeHide]: {
      itemTextureSrc: "items/snobe-hide.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_snobeHide,
      name: "Snobe Hide",
      description: ""
   },
   [ItemType.inguSerpentTooth]: {
      itemTextureSrc: "items/ingu-serpent-tooth.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_inguSerpentTooth,
      name: "Ingu Serpent Tooth",
      description: ""
   },
   [ItemType.iceWringer]: {
      itemTextureSrc: "items/ice-wringer.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_iceWringer,
      name: "Ice Wringer",
      description: ""
   },
   [ItemType.rawTukmokMeat]: {
      itemTextureSrc: "items/raw-tukmok-meat.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_rawTukmokMeat,
      name: "Raw Tukmok Meat",
      description: ""
   },
   [ItemType.cookedTukmokMeat]: {
      itemTextureSrc: "items/cooked-tukmok-meat.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_cookedTukmokMeat,
      name: "Cooked Tukmok Meat",
      description: ""
   },
   [ItemType.tukmokFurHide]: {
      itemTextureSrc: "items/tukmok-fur-hide.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_tukmokFurHide,
      name: "Tukmok Fur Hide",
      description: ""
   },
   [ItemType.winterskinArmour]: {
      itemTextureSrc: "items/winterskin-armour.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_winterskinArmour,
      name: "Winterskin Armour",
      description: ""
   },
   [ItemType.ivoryTusk]: {
      itemTextureSrc: "items/ivory-tusk.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_ivoryTusk,
      name: "Ivory Tusk",
      description: ""
   },
   [ItemType.ivorySpear]: {
      itemTextureSrc: "items/ivory-spear.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_ivorySpear,
      name: "Ivory Spear",
      description: ""
   },
   [ItemType.rock]: {
      itemTextureSrc: "items/rock.png",
      entityTextureIndex: TextureIndex.entities_rock_rock1,
      name: "Rock",
      description: "",
      flavourText: "A good way to end an argument."
   },
   [ItemType.stick]: {
      itemTextureSrc: "items/stick.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_mrpebbles,
      name: "Stick",
      description: "",
      flavourText: ""
   },
   [ItemType.flintRock]: {
      itemTextureSrc: "items/flint-rock.png",
      entityTextureIndex: TextureIndex.entities_itemEntity_flintRock,
      name: "Flint",
      description: "",
      flavourText: ""
   }
};

export function getItemTypeImage(itemType: ItemType): string {
   const textureSrc = "/src/images/" + CLIENT_ITEM_INFO_RECORD[itemType].itemTextureSrc;
   const img = itemImages[textureSrc] as string | undefined;
   assert(img !== undefined);
   return img;
}

export default CLIENT_ITEM_INFO_RECORD;