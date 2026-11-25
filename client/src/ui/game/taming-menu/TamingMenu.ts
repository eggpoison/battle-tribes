import CLIENT_ENTITY_INFO_RECORD from "../../../game/client-entity-info";
import CLIENT_ITEM_INFO_RECORD, { getItemTypeImage } from "../../../game/client-item-info";
import { sendForceCompleteTamingTierPacket, sendCompleteTamingTierPacket, sendForceAcquireTamingSkillPacket, sendAcquireTamingSkillPacket } from "../../../game/networking/packet-sending/packet-sending";
import { playHeadSound } from "../../../game/sound";
import { getEntityTamingSpec } from "../../../game/taming-specs";
import { getEntityType } from "../../../game/world";
import NametagUnused from "../../../images/menus/taming-almanac/nametag-unused.png";
import NametagUsed from "../../../images/menus/taming-almanac/nametag-used.png";
import { Entity, EntityType } from "../../../../../shared/src/entities";
import { assert } from "../../../../../shared/src/utils";
import { shiftIsPressed } from "../../../game/event-handling";
import { EntityTamingSpec, TamingSkill, TamingSkillID, TamingSkillNode, TamingTier } from "../../../../../shared/src/taming";
import { getMenu, MenuType, openMenu } from "../../menus";
import TamingTier0Icon from "../../../images/entities/miscellaneous/taming-tier-0.png";
import TamingTier1Icon from "../../../images/entities/miscellaneous/taming-tier-1.png";
import TamingTier2Icon from "../../../images/entities/miscellaneous/taming-tier-2.png";
import TamingTier3Icon from "../../../images/entities/miscellaneous/taming-tier-3.png";
import { skillLearningIsComplete, TamingComponent, TamingComponentArray, TamingSkillLearning } from "../../../game/entity-components/server-components/TamingComponent";

const skillIconImages = import.meta.glob("/src/images/menus/taming-almanac/**/*", { eager: true, query: "?url", import: "default" });

const SKILL_ICON_NAMES: Record<TamingSkillID, string> = {
   [TamingSkillID.follow]: "follow-skill.png",
   [TamingSkillID.riding]: "riding-skill.png",
   [TamingSkillID.move]: "move-skill.png",
   [TamingSkillID.carry]: "carry-skill.png",
   [TamingSkillID.attack]: "attack-skill.png",
   [TamingSkillID.shatteredWill]: "shattered-will-skill.png",
   [TamingSkillID.dulledPainReceptors]: "dulled-pain-receptors.png",
   [TamingSkillID.imprint]: "imprint-skill.png",
   [TamingSkillID.reflexControl]: "reflex-control-skill.png",
   [TamingSkillID.shed]: "moult-skill.png",
};

const TAMING_TIER_Y_POSITIONS: Record<TamingTier, number> = {
   0: 0,
   1: 0,
   2: 20,
   3: 40
};

const TAMING_TIER_ICONS: Record<number, any> = {
   0: TamingTier0Icon,
   1: TamingTier1Icon,
   2: TamingTier2Icon,
   3: TamingTier3Icon
};

const SKILL_TRANSFORM_SCALE_FACTOR = 0.5;

const onCompleteButtonClick = (entity: Entity, tamingComponent: TamingComponent, nextTamingTierFoodCost: number | undefined): void => {
   if (shiftIsPressed && __DEV__) {
      sendForceCompleteTamingTierPacket(entity);
      // @Copynpaste
      playHeadSound("taming-tier-complete.mp3", 1, 1);
   } else if (nextTamingTierFoodCost !== undefined && tamingComponent.foodEatenInTier >= nextTamingTierFoodCost) {
      sendCompleteTamingTierPacket(entity);
      // @Copynpaste
      playHeadSound("taming-tier-complete.mp3", 1, 1);
   }
}

const openRenamePrompt = (): void => {
   openMenu(getMenu(MenuType.tamingRenamePrompt));
}

const getProgressBarClassName = (tamingComponent: TamingComponent): string => {
   switch (tamingComponent.tamingTier) {
      case 0: {
         return "green";
      }
      case 1: {
         return "blue";
      }
      default: {
         return "purple";
      }
   }
}

