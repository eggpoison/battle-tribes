import { Settings } from "../../../../../shared/src/settings";
import { Tech, TechID, TECHS } from "../../../../../shared/src/techs";
import { techIsDirectlyAccessible } from "../../../game/rendering/webgl/tech-tree-rendering";
import { ExtendedTribe } from "../../../game/tribes";
import { debugDisplayState } from "../../../ui-state/debug-display-state";
import { createTechNode, updateTechNodeTransform } from "./TechNode";
import { createTechTooltip, destroyTechTooltip } from "./TechTooltip";

const boundsScale = 16;

let minX = 0;
let maxX = 0;
let minY = 0;
let maxY = 0;
for (let i = 0; i < TECHS.length; i++) {
   const tech = TECHS[i];
   if (tech.positionX < minX) {
      minX = tech.positionX;
   }
   if (tech.positionX > maxX) {
      maxX = tech.positionX;
   }
   if (tech.positionY < minY) {
      minY = tech.positionY;
   }
   if (tech.positionY > maxY) {
      maxY = tech.positionY;
   }
}
minX *= boundsScale;
maxX *= boundsScale;
minY *= boundsScale;
maxY *= boundsScale;

let isDragging = false;
let hoveredTech: TechID | null = null;

let lastDragX = 0;
let lastDragY = 0;

let posX = 0;
let posY = 0;
let zoom = 1;

const unlockedTechs: Tech[] = [];
let selectedTech: Tech | null = null;
let selectedTechStudyProgress = 0;

const refreshTechNodeTransforms = (): void => {
   const rootElem = document.getElementById("tech-tree")!;
   for (let i = 0; i < TECHS.length; i++) {
      const tech = TECHS[i];
      if (debugDisplayState.showAllTechs || techIsDirectlyAccessible(tech)) {
         const nodeElem = rootElem.children[i] as HTMLElement;
         // Don't process stuff like the tooltip
         if (!nodeElem.classList.contains("tech")) {
            updateTechNodeTransform(nodeElem, tech, posX, posY, zoom);
         }
      }
   }
}

export function getHoveredTech(): TechID | null {
   return hoveredTech;
}

export function getTechTreePosX(): number {
   return posX;
}

export function getTechTreePosY(): number {
   return posY;
}

export function getTechTreeZoom(): number {
   return zoom;
}

export function moveTechTree(movX: number, movY: number): void {
   const MOVE_SPEED = 200;
   
   // @BUG: won't move every frame.
   posX += movX * MOVE_SPEED / Settings.TICK_RATE;
   posY += movY * MOVE_SPEED / Settings.TICK_RATE;
   refreshTechNodeTransforms();
}

function onScroll(e: WheelEvent): void {
   if (e.deltaY > 0) {
      let newZoom = zoom / 1.2;
      if (newZoom < 0.25) {
         newZoom = zoom;
      }
      zoom = newZoom;
   } else {
      let newZoom = zoom * 1.2;
      if (newZoom > 1) {
         newZoom = zoom;
      }
      zoom = newZoom;
   }
   
   refreshTechNodeTransforms();
}

const onmousemove = (e: MouseEvent): void => {
   isDragging = true;
   lastDragX = e.clientX;
   lastDragY = e.clientY;
}

const onmousedown = (e: MouseEvent): void => {
   if (!isDragging) {
      return;
   }
   const dragX = e.clientX - lastDragX;
   const dragY = e.clientY - lastDragY;

   lastDragX = e.clientX;
   lastDragY = e.clientY;

   let x = posX + dragX * 2 / zoom;
   let y = posY + dragY * 2 / zoom;
   if (x < minX) {
      x = minX;
   } else if (x > maxX) {
      x = maxX;
   }
   if (y < minY) {
      y = minY;
   } else if (y > maxY) {
      y = maxY;
   }
   
   posX = x;
   posY = y;
   refreshTechNodeTransforms();
}

const onmouseup = (): void => {
   isDragging = false;
}

const hoverTech = (tech: Tech, rootElem: HTMLElement): void => {
   // If there is already a tech tooltip for some reason, destroy it...
   if (hoveredTech !== null) {
      destroyTechTooltip();
   }
   
   hoveredTech = tech.id;

   const elem = createTechTooltip(tech, posX, posY, zoom);
   rootElem.appendChild(elem);
}

const unhoverTech = (): void => {
   hoveredTech = null;

   destroyTechTooltip();
}

export function createTechTree(): void {
   document.addEventListener("wheel", onScroll);

   // Temporarily set the canvas to be above all UI elements
   document.getElementById("canvas")!.style.zIndex = "3";

   const rootElem = document.createElement("div");
   rootElem.id = "tech-tree";
   rootElem.style.setProperty("--tech-tree-zoom", zoom.toString());
   rootElem.onmousedown = onmousedown;
   rootElem.onmousemove = onmousemove;
   rootElem.onmouseup = onmouseup;
   
   const titleElem = document.createElement("h1");
   titleElem.textContent = "Tech Tree";

   for (const tech of TECHS) {
      if (debugDisplayState.showAllTechs || techIsDirectlyAccessible(tech)) {
         const nodeElem = createTechNode(tech, posX, posY, zoom);
         nodeElem.onmouseenter = () => hoverTech(tech, rootElem);
         nodeElem.onmouseleave = unhoverTech;
         rootElem.appendChild(nodeElem);
      }
   }

   document.body.appendChild(rootElem);
}

export function destroyTechTree(): void {
   const elem = document.getElementById("tech-tree");
   if (elem === null) {
      return;
   }
   
   document.removeEventListener("wheel", onScroll);
   document.getElementById("canvas")!.style.removeProperty("z-index");
   elem.remove();
}

export function updateTechTreeTribeUnlockedTechs(tribe: Readonly<ExtendedTribe>): void {
   const newUnlockedTechs = tribe.unlockedTechs;
   
   // Remove old
   for (let i = 0; i < unlockedTechs.length; i++) {
      const tech = unlockedTechs[i];
      if (!newUnlockedTechs.includes(tech)) {
         unlockedTechs.splice(i, 1);
         i--;
      }
   }

   // Add new
   for (const tech of newUnlockedTechs) {
      if (!unlockedTechs.includes(tech)) {
         unlockedTechs.push(tech);
      }
   }

   selectedTech = tribe.selectedTech;

   if (tribe.selectedTech !== null) {
      selectedTechStudyProgress = (tribe.techTreeUnlockProgress[tribe.selectedTech.id]?.studyProgress || 0);
   }
}