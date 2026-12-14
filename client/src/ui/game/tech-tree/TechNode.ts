import { sendForceUnlockTechPacket, sendSelectTechPacket, sendUnlockTechPacket } from "../../../game/networking/packet-sending/packet-sending";
import { playHeadSound } from "../../../game/sound";
import { playerTribe } from "../../../game/tribes";
import { InventoryComponentArray, getInventory } from "../../../game/entity-components/server-components/InventoryComponent";
import { playerInstance } from "../../../game/player";
import { createTechTreeItem } from "../../../game/rendering/webgl/tech-tree-item-rendering";
import { InventoryName } from "../../../../../shared/src/items/items";
import { ItemTally2, tallyInventoryItems } from "../../../../../shared/src/items/ItemTally";
import { Tech, TechID } from "../../../../../shared/src/techs";
import { Point, randFloat, randAngle } from "../../../../../shared/src/utils";

const techTreeIcons = import.meta.glob("/src/images/tech-tree/**/*", { eager: true, query: "?url", import: "default" });

const selectTech = (techID: TechID): void => {
   sendSelectTechPacket(techID);
}
   
const researchTech = (tech: Tech): void => {
   if (!playerTribe.unlockedTechs.includes(tech)) {
      sendUnlockTechPacket(tech.id);
   }
}

const techIsUnlocked = (tech: Tech): boolean => {
   return playerTribe.unlockedTechs.includes(tech);
}

/** Gets a tally of all the items which we predict will be researched when clicking */
const getResearchedItems = (techInfo: Tech): ItemTally2 => {
   if (playerInstance === null) {
      return new ItemTally2();
   }
   
   const inventoryComponent = InventoryComponentArray.getComponent(playerInstance);
   
   const hotbar = getInventory(inventoryComponent, InventoryName.hotbar)!;
   
   const availableItemsTally = new ItemTally2();
   tallyInventoryItems(availableItemsTally, hotbar);
   
   const researchTally = new ItemTally2();
   for (const entry of techInfo.researchItemRequirements.getEntries()) {
      const researchItemType = entry.itemType;

      const availableCount = availableItemsTally.getItemCount(researchItemType);
      researchTally.addItem(researchItemType, availableCount);
      
      const itemProgress = playerTribe.techTreeUnlockProgress[techInfo.id]?.itemProgress[researchItemType] || 0;
      researchTally.restrictItemCount(researchItemType, entry.count - itemProgress);
   }

   return researchTally;
}

const addResearchedItems = (techInfo: Tech, researchTally: ItemTally2): void => {
   const entries = researchTally.getEntries();
   for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];

      for (let i = 0; i < entry.count; i++) {
         // @Speed
         const position = new Point(techInfo.positionX, techInfo.positionY).offset(randFloat(0, 3.5), randAngle());
         createTechTreeItem(entry.itemType, position);
      }
   }
}

const onclick = (e: MouseEvent, tech: Tech): void => {
   if (e.shiftKey) {
      sendForceUnlockTechPacket(tech.id);
   } else if (!techIsUnlocked(tech)) {
      researchTech(tech);

      const itemTally = getResearchedItems(tech);
      addResearchedItems(tech, itemTally);
      
      // @Incomplete: This sounds like an error sound when it's not...
      // @Incomplete @Bug: will decrease in loudness as the sound plays: - attach to camera so it doesn't decrease in loudness. or make 'global sounds'
      playHeadSound("item-research.mp3", 0.4, 1);
   }
}

export function updateTechNodeTransform(node: HTMLElement, tech: Tech, x: number, y: number, zoom: number): void {
   node.style.left = `calc(50% + (${tech.positionX}rem + ${x}px) * ${zoom})`;
   node.style.top = `calc(50% + (${-tech.positionY}rem + ${y}px) * ${zoom})`;
   node.style.setProperty("--tech-tree-zoom", zoom.toString());
}

export function createTechNode(tech: Tech, x: number, y: number, zoom: number): HTMLElement {
   const isSelected = playerTribe.selectedTech === tech;

   const elem = document.createElement("div");
   elem.className = "tech";
   if (techIsUnlocked(tech)) {
      elem.classList.add("unlocked");
   }
   if (isSelected) {
      elem.classList.add("selected");
   }
   updateTechNodeTransform(elem, tech, x, y, zoom);
   // @Cleanup is there some actual impact of doing these extra squiggly brackets?
   elem.onclick = e => { onclick(e, tech) };
   elem.oncontextmenu = e => {
      // Select the tech on right click
      if (techIsUnlocked(tech) && tech.researchStudyRequirements > 0) {
         selectTech(tech.id)
         e.preventDefault();
      }
   };;

   const iconWrapperElem = document.createElement("div");
   iconWrapperElem.className = "icon-wrapper";
   elem.appendChild(iconWrapperElem);

   const iconImg = document.createElement("img");
   iconImg.className="icon"
   iconImg.src = techTreeIcons["/src/images/tech-tree/" + tech.iconSrc] as string;
   iconImg.draggable = false;
   iconWrapperElem.appendChild(iconImg);

   return elem;
}