const createTamingSkillNode = (skillNode: TamingSkillNode, hasSkill: boolean, entity: Entity, entityType: EntityType, tamingComponent: TamingComponent): HTMLElement => {
   const skill = skillNode.skill;
   
   const elem = document.createElement("div");
   elem.className = "skill" + (skillNode.requiredTamingTier > tamingComponent.tamingTier ? " inaccessible" : "") + (hasSkill ? " acquired" : "");
   elem.style.top = (skillNode.y * SKILL_TRANSFORM_SCALE_FACTOR) + "rem";
   elem.style.left = `calc(50% + ${skillNode.x * SKILL_TRANSFORM_SCALE_FACTOR}rem)`;

   const wrapperDiv = document.createElement("div");
   elem.appendChild(wrapperDiv);

   const skillIconWrapper = document.createElement("div");
   skillIconWrapper.className = "skill-icon-wrapper";
   skillIconWrapper.onmousedown = (): void => {
      if (shiftIsPressed && __DEV__) {
         sendForceAcquireTamingSkillPacket(entity, skill.id);
      } else {
         sendAcquireTamingSkillPacket(entity, skill.id);
      }

      playHeadSound("taming-skill-acquire.mp3", 0.4, 1);
   }
   skillIconWrapper.onmouseover = (e: MouseEvent): void => {
      createTamingSkillTooltip(skillNode, entityType, e.clientX, e.clientY, tamingComponent)
   }
   skillIconWrapper.onmousemove = (e: MouseEvent): void => {
      relocateTamingSkillTooltip(e.clientX, e.clientY);
   }
   skillIconWrapper.onmouseout = (): void => {
      destroyTamingSkillTooltip();
   }
   wrapperDiv.appendChild(skillIconWrapper);

   const skillBGElem = document.createElement("div");
   skillBGElem.className = "skill-bg";
   skillIconWrapper.appendChild(skillBGElem);

   const ending = SKILL_ICON_NAMES[skill.id];
   const entityInternalName = CLIENT_ENTITY_INFO_RECORD[getEntityType(entity)].internalName;

   const skillIconElem = document.createElement("img");
   skillIconElem.className = "skill-icon";
   skillIconElem.src = skillIconImages["/src/images/menus/taming-almanac/" + entityInternalName + "-skills/" + ending] as string;
   skillIconWrapper.appendChild(skillIconElem);

   const nameElem = document.createElement("p");
   nameElem.textContent = skill.name;
   elem.appendChild(nameElem);

   return elem;
}

const createSkillConnectorElem = (tamingSpec: EntityTamingSpec, toSkillNode: TamingSkillNode, hasSkill: boolean): HTMLElement => {
   let fromSkillNode: TamingSkillNode | undefined;
   for (const currentSkillNode of tamingSpec.skillNodes) {
      if (currentSkillNode.skill.id === toSkillNode.parent) {
         fromSkillNode = currentSkillNode;
      }
   }
   assert(fromSkillNode !== undefined);
   
   const offsetX = toSkillNode.x - fromSkillNode.x;
   const offsetY = toSkillNode.y - fromSkillNode.y;
   const offsetDirection = Math.atan2(offsetY, offsetX);
   const offsetMagnitude = Math.sqrt(offsetX * offsetX + offsetY * offsetY) * SKILL_TRANSFORM_SCALE_FACTOR + "rem";

   const elem = document.createElement("div");
   elem.className = "skill-connector" + (hasSkill ? " confirmed" : "");
   elem.style.setProperty("--x", (fromSkillNode.x * SKILL_TRANSFORM_SCALE_FACTOR) + "rem");
   elem.style.setProperty("--y", (fromSkillNode.y * SKILL_TRANSFORM_SCALE_FACTOR) + "rem");
   elem.style.setProperty("--direction-rad", (offsetDirection) + "rad");
   elem.style.setProperty("--magnitude", offsetMagnitude);
   return elem;
}

const createTierSeparator = (tamingTier: TamingTier): HTMLElement => {
   const y = TAMING_TIER_Y_POSITIONS[tamingTier];

   const elem = document.createElement("div");
   elem.className = "tier-separator-container";
   elem.style.top = (y * SKILL_TRANSFORM_SCALE_FACTOR) + "rem";

   const tierIcon = document.createElement("img");
   tierIcon.className = "tier-icon";
   tierIcon.src = TAMING_TIER_ICONS[tamingTier] as string;
   elem.appendChild(tierIcon);

   const separatorElem = document.createElement("div");
   separatorElem.className = "tier-separator";
   elem.appendChild(separatorElem);

   return elem;
}

// @HACKKK
export function tamingMenuIsOpen(): boolean {
   return document.getElementById("taming-menu") !== null;
}

