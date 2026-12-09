import { sendAnimalStaffFollowCommandPacket } from "../../game/networking/packet-sending/packet-sending";
import { entityExists } from "../../game/world";
import { hasTamingSkill, TamingComponentArray } from "../../game/entity-components/server-components/TamingComponent";
import { RideableComponentArray } from "../../game/entity-components/server-components/RideableComponent";
import { AnimalStaffCommandType, createControlCommandParticles } from "../../game/particles";
import { GameInteractState, gameUIState } from "../../ui-state/game-ui-state";
import { setShittyCarrier } from "../../game/player-action-handling";
import { Entity } from "../../../../shared/src/entities";
import { TamingSkillID } from "../../../../shared/src/taming";
import { preventDefault } from "../../game/utils";
import { setSelectedEntity } from "../../game/entity-selection";
import { TransformComponentArray } from "../../game/entity-components/server-components/TransformComponent";
import { worldToScreenPos } from "../../game/camera";

const pressFollowOption = (entity: Entity): void => {
   sendAnimalStaffFollowCommandPacket(entity);
   createControlCommandParticles(AnimalStaffCommandType.follow);

   setSelectedEntity(null);
}

const pressMoveOption = (entity: Entity): void => {
      setShittyCarrier(entity);
      gameUIState.setGameInteractState(GameInteractState.selectMoveTargetPosition);
}

const pressCarryOption = (entity: Entity): void => {
   // @COPYNPASTE

   const rideableComponent = RideableComponentArray.getComponent(entity);

   let isCarrying = false;
   for (const carrySlot of rideableComponent.carrySlots) {
      if (entityExists(carrySlot.occupiedEntity)) {
         isCarrying = true;
         break;
      }
   }

   setShittyCarrier(entity);
   if (isCarrying) {
      gameUIState.setGameInteractState(GameInteractState.selectRiderDepositLocation);
   } else {
      gameUIState.setGameInteractState(GameInteractState.selectCarryTarget);
   }
}

function pressAttackOption(entity: Entity): void {
   setShittyCarrier(entity);
   gameUIState.setGameInteractState(GameInteractState.selectAttackTarget);
}

const entityIsCarrying = (entity: Entity): boolean => {
   const rideableComponent = RideableComponentArray.tryGetComponent(entity);
   if (rideableComponent !== null) {
      for (const carrySlot of rideableComponent.carrySlots) {
         if (entityExists(carrySlot.occupiedEntity)) {
            return true;
         }
      }
   }
   return false;
}

interface CommandInfo {
   readonly skillID: TamingSkillID;
   readonly className: string;
   readonly onClick: (entity: Entity) => void;
}

const COMMAND_SKILL_INFOS: readonly CommandInfo[] = [
   {
      skillID: TamingSkillID.follow,
      className: "follow",
      onClick: pressFollowOption
   },
   {
      skillID: TamingSkillID.move,
      className: "move",
      onClick: pressMoveOption
   },
   {
      skillID: TamingSkillID.carry,
      className: "carry",
      onClick: pressCarryOption
   },
   {
      skillID: TamingSkillID.attack,
      className: "attack",
      onClick: pressAttackOption
   }
];

export function createAnimalStaffOptions(entity: Entity): void {
   const tamingComponent = TamingComponentArray.getComponent(entity);

   // @Copynpaste
   const transformComponent = TransformComponentArray.getComponent(entity);
   const hitbox = transformComponent.hitboxes[0];
   const screenPos = worldToScreenPos(hitbox.box.posX, hitbox.box.posY);
   
   const rootElem = document.createElement("div");
   rootElem.id = "animal-staff-options";
   rootElem.style.setProperty("--x", screenPos.x + "px");
   rootElem.style.setProperty("--y", screenPos.y + "px");
   rootElem.oncontextmenu = preventDefault;

   for (const skillInfo of COMMAND_SKILL_INFOS) {
      if (hasTamingSkill(tamingComponent, skillInfo.skillID)) {
         const commandOptionElem = document.createElement("div");
         commandOptionElem.className = "option " + skillInfo.className;
         commandOptionElem.onclick = () => skillInfo.onClick(entity);
         rootElem.appendChild(commandOptionElem);

         switch (skillInfo.skillID) {
            case TamingSkillID.follow: {
               if (tamingComponent.isFollowing) {
                  commandOptionElem.classList.add("active");
               }
               break;
            }
            case TamingSkillID.carry: {
               if (entityIsCarrying(entity)) {
                  commandOptionElem.classList.add("active");
               }
               break;
            }
         }
      }
   }

   document.body.appendChild(rootElem);
}

export function destroyAnimalStaffOptions(): void {
   document.getElementById("animal-staff-options")!.remove();
}