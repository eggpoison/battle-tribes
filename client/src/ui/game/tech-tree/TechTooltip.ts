import { playerTribe } from "../../../game/tribes";
import CLIENT_ITEM_INFO_RECORD, { getItemTypeImage } from "../../../game/client-item-info";
import { getInventory, InventoryComponentArray } from "../../../game/entity-components/server-components/InventoryComponent";
import { playerInstance } from "../../../game/player";
import { countItemTypesInInventory } from "../../../game/inventory-manipulation";
import ResearchStar from "../../../images/ui/research-star.png";
import { InventoryName } from "../../../../../shared/src/items/items";
import { Tech, getTechByID, getTechRequiredForItem } from "../../../../../shared/src/techs";
import { techTreeIcons } from "../../../ui-state/tech-tree-state";

export function createTechTooltip(tech: Tech, x: number, y: number, zoom: number): HTMLElement {
   const isUnlocked = playerTribe.unlockedTechs.includes(tech);

   const inventoryComponent = InventoryComponentArray.getComponent(playerInstance!);
   const hotbar = getInventory(inventoryComponent, InventoryName.hotbar)!;

   const rootElem = document.createElement("div");
   rootElem.id = "tech-tooltip";
   rootElem.style.left = `calc(50% + (${tech.positionX + 5}rem + ${x}px) * ${zoom})`;
   rootElem.style.top = `calc(50% + (${-tech.positionY}rem + ${y}px) * ${zoom})`;

   const infoContainerElem = document.createElement("div");
   infoContainerElem.className = "container";
   rootElem.appendChild(infoContainerElem);

   const nameElem = document.createElement("h2");
   nameElem.className = "name";
   nameElem.textContent = tech.name;
   infoContainerElem.appendChild(nameElem);

   const descriptionElem = document.createElement("p");
   descriptionElem.className = "description";
   descriptionElem.textContent = tech.description;
   infoContainerElem.appendChild(descriptionElem);

   const seperatorBarElem = document.createElement("div");
   seperatorBarElem.className = "bar";
   infoContainerElem.appendChild(seperatorBarElem);
   
   const unlocksElem = document.createElement("p");
   unlocksElem.className = "unlocks";
   unlocksElem.textContent = "Unlocks";
   infoContainerElem.appendChild(unlocksElem);

   for (let i = 0; i < tech.unlockedItems.length; i++) {
      const itemType = tech.unlockedItems[i];
      const techRequired = getTechRequiredForItem(itemType);
      if (techRequired === null || !techRequired.blacklistedTribes.includes(playerTribe.tribeType)) {
         const spanElem = document.createElement("span");
         unlocksElem.appendChild(spanElem);

         const itemImgElem = document.createElement("img");
         itemImgElem.src = getItemTypeImage(itemType);
         spanElem.appendChild(itemImgElem);

         const boldElem = document.createElement("b");
         boldElem.textContent = CLIENT_ITEM_INFO_RECORD[itemType].name;
         spanElem.appendChild(boldElem);

         if (i <= tech.unlockedItems.length - 2) {
            const textNode = document.createTextNode(", ");
            spanElem.appendChild(textNode);
         }
      }
   }

   if (tech.conflictingTechs.length > 0) {
      const conflictElem = document.createElement("p");
      conflictElem.className = "p";
      conflictElem.textContent = "Conflicts with " + getTechByID(tech.conflictingTechs[0]).name
      infoContainerElem.appendChild(conflictElem);
   }

   const requirementsContainerElem = document.createElement("div");
   requirementsContainerElem.className = "container";
   rootElem.appendChild(requirementsContainerElem);

   const listElem = document.createElement("ul");
   requirementsContainerElem.appendChild(listElem);

   for (const entry of tech.researchItemRequirements.getEntries()) {
      const itemType = entry.itemType;
      const itemAmount = entry.count;
      const itemProgress = (playerTribe.techTreeUnlockProgress[tech.id]?.itemProgress[itemType] !== undefined) ? playerTribe.techTreeUnlockProgress[tech.id]!.itemProgress[itemType] : 0;
      const hasFinished = itemProgress !== undefined ? itemProgress >= itemAmount : false;
      const canContributeItems = countItemTypesInInventory(hotbar, itemType) > 0;

      const listItemElem = document.createElement("li");
      if (hasFinished) {
         listItemElem.className = "completed";
      }
      listElem.appendChild(listItemElem);

      const itemImgContainer = document.createElement("div");
      listItemElem.appendChild(itemImgContainer);

      const itemImg = document.createElement("img");
      itemImg.className = "item-image";
      itemImg.src = getItemTypeImage(itemType);
      itemImgContainer.appendChild(itemImg);

      const itemLabel = document.createElement("span");
      itemLabel.textContent = CLIENT_ITEM_INFO_RECORD[itemType].name;
      itemImgContainer.appendChild(itemLabel);

      const itemResearchCountContainer = document.createElement("div");
      listItemElem.appendChild(itemResearchCountContainer);

      const itemResearchCountLabel = document.createElement("span");
      itemResearchCountLabel.className = "item-research-count";
      itemResearchCountLabel.textContent = itemProgress + "/" + itemAmount;
      itemResearchCountContainer.appendChild(itemResearchCountLabel);

      if (!hasFinished && canContributeItems) {
         const itemResearchStarContainer = document.createElement("div");
         itemResearchStarContainer.className = "item-research-star-container";
         listItemElem.appendChild(itemResearchStarContainer);

         const researchStarElem = document.createElement("img");
         researchStarElem.src = ResearchStar;
         itemResearchStarContainer.appendChild(researchStarElem);
      }
   }

   if (!isUnlocked && tech.researchStudyRequirements > 0) {
      const containerElem = document.createElement("div");
      containerElem.className = "container research-container";
      rootElem.appendChild(containerElem);

      const progressBarBG = document.createElement("div");
      progressBarBG.className = "study-progress-bar-bg";
      containerElem.appendChild(progressBarBG);

      const studyProgress = playerTribe.techTreeUnlockProgress[tech.id]?.studyProgress || 0;

      const progressElem = document.createElement("p");
      progressElem.className = "research-progress";
      progressElem.textContent = studyProgress + "/" + techTreeIcons.researchStudyRequirements;
      progressBarBG.appendChild(progressElem);

      const barElem = document.createElement("div");
      barElem.className = "study-progress-bar";
      barElem.style.setProperty("--study-progress", (studyProgress / tech.researchStudyRequirements) as unknown as string);
      progressBarBG.appendChild(barElem);
   }

   return rootElem;
}

export function destroyTechTooltip(): void {
   const tooltip = document.getElementById("tech-tooltip");
   if (tooltip !== null) {
      tooltip.remove();
   }
}