export function createTamingMenu(entity: Entity): void {
   if (document.getElementById("taming-menu") !== null) {
      return;
   }
   
   const tamingComponent = TamingComponentArray.getComponent(entity);
   
   const UNUSED_NAMETAG_IMG = NametagUnused;
   const USED_NAMETAG_IMG = NametagUsed;

   const clientEntityInfo = CLIENT_ENTITY_INFO_RECORD[getEntityType(entity)];

   const tamingSpec = getEntityTamingSpec(entity);
   const nextTamingTierFoodCost: number | undefined = tamingSpec.tierFoodRequirements[(tamingComponent.tamingTier + 1) as TamingTier];

   const foodProgress = nextTamingTierFoodCost !== undefined ? Math.min(tamingComponent.foodEatenInTier / nextTamingTierFoodCost, 1) : 1;

   // @Hack? so that the tooltip doesn't retain its previous state when its closed, when its next opened.
   // @INCOMPLETE
   // onDestroy(() => {
   //    tamingSkillTooltipState.setSkillNode(null);
   // });

   const getSkillMapSize = (): [number, number] => {
      let minX = 0;
      let maxX = 0;
      let maxY = 0;
      for (const skillNode of tamingSpec.skillNodes) {
         if (skillNode.x < minX) {
            minX = skillNode.x;
         } else if (skillNode.x > maxX) {
            maxX = skillNode.x;
         }
         if (skillNode.y > maxY) {
            maxY = skillNode.y;
         }
      }
      let skillMapWidth = maxX - minX + 18;
      let skillMapHeight = maxY + 8;
      skillMapWidth += 18;
      skillMapHeight += 8;
      return [skillMapWidth, skillMapHeight];
   }

   const [skillMapWidth, skillMapHeight] = getSkillMapSize();

   const rootElem = document.createElement("div");
   rootElem.id = "taming-menu";
   rootElem.className = "menu";

   const titleElem = document.createElement("h1");
   titleElem.textContent = `${clientEntityInfo.name}${tamingComponent.name !== "" ? tamingComponent.name : ""}`
   rootElem.appendChild(titleElem);

   if (tamingComponent.tamingTier > 0) {
      const renameIconElem = document.createElement("img");
      renameIconElem.className = "rename-icon";
      renameIconElem.onclick = openRenamePrompt;
      renameIconElem.src = tamingComponent.name !== "" ? USED_NAMETAG_IMG : UNUSED_NAMETAG_IMG;
      titleElem.appendChild(renameIconElem);
   }

   const tierElem = document.createElement("p");
   tierElem.className = "taming-tier";
   rootElem.appendChild(tierElem);

   const tierSpawnElem = document.createElement("span");
   tierSpawnElem.textContent = "Taming Tier:";
   tierElem.appendChild(tierSpawnElem);

   const tierImg = document.createElement("img");
   tierImg.src = TAMING_TIER_ICONS[tamingComponent.tamingTier] as string;
   tierElem.appendChild(tierImg);

   const progressAreaElem = document.createElement("div");
   progressAreaElem.className = "progress-area";
   rootElem.appendChild(progressAreaElem);

   const rowElem = document.createElement("div");
   rowElem.className = "row";
   progressAreaElem.appendChild(rowElem);

   const berryProgressBarElem = document.createElement("div");
   berryProgressBarElem.className = "berry-progress-bar";
   rowElem.appendChild(berryProgressBarElem);

   const progressBGElem = document.createElement("div");
   progressBGElem.className = "berry-progress-bar-bg"
   berryProgressBarElem.appendChild(progressBGElem);

   const barFillElem = document.createElement("div");
   barFillElem.className = "berry-progress-bar-fill " + getProgressBarClassName(tamingComponent);
   barFillElem.style.setProperty("--width-percentage", (foodProgress * 100) + "%");
   berryProgressBarElem.appendChild(barFillElem);

   const progressCounterElem = document.createElement("div");
   progressCounterElem.className = "progress-counter";
   berryProgressBarElem.appendChild(progressCounterElem);

   if (nextTamingTierFoodCost !== undefined) {
      const eatProgressElem = document.createElement("span");
      eatProgressElem.textContent = `${tamingComponent.foodEatenInTier}/${nextTamingTierFoodCost} ${CLIENT_ITEM_INFO_RECORD[tamingSpec.foodItemType].namePlural}`;
      progressCounterElem.appendChild(eatProgressElem);

      const foodItemImg = document.createElement("img");
      foodItemImg.src = getItemTypeImage(tamingSpec.foodItemType);
      progressCounterElem.appendChild(foodItemImg);
   } else {
      const heightPadderElem = document.createElement("div");
      heightPadderElem.className = "height-padder";
      progressCounterElem.appendChild(heightPadderElem);

      const spanElem = document.createElement("span");
      spanElem.textContent = "Max!";
      heightPadderElem.appendChild(spanElem);
   }

   if (nextTamingTierFoodCost !== undefined) {
      const clickUpButton = document.createElement("button");
      if (tamingComponent.foodEatenInTier >= nextTamingTierFoodCost) {
         clickUpButton.className = "clickable";
      }
      clickUpButton.onmousedown = () => { onCompleteButtonClick(entity, tamingComponent, nextTamingTierFoodCost) };
      clickUpButton.textContent = "Complete";
      rowElem.appendChild(clickUpButton);
   }

   const skillMapContainer = document.createElement("div");
   skillMapContainer.className = "skill-map-container";
   skillMapContainer.style.minWidth = (skillMapWidth * SKILL_TRANSFORM_SCALE_FACTOR) + "rem";
   skillMapContainer.style.height = (skillMapHeight * SKILL_TRANSFORM_SCALE_FACTOR) + "rem";
   rootElem.appendChild(skillMapContainer);

   for (const skillNode of tamingSpec.skillNodes) {
      const hasSkill = tamingComponent.acquiredSkills.includes(skillNode.skill);

      const skillNodeElem = createTamingSkillNode(skillNode, hasSkill, entity, getEntityType(entity), tamingComponent);
      skillMapContainer.appendChild(skillNodeElem);

      if (skillNode.parent !== null && tamingComponent.tamingTier >= skillNode.requiredTamingTier) {
         const skillConnector = createSkillConnectorElem(tamingSpec, skillNode, hasSkill);
         skillMapContainer.appendChild(skillConnector);
      }
   }

   for (let tier = 1; tier <= 3; tier++) {
      if (tamingComponent.tamingTier < tier && tamingSpec.maxTamingTier >= tier) {
         const tierSeparator = createTierSeparator(tier as TamingTier);
         skillMapContainer.appendChild(tierSeparator);
      }
   }

   document.body.appendChild(rootElem);
}

