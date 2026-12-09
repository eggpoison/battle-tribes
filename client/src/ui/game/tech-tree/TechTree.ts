import { Tech, TechID, TECHS } from "../../../../../shared/src/techs";
import { techIsDirectlyAccessible } from "../../../game/rendering/webgl/tech-tree-rendering";
import { debugDisplayState } from "../../../ui-state/debug-display-state";
import { techTreeState } from "../../../ui-state/tech-tree-state";
import { createTechNode } from "./TechNode";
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

export function getHoveredTech(): TechID | null {
   return hoveredTech;
}

function onScroll(e: WheelEvent): void {
   if (e.deltaY > 0) {
      let newZoom = techTreeState.zoom / 1.2;
      if (newZoom < 0.25) {
         newZoom = techTreeState.zoom;
      }
      techTreeState.setZoom(newZoom);
   } else {
      let newZoom = techTreeState.zoom * 1.2;
      if (newZoom > 1) {
         newZoom = techTreeState.zoom;
      }
      techTreeState.setZoom(newZoom);
   }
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

   let x = techTreeState.x + dragX * 2 / techTreeState.zoom;
   let y = techTreeState.y + dragY * 2 / techTreeState.zoom;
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
   
   techTreeState.setX(x);
   techTreeState.setY(y);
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

   const elem = createTechTooltip(tech, techTreeState.x, techTreeState.y, techTreeState.zoom);
   rootElem.appendChild(elem);
}

const unhoverTech = (): void => {
   hoveredTech = null;

   destroyTechTooltip();
}

export function openTechTree(): void {
   document.addEventListener("wheel", onScroll);

   // Temporarily set the canvas to be above all UI elements
   document.getElementById("canvas")!.style.zIndex = "3";

   const rootElem = document.createElement("div");
   rootElem.id = "tech-tree";
   rootElem.style.setProperty("--tech-tree-zoom", techTreeState.zoom.toString());
   rootElem.onmousedown = onmousedown;
   rootElem.onmousemove = onmousemove;
   rootElem.onmouseup = onmouseup;
   
   const titleElem = document.createElement("h1");
   titleElem.textContent = "Tech Tree";

   for (const tech of TECHS) {
      if (debugDisplayState.showAllTechs || techIsDirectlyAccessible(tech)) {
         const nodeElem = createTechNode(tech, techTreeState.x, techTreeState.y, techTreeState.zoom);
         nodeElem.onmouseenter = () => hoverTech(tech, rootElem);
         nodeElem.onmouseleave = unhoverTech;
         rootElem.appendChild(nodeElem);
      }
   }

   document.body.appendChild(rootElem);
}

export function closeTechTree(): void {
   const elem = document.getElementById("tech-tree");
   if (elem === null) {
      return;
   }
   
   document.removeEventListener("wheel", onScroll);
   document.getElementById("canvas")!.style.removeProperty("z-index");
   elem.remove();
}