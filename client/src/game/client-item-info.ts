import { ItemType } from "../../../shared/src/items/items";
import { assert } from "../../../shared/src/utils";
import { TextureIndex } from "../texture-index";

export interface ClientItemInfo {
   readonly itemTextureSrc: string;
   readonly entityTextureIndex: TextureIndex;
   /** Texture source when used as a tool in a tribe members' hand. Empty string if not used as a tool */
   readonly toolTextureIndex: TextureIndex;
   readonly name: string;
   readonly namePlural: string;
   /** A description of what the item is for. */
   readonly description: string;
   /** Random shit shown in small text at the bottom of the item tooltip */
   readonly flavourText?: string;
}

const itemImages = import.meta.glob("/src/images/items/*", { eager: true, query: "?url", import: "default" });

const CLIENT_ITEM_INFO_RECORD: Record<ItemType, ClientItemInfo> = {
   [ItemType.wood]: {
      itemTextureSrc: "items/wood.png",
      entityTextureIndex: TextureIndex.items_wood,
      toolTextureIndex: 0,
      name: "Wood",
      namePlural: "Wood",
      description: "A common material used in crafting many things."
   },
   [ItemType.woodenSword]: {
      itemTextureSrc: "items/wooden-sword.png",
      entityTextureIndex: TextureIndex.items_woodenSword,
      toolTextureIndex: TextureIndex.items_woodenSword,
      name: "Wooden Sword",
      namePlural: "Wooden Swords",
      description: "Basic sword.",
      flavourText: "The splinters hurt you as much as the blade hurts the enemy."
   },
   [ItemType.woodenAxe]: {
      itemTextureSrc: "items/wooden-axe.png",
      entityTextureIndex: TextureIndex.items_woodenAxe,
      toolTextureIndex: TextureIndex.items_woodenAxe,
      name: "Wooden Axe",
      namePlural: "Wooden Axes",
      description: "Basic axe."
   },
   [ItemType.woodenPickaxe]: {
      itemTextureSrc: "items/wooden-pickaxe.png",
      entityTextureIndex: TextureIndex.items_woodenPickaxe,
      toolTextureIndex: TextureIndex.items_woodenPickaxe,
      name: "Wooden Pickaxe",
      namePlural: "Wooden Pickaxes",
      description: ""
   },
   [ItemType.berry]: {
      itemTextureSrc: "items/berry.png",
      entityTextureIndex: TextureIndex.items_berry,
      toolTextureIndex: 0,
      name: "Berry",
      namePlural: "Berries",
      description: "Provides little sustenance, but can be used in a pinch."
   },
   [ItemType.rawBeef]: {
      itemTextureSrc: "items/raw-beef.png",
      entityTextureIndex: TextureIndex.items_rawBeef,
      toolTextureIndex: 0,
      name: "Raw Beef",
      namePlural: "Raw Beef",
      description: "The raw mutilated flesh of a deceased cow - would not recommend eating."
   },
   [ItemType.cookedBeef]: {
      itemTextureSrc: "items/cooked-beef.png",
      entityTextureIndex: TextureIndex.items_cookedBeef,
      toolTextureIndex: 0,
      name: "Cooked Beef",
      namePlural: "Cooked Beef",
      description: "A hearty meal. Could use some seasoning."
   },
   [ItemType.workbench]: {
      itemTextureSrc: "items/workbench.png",
      entityTextureIndex: TextureIndex.items_workbench,
      toolTextureIndex: 0,
      name: "Workbench",
      namePlural: "Workbenches",
      description: "The first crafting station available, able to craft many more complex recipes."
   },
   [ItemType.stoneChunk]: {
      itemTextureSrc: "items/stone-chunk.png",
      entityTextureIndex: TextureIndex.items_rock,
      toolTextureIndex: 0,
      name: "Rock",
      namePlural: "Rocks",
      description: "This Grug rock. No hurt or face wrath of Grug."
   },
   [ItemType.stoneSword]: {
      itemTextureSrc: "items/stone-sword.png",
      entityTextureIndex: TextureIndex.items_stoneSword,
      toolTextureIndex: TextureIndex.items_stoneSword,
      name: "Stone Sword",
      namePlural: "Stone Swords",
      description: ""
   },
   [ItemType.stoneAxe]: {
      itemTextureSrc: "items/stone-axe.png",
      entityTextureIndex: TextureIndex.items_stoneAxe,
      toolTextureIndex: TextureIndex.items_stoneAxe,
      name: "Stone Axe",
      namePlural: "Stone Axes",
      description: ""
   },
   [ItemType.stonePickaxe]: {
      itemTextureSrc: "items/stone-pickaxe.png",
      entityTextureIndex: TextureIndex.items_stonePickaxe,
      toolTextureIndex: TextureIndex.items_stonePickaxe,
      name: "Stone Pickaxe",
      namePlural: "Stone Pickaxes",
      description: ""
   },
   [ItemType.stoneHammer]: {
      itemTextureSrc: "items/stone-hammer.png",
      entityTextureIndex: TextureIndex.items_stoneHammer,
      toolTextureIndex: TextureIndex.items_stoneHammer,
      name: "Stone Hammer",
      namePlural: "Stone Hammers",
      description: ""
   },
   [ItemType.leather]: {
      itemTextureSrc: "items/leather.png",
      entityTextureIndex: TextureIndex.items_leather,
      toolTextureIndex: 0,
      name: "Leather",
      namePlural: "Leather",
      description: ""
   },
   [ItemType.leatherBackpack]: {
      itemTextureSrc: "items/leather-backpack.png",
      entityTextureIndex: TextureIndex.items_leatherBackpack,
      toolTextureIndex: 0,
      name: "Leather Backpack",
      namePlural: "Leather Backpacks",
      description: "Allows you to hold more item."
   },
   [ItemType.cactusSpine]: {
      itemTextureSrc: "items/cactus-spine.png",
      entityTextureIndex: TextureIndex.items_cactusSpine,
      toolTextureIndex: 0,
      name: "Cactus Spine",
      namePlural: "Cactus Spines",
      description: "It's tough and spiky and gets everywhere."
   },
   [ItemType.yetiHide]: {
      itemTextureSrc: "items/yeti-hide.png",
      entityTextureIndex: TextureIndex.items_yetiHide,
      toolTextureIndex: 0,
      name: "Yeti Hide",
      namePlural: "Yeti Hides",
      description: "An extremely tough half-frost half-flesh hide."
   },
   [ItemType.frostcicle]: {
      itemTextureSrc: "items/frostcicle.png",
      entityTextureIndex: TextureIndex.items_frostcicle,
      toolTextureIndex: 0,
      name: "Frostcicle",
      namePlural: "Frostcicles",
      description: "A perfectly preserved ice shard."
   },
   [ItemType.slimeball]: {
      itemTextureSrc: "items/slimeball.png",
      entityTextureIndex: TextureIndex.items_slimeball,
      toolTextureIndex: 0,
      name: "Slimeball",
      namePlural: "Slimeballs",
      description: ""
   },
   [ItemType.eyeball]: {
      itemTextureSrc: "items/eyeball.png",
      entityTextureIndex: TextureIndex.items_eyeball,
      toolTextureIndex: 0,
      name: "Eyeball",
      namePlural: "Eyeballs",
      description: ""
   },
   [ItemType.fleshSword]: {
      itemTextureSrc: "items/flesh-sword.png",
      entityTextureIndex: TextureIndex.items_fleshSword,
      toolTextureIndex: TextureIndex.items_fleshSword,
      name: "Flesh Sword",
      namePlural: "Flesh Swords",
      description: ""
   },
   [ItemType.tribeTotem]: {
      itemTextureSrc: "items/tribe-totem.png",
      entityTextureIndex: TextureIndex.items_tribeTotem,
      toolTextureIndex: 0,
      name: "Totem",
      namePlural: "Totems",
      description: "Centerpiece of the tribe."
   },
   [ItemType.workerHut]: {
      itemTextureSrc: "items/worker-hut.png",
      entityTextureIndex: TextureIndex.items_workerHut,
      toolTextureIndex: 0,
      name: "Worker Hut",
      namePlural: "Worker Huts",
      description: ""
   },
   [ItemType.barrel]: {
      itemTextureSrc: "items/barrel.png",
      entityTextureIndex: TextureIndex.items_barrel,
      toolTextureIndex: 0,
      name: "Barrel",
      namePlural: "Barrels",
      description: ""
   },
   [ItemType.frostSword]: {
      itemTextureSrc: "items/frost-sword.png",
      entityTextureIndex: TextureIndex.items_frostSword,
      toolTextureIndex: TextureIndex.items_frostSword,
      name: "Frost Sword",
      namePlural: "Frost Swords",
      description: ""
   },
   [ItemType.frostPickaxe]: {
      itemTextureSrc: "items/frost-pickaxe.png",
      entityTextureIndex: TextureIndex.items_frostPickaxe,
      toolTextureIndex: TextureIndex.items_frostPickaxe,
      name: "Frost Pickaxe",
      namePlural: "Frost Pickaxes",
      description: ""
   },
   [ItemType.frostAxe]: {
      itemTextureSrc: "items/frost-axe.png",
      entityTextureIndex: TextureIndex.items_frostAxe,
      toolTextureIndex: TextureIndex.items_frostAxe,
      name: "Frost Axe",
      namePlural: "Frost Axes",
      description: ""
   },
   [ItemType.frostArmour]: {
      itemTextureSrc: "items/frost-armour.png",
      entityTextureIndex: TextureIndex.items_frostArmour,
      toolTextureIndex: 0,
      name: "Frost Armour",
      namePlural: "Frost Armours",
      description: ""
   },
   [ItemType.campfire]: {
      itemTextureSrc: "items/campfire.png",
      entityTextureIndex: TextureIndex.items_campfire,
      toolTextureIndex: 0,
      name: "Campfire",
      namePlural: "Campfires",
      description: ""
   },
   [ItemType.furnace]: {
      itemTextureSrc: "items/furnace.png",
      entityTextureIndex: TextureIndex.items_furnace,
      toolTextureIndex: 0,
      name: "Furnace",
      namePlural: "Furnaces",
      description: ""
   },
   [ItemType.woodenBow]: {
      itemTextureSrc: "items/wooden-bow.png",
      entityTextureIndex: TextureIndex.items_woodenBow,
      toolTextureIndex: TextureIndex.items_woodenBow,
      name: "Wooden Bow",
      namePlural: "Wooden Bows",
      description: ""
   },
   [ItemType.reinforcedBow]: {
      itemTextureSrc: "items/reinforced-bow.png",
      entityTextureIndex: TextureIndex.items_reinforcedBow,
      toolTextureIndex: TextureIndex.items_reinforcedBow,
      name: "Reinforced Bow",
      namePlural: "Reinforced Bows",
      description: ""
   },
   [ItemType.iceBow]: {
      itemTextureSrc: "items/ice-bow.png",
      entityTextureIndex: TextureIndex.items_iceBow,
      toolTextureIndex: TextureIndex.items_iceBow,
      name: "Ice Bow",
      namePlural: "Ice Bows",
      description: ""
   },
   [ItemType.crossbow]: {
      itemTextureSrc: "items/crossbow.png",
      entityTextureIndex: TextureIndex.items_crossbow,
      toolTextureIndex: TextureIndex.items_crossbow,
      name: "Crossbow",
      namePlural: "Crossbows",
      description: ""
   },
   [ItemType.meatSuit]: {
      itemTextureSrc: "items/meat-suit.png",
      entityTextureIndex: TextureIndex.items_meatSuit,
      toolTextureIndex: 0,
      name: "Meat Suit",
      namePlural: "Meat Suits",
      description: "You think you are Cow, but you are not. You are a mere imitation, a foolish attempt to recreate That which is divine."
   },
   [ItemType.deepfrostHeart]: {
      itemTextureSrc: "items/deepfrost-heart.png",
      entityTextureIndex: TextureIndex.items_deepfrostHeart,
      toolTextureIndex: 0,
      name: "Deepfrost Heart",
      namePlural: "Deepfrost Hearts",
      description: ""
   },
   [ItemType.rawFish]: {
      itemTextureSrc: "items/raw-fish.png",
      entityTextureIndex: TextureIndex.items_rawFish,
      toolTextureIndex: 0,
      name: "Raw Fish",
      namePlural: "Raw Fishes",
      description: ""
   },
   [ItemType.cookedFish]: {
      itemTextureSrc: "items/cooked-fish.png",
      entityTextureIndex: TextureIndex.items_cookedFish,
      toolTextureIndex: 0,
      name: "Cooked Fish",
      namePlural: "Cooked Fishes",
      description: ""
   },
   [ItemType.fishlordSuit]: {
      itemTextureSrc: "items/fishlord-suit.png",
      entityTextureIndex: TextureIndex.items_fishlordSuit,
      toolTextureIndex: 0,
      name: "Fish Suit",
      namePlural: "Fish Suits", 
      description: ""
   },
   [ItemType.gatheringGloves]: {
      itemTextureSrc: "items/gathering-gloves.png",
      entityTextureIndex: TextureIndex.items_gatheringGloves,
      toolTextureIndex: 0,
      name: "Gathering Gloves",
      namePlural: "Gathering Gloves", 
      description: ""
   },
   [ItemType.leatherArmour]: {
      itemTextureSrc: "items/leather-armour.png",
      entityTextureIndex: TextureIndex.items_leatherArmour,
      toolTextureIndex: 0,
      name: "Leather Armour",
      namePlural: "Leather Armours", 
      description: ""
   },
   [ItemType.woodenSpear]: {
      itemTextureSrc: "items/wooden-spear.png",
      entityTextureIndex: TextureIndex.items_woodenSpear,
      toolTextureIndex: TextureIndex.items_misc_woodenSpear,
      name: "Wooden Spear",
      namePlural: "Wooden Spears",
      description: "Pointy end works best."
   },
   [ItemType.stoneSpear]: {
      itemTextureSrc: "items/stone-spear.png",
      entityTextureIndex: TextureIndex.items_stoneSpear,
      toolTextureIndex: TextureIndex.items_misc_stoneSpear,
      name: "Stone Spear",
      namePlural: "Stone Spears", 
      description: "Pointy end works best."
   },
   [ItemType.paper]: {
      itemTextureSrc: "items/paper.png",
      entityTextureIndex: TextureIndex.items_paper,
      toolTextureIndex: 0,
      name: "Paper",
      namePlural: "Papers", 
      description: ""
   },
   [ItemType.researchBench]: {
      itemTextureSrc: "items/research-bench.png",
      entityTextureIndex: TextureIndex.items_researchBench,
      toolTextureIndex: 0,
      name: "Research Bench",
      namePlural: "Research Benches", 
      description: ""
   },
   [ItemType.woodenWall]: {
      itemTextureSrc: "items/wooden-wall.png",
      entityTextureIndex: TextureIndex.items_woodenWall,
      toolTextureIndex: 0,
      name: "Wooden Wall",
      namePlural: "Wooden Walls",
      description: ""
   },
   [ItemType.woodenHammer]: {
      itemTextureSrc: "items/wooden-hammer.png",
      entityTextureIndex: TextureIndex.items_woodenHammer,
      toolTextureIndex: TextureIndex.items_woodenHammer,
      name: "Wooden Hammer",
      namePlural: "Wooden Hammers",
      description: ""
   },
   [ItemType.stoneBattleaxe]: {
      itemTextureSrc: "items/stone-battleaxe.png",
      entityTextureIndex: TextureIndex.items_stoneBattleaxe,
      toolTextureIndex: TextureIndex.items_stoneBattleaxe,
      name: "Stone Battleaxe",
      namePlural: "Stone Battleaxes",
      description: ""
   },
   [ItemType.livingRock]: {
      itemTextureSrc: "items/living-rock.png",
      entityTextureIndex: TextureIndex.items_livingRock,
      toolTextureIndex: 0,
      name: "Living Rock",
      namePlural: "Living Rocks",
      description: ""
   },
   [ItemType.planterBox]: {
      itemTextureSrc: "items/planter-box.png",
      entityTextureIndex: TextureIndex.items_planterBox,
      toolTextureIndex: 0,
      name: "Planter Box",
      namePlural: "Planter Boxes",
      description: ""
   },
   [ItemType.poop]: {
      itemTextureSrc: "items/poop.png",
      entityTextureIndex: TextureIndex.items_poop,
      toolTextureIndex: 0,
      name: "Poop",
      namePlural: "Poops",
      description: ""
   },
   [ItemType.woodenSpikes]: {
      itemTextureSrc: "items/wooden-spikes.png",
      entityTextureIndex: TextureIndex.items_woodenSpikes,
      toolTextureIndex: 0,
      name: "Wooden Spikes",
      namePlural: "Wooden Spikes",
      description: ""
   },
   [ItemType.punjiSticks]: {
      itemTextureSrc: "items/punji-sticks.png",
      entityTextureIndex: TextureIndex.items_punjiSticks,
      toolTextureIndex: 0,
      name: "Punji Sticks",
      namePlural: "Punji Sticks",
      description: "Slightly weaker than wooden spikes, but inflicts additional poison damage."
   },
   [ItemType.ballista]: {
      itemTextureSrc: "items/ballista.png",
      entityTextureIndex: TextureIndex.items_ballista,
      toolTextureIndex: 0,
      name: "Ballista",
      namePlural: "Ballistas",
      description: "An automatic crossbow turret. Requires ammo to function."
   },
   [ItemType.slingTurret]: {
      itemTextureSrc: "items/sling-turret.png",
      // @Incomplete
      entityTextureIndex: TextureIndex.items_ballista,
      toolTextureIndex: 0,
      name: "Sling Turret",
      namePlural: "Sling Turrets",
      description: ""
   },
   [ItemType.healingTotem]: {
      itemTextureSrc: "items/healing-totem.png",
      // @Incomplete
      entityTextureIndex: TextureIndex.items_ballista,
      toolTextureIndex: 0,
      name: "Healing Totem",
      namePlural: "Healing Totems",
      description: "Concentrates healing beams to heal nearby tribesmen."
   },
   [ItemType.leaf]: {
      itemTextureSrc: "items/leaf.png",
      entityTextureIndex: TextureIndex.items_leaf,
      toolTextureIndex: 0,
      name: "Leaf",
      namePlural: "Leaves",
      description: ""
   },
   [ItemType.herbalMedicine]: {
      itemTextureSrc: "items/herbal-medicine.png",
      entityTextureIndex: TextureIndex.items_herbalMedicine,
      toolTextureIndex: 0,
      name: "Herbal Medicine",
      namePlural: "Herbal Medicines",
      description: ""
   },
   [ItemType.leafSuit]: {
      itemTextureSrc: "items/leaf-suit.png",
      // @Incomplete
      entityTextureIndex: TextureIndex.items_leatherArmour,
      toolTextureIndex: 0,
      name: "Leaf Suit",
      namePlural: "Leaf Suits",
      description: ""
   },
   [ItemType.seed]: {
      itemTextureSrc: "items/seed.png",
      entityTextureIndex: TextureIndex.items_seed,
      toolTextureIndex: 0,
      name: "Seed",
      namePlural: "Seeds",
      description: ""
   },
   [ItemType.gardeningGloves]: {
      itemTextureSrc: "items/gardening-gloves.png",
      entityTextureIndex: TextureIndex.items_gardeningGloves,
      toolTextureIndex: 0,
      name: "Gardening Gloves",
      namePlural: "Gardening Gloves",
      description: ""
   },
   [ItemType.woodenFence]: {
      itemTextureSrc: "items/fence.png",
      entityTextureIndex: TextureIndex.items_fence,
      toolTextureIndex: 0,
      name: "Wooden Fence",
      namePlural: "Wooden Fences",
      description: "Good for keeping cows in, not so good for defending your valuables."
   },
   [ItemType.fertiliser]: {
      itemTextureSrc: "items/fertiliser.png",
      entityTextureIndex: TextureIndex.items_fertiliser,
      toolTextureIndex: 0,
      name: "Fertiliser",
      namePlural: "Fertilisers",
      description: "Speeds up plant growth when used on planter boxes."
   },
   [ItemType.frostshaper]: {
      itemTextureSrc: "items/frostshaper.png",
      entityTextureIndex: TextureIndex.items_frostshaper,
      toolTextureIndex: 0,
      name: "Frostshaper",
      namePlural: "Frostshapers",
      description: "Carves ice into complex shapes."
   },
   [ItemType.stonecarvingTable]: {
      itemTextureSrc: "items/stonecarving-table.png",
      entityTextureIndex: TextureIndex.items_stonecarvingTable,
      toolTextureIndex: 0,
      name: "Stonecarving Table",
      namePlural: "Stonecarving Tables",
      description: "Carves stone into complex shapes."
   },
   [ItemType.woodenShield]: {
      itemTextureSrc: "items/wooden-shield.png",
      entityTextureIndex: TextureIndex.items_woodenShield,
      toolTextureIndex: TextureIndex.entities_shieldItems_woodenShield,
      name: "Wooden Shield",
      namePlural: "Wooden Shields",
      description: "Blocks projectiles and melee attacks, poorly."
   },
   [ItemType.slingshot]: {
      itemTextureSrc: "items/slingshot.png",
      // @Incomplete
      entityTextureIndex: TextureIndex.items_woodenShield,
      toolTextureIndex: TextureIndex.entities_shieldItems_woodenShield,
      name: "Slingshot",
      namePlural: "Slingshots",
      description: "Slings rocks at people you don't like."
   },
   [ItemType.woodenBracings]: {
      itemTextureSrc: "items/wooden-bracings.png",
      entityTextureIndex: TextureIndex.items_woodenBracings,
      toolTextureIndex: 0,
      name: "Wooden Bracings",
      namePlural: "Wooden Bracings",
      description: "Supports the surrounding stone's mental health, preventing them from collapsing."
   },
   [ItemType.fireTorch]: {
      itemTextureSrc: "items/fire-torch.png",
      entityTextureIndex: TextureIndex.items_fireTorch,
      toolTextureIndex: 0,
      name: "Fire Torch",
      namePlural: "Fire Torches",
      description: "Provides a temporary light source."
   },
   [ItemType.slurb]: {
      itemTextureSrc: "items/slurb.png",
      entityTextureIndex: TextureIndex.items_slurb,
      toolTextureIndex: 0,
      name: "Slurb",
      namePlural: "Slurb",
      description: "Gooey. Glows a bit."
   },
   [ItemType.slurbTorch]: {
      itemTextureSrc: "items/slurb-torch.png",
      entityTextureIndex: TextureIndex.items_slurbTorch,
      toolTextureIndex: 0,
      name: "Slurb Torch",
      namePlural: "Slurb Torches",
      description: "Less powerful than a regular torch, but doesn't burn out."
   },
   [ItemType.rawYetiFlesh]: {
      itemTextureSrc: "items/raw-yeti-flesh.png",
      entityTextureIndex: TextureIndex.items_rawYetiFlesh,
      toolTextureIndex: 0,
      name: "Raw Yeti Flesh",
      namePlural: "Raw Yeti Flesh",
      description: "Disgusting."
   },
   [ItemType.cookedYetiFlesh]: {
      itemTextureSrc: "items/cooked-yeti-flesh.png",
      entityTextureIndex: TextureIndex.items_cookedYetiFlesh,
      toolTextureIndex: 0,
      name: "Cooked Yeti Flesh",
      namePlural: "Cooked Yeti Flesh",
      description: "Disgusting, but nutritious."
   },
   [ItemType.mithrilOre]: {
      itemTextureSrc: "items/mithril-ore.png",
      entityTextureIndex: TextureIndex.items_mithrilOre,
      toolTextureIndex: 0,
      name: "Mithril Ore",
      namePlural: "Mithril Ores",
      description: "Unrefined mithril."
   },
   [ItemType.mithrilBar]: {
      itemTextureSrc: "items/mithril-bar.png",
      entityTextureIndex: TextureIndex.items_mithrilBar,
      toolTextureIndex: 0,
      name: "Mithril Bar",
      namePlural: "Mithril Bars",
      description: "Refined mithril."
   },
   [ItemType.mithrilSword]: {
      itemTextureSrc: "items/mithril-sword.png",
      entityTextureIndex: TextureIndex.items_mithrilSword,
      toolTextureIndex: TextureIndex.items_mithrilSword,
      name: "Mithril Sword",
      namePlural: "Mithril Swords",
      description: ""
   },
   [ItemType.mithrilPickaxe]: {
      itemTextureSrc: "items/mithril-pickaxe.png",
      entityTextureIndex: TextureIndex.items_mithrilPickaxe,
      toolTextureIndex: TextureIndex.items_mithrilPickaxe,
      name: "Mithril Pickaxe",
      namePlural: "Mithril Pickaxes",
      description: ""
   },
   [ItemType.mithrilAxe]: {
      itemTextureSrc: "items/mithril-axe.png",
      entityTextureIndex: TextureIndex.items_mithrilAxe,
      toolTextureIndex: TextureIndex.items_mithrilAxe,
      name: "Mithril Axe",
      namePlural: "Mithril Axes",
      description: ""
   },
   [ItemType.mithrilArmour]: {
      itemTextureSrc: "items/mithril-armour.png",
      entityTextureIndex: TextureIndex.items_mithrilArmour,
      toolTextureIndex: 0,
      name: "Mithril Armour",
      namePlural: "Mithril Armours",
      description: ""
   },
   [ItemType.scrappy]: {
      itemTextureSrc: "items/scrappy.png",
      entityTextureIndex: TextureIndex.items_scrappy,
      toolTextureIndex: 0,
      name: "Scrappy",
      namePlural: "Scrappies",
      description: ""
   },
   [ItemType.cogwalker]: {
      itemTextureSrc: "items/cogwalker.png",
      entityTextureIndex: TextureIndex.items_cogwalker,
      toolTextureIndex: 0,
      name: "Cogwalker",
      namePlural: "Cogwalkers",
      description: ""
   },
   [ItemType.automatonAssembler]: {
      itemTextureSrc: "items/automaton-assembler.png",
      entityTextureIndex: TextureIndex.items_automatonAssembler,
      toolTextureIndex: 0,
      name: "Automaton Assembler",
      namePlural: "Automaton Assemblers",
      description: ""
   },
   [ItemType.mithrilAnvil]: {
      itemTextureSrc: "items/mithril-anvil.png",
      entityTextureIndex: TextureIndex.items_mithrilAnvil,
      toolTextureIndex: 0,
      name: "Mithril Anvil",
      namePlural: "Mithril Anvils",
      description: ""
   },
   [ItemType.animalStaff]: {
      itemTextureSrc: "items/animal-staff.png",
      entityTextureIndex: TextureIndex.items_animalStaff,
      toolTextureIndex: TextureIndex.items_animalStaff,
      name: "Animal Staff",
      namePlural: "Animal Staff",
      description: "Allows you to control animals."
   },
   [ItemType.woodenArrow]: {
      itemTextureSrc: "items/wooden-arrow.png",
      entityTextureIndex: TextureIndex.items_woodenArrow,
      toolTextureIndex: 0,
      name: "Wooden Arrow",
      namePlural: "Wooden Arrows",
      description: "A primitive projectile able to be used in bows and crossbows."
   },
   [ItemType.tamingAlmanac]: {
      itemTextureSrc: "items/taming-almanac.png",
      entityTextureIndex: TextureIndex.items_tamingAlmanac,
      toolTextureIndex: 0,
      name: "Taming Almanac",
      namePlural: "Taming Almanacs",
      description: "Allows you to see a creature's taming progress."
   },
   [ItemType.floorSign]: {
      itemTextureSrc: "items/floor-sign.png",
      entityTextureIndex: TextureIndex.items_floorSign,
      toolTextureIndex: 0,
      name: "Floor Sign",
      namePlural: "Floor Signs",
      description: "Lets you write a message on the ground."
   },
   [ItemType.pricklyPear]: {
      itemTextureSrc: "items/prickly-pear.png",
      entityTextureIndex: TextureIndex.items_pricklyPear,
      toolTextureIndex: 0,
      name: "Prickly Pear",
      namePlural: "Prickly Pears",
      description: "Takes a very long time to eat."
   },
   [ItemType.rawCrabMeat]: {
      itemTextureSrc: "items/raw-crab-meat.png",
      entityTextureIndex: TextureIndex.items_rawCrabMeat,
      toolTextureIndex: 0,
      name: "Raw Crab Meat",
      namePlural: "Raw Crab Meats",
      description: ""
   },
   [ItemType.cookedCrabMeat]: {
      itemTextureSrc: "items/cooked-crab-meat.png",
      entityTextureIndex: TextureIndex.items_cookedCrabMeat,
      toolTextureIndex: 0,
      name: "Cooked Crab Meat",
      namePlural: "Cooked Crab Meats",
      description: ""
   },
   [ItemType.chitin]: {
      itemTextureSrc: "items/chitin.png",
      entityTextureIndex: TextureIndex.items_chitin,
      toolTextureIndex: 0,
      name: "Chitin",
      namePlural: "Chitin",
      description: ""
   },
   [ItemType.crabplateArmour]: {
      itemTextureSrc: "items/crabplate-armour.png",
      entityTextureIndex: TextureIndex.items_crabplateArmour,
      toolTextureIndex: 0,
      name: "Crabplate Armour",
      namePlural: "Crabplate Armour",
      description: ""
   },
   [ItemType.dustfleaEgg]: {
      itemTextureSrc: "items/dustflea-egg.png",
      entityTextureIndex: TextureIndex.items_dustfleaEgg,
      toolTextureIndex: 0,
      name: "Dustflea Egg",
      namePlural: "Dustflea Eggs",
      description: ""
   },
   [ItemType.snowberry]: {
      itemTextureSrc: "items/snowberry.png",
      entityTextureIndex: TextureIndex.items_snowberry,
      toolTextureIndex: 0,
      name: "Snowberry",
      namePlural: "Snowberries",
      description: ""
   },
   [ItemType.rawSnobeMeat]: {
      itemTextureSrc: "items/raw-snobe-meat.png",
      entityTextureIndex: TextureIndex.items_rawSnobeMeat,
      toolTextureIndex: 0,
      name: "Raw Snobe Meat",
      namePlural: "Raw Snobe Meats",
      description: ""
   },
   [ItemType.snobeStew]: {
      itemTextureSrc: "items/snobe-stew.png",
      entityTextureIndex: TextureIndex.items_snobeStew,
      toolTextureIndex: 0,
      name: "Snobe Stew",
      namePlural: "Snobe Stews",
      description: ""
   },
   [ItemType.snobeHide]: {
      itemTextureSrc: "items/snobe-hide.png",
      entityTextureIndex: TextureIndex.items_snobeHide,
      toolTextureIndex: 0,
      name: "Snobe Hide",
      namePlural: "Snobe Hides",
      description: ""
   },
   [ItemType.inguSerpentTooth]: {
      itemTextureSrc: "items/ingu-serpent-tooth.png",
      entityTextureIndex: TextureIndex.items_inguSerpentTooth,
      toolTextureIndex: 0,
      name: "Ingu Serpent Tooth",
      namePlural: "Ingu Serpent Teeth",
      description: ""
   },
   [ItemType.iceWringer]: {
      itemTextureSrc: "items/ice-wringer.png",
      entityTextureIndex: TextureIndex.items_iceWringer,
      toolTextureIndex: TextureIndex.items_iceWringer,
      name: "Ice Wringer",
      namePlural: "Ice Wringer",
      description: ""
   },
   [ItemType.rawTukmokMeat]: {
      itemTextureSrc: "items/raw-tukmok-meat.png",
      entityTextureIndex: TextureIndex.items_rawTukmokMeat,
      toolTextureIndex: 0,
      name: "Raw Tukmok Meat",
      namePlural: "Raw Tukmok Meat",
      description: ""
   },
   [ItemType.cookedTukmokMeat]: {
      itemTextureSrc: "items/cooked-tukmok-meat.png",
      entityTextureIndex: TextureIndex.items_cookedTukmokMeat,
      toolTextureIndex: 0,
      name: "Cooked Tukmok Meat",
      namePlural: "Cooked Tukmok Meat",
      description: ""
   },
   [ItemType.tukmokFurHide]: {
      itemTextureSrc: "items/tukmok-fur-hide.png",
      entityTextureIndex: TextureIndex.items_tukmokFurHide,
      toolTextureIndex: 0,
      name: "Tukmok Fur Hide",
      namePlural: "Tukmok Fur Hides",
      description: ""
   },
   [ItemType.winterskinArmour]: {
      itemTextureSrc: "items/winterskin-armour.png",
      entityTextureIndex: TextureIndex.items_winterskinArmour,
      toolTextureIndex: 0,
      name: "Winterskin Armour",
      namePlural: "Winterskin Armour",
      description: ""
   },
   [ItemType.ivoryTusk]: {
      itemTextureSrc: "items/ivory-tusk.png",
      entityTextureIndex: TextureIndex.items_ivoryTusk,
      toolTextureIndex: TextureIndex.items_misc_ivoryTusk,
      name: "Ivory Tusk",
      namePlural: "Ivory Tusk",
      description: ""
   },
   [ItemType.ivorySpear]: {
      itemTextureSrc: "items/ivory-spear.png",
      entityTextureIndex: TextureIndex.items_ivorySpear,
      toolTextureIndex: TextureIndex.items_misc_ivorySpear,
      name: "Ivory Spear",
      namePlural: "Ivory Spear",
      description: ""
   },
   [ItemType.rock]: {
      itemTextureSrc: "items/rock.png",
      entityTextureIndex: TextureIndex.entities_rock_rock1,
      toolTextureIndex: 0,
      name: "Rock",
      namePlural: "",
      description: "",
      flavourText: "A good way to end an argument."
   },
   [ItemType.stick]: {
      itemTextureSrc: "items/stick.png",
      entityTextureIndex: TextureIndex.items_mrpebbles,
      toolTextureIndex: 0,
      name: "Stick",
      namePlural: "",
      description: "",
      flavourText: ""
   },
   [ItemType.flintRock]: {
      itemTextureSrc: "items/flint-rock.png",
      entityTextureIndex: TextureIndex.items_flintRock,
      toolTextureIndex: 0,
      name: "Flint",
      namePlural: "",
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