export function destroyTamingMenu(): void {
   document.getElementById("taming-menu")!.remove();
}
   
const getTamingSkillLearning = (tamingComponent: TamingComponent, skill: TamingSkill): TamingSkillLearning | null => {
   for (const skillLearning of tamingComponent.skillLearningArray) {
      if (skillLearning.skill.id === skill.id) {
         return skillLearning;
      }
   }
   return null;
}

const getRequirementProgress = (i: number, skillLearning: TamingSkillLearning | null): number => {
   if (skillLearning !== null) {
      return skillLearning.requirementProgressArray[i];
   } else {
      return 0;
   }
}

function createTamingSkillTooltip(skillNode: TamingSkillNode, entityType: EntityType, x: number, y: number, tamingComponent: TamingComponent): void {
   const existing = document.getElementById("taming-skill-tooltip");
   if (existing !== null) {
      existing.remove();
   }
   
   const skill = skillNode.skill;
   
   const rootElem = document.createElement("div");
   rootElem.id = "taming-skill-tooltip";
   rootElem.style.top = y + "px";
   rootElem.style.left = x + "px";

   const entityName = CLIENT_ENTITY_INFO_RECORD[entityType].name.toLowerCase();
   const description = skill.description.replace("[[CREATURE_NAME]]", entityName);

   const descriptionElem = document.createElement("p");
   descriptionElem.className = "description";
   descriptionElem.textContent = description;
   rootElem.appendChild(descriptionElem);

   const hasSkill = tamingComponent.acquiredSkills.includes(skill);
   const skillLearning = getTamingSkillLearning(tamingComponent, skill);

   if (!hasSkill) {
      if (skillNode.requiredTamingTier <= tamingComponent.tamingTier) {
         for (let i = 0; i < skill.requirements.length; i++) {
            const requirement = skill.requirements[i];

            const requirementElem = document.createElement("p");
            requirementElem.className = "requirement";
            requirementElem.textContent = `${requirement.description}: ${getRequirementProgress(i, skillLearning)}/${requirement.amountRequired}${requirement.suffix}`;
            rootElem.appendChild(requirementElem);
         }
      }

      if (skillLearning !== null && skillLearningIsComplete(skillLearning)) {
         const completeText = document.createElement("p");
         completeText.className = "complete-text";
         completeText.textContent = "Click to claim this skill!";
         rootElem.appendChild(completeText);
      }
   }

   document.body.appendChild(rootElem);
}

function relocateTamingSkillTooltip(x: number, y: number): void {
   const elem = document.getElementById("taming-skill-tooltip")!;
   elem.style.top = y + "px";
   elem.style.left = x + "px";
}

function destroyTamingSkillTooltip(): void {
   document.getElementById("taming-skill-tooltip")!.remove();
}





// {#if tamingSkillTooltipState.skillNode !== null}
//    <TamingSkillTooltip entityType={getEntityType(entity)} skillNode={tamingSkillTooltipState.skillNode} x={tamingSkillTooltipState.x} y={tamingSkillTooltipState.y} />
// {/if}