import { ServerComponentType } from "../../../shared/dist/components.js";
import { Entity } from "../../../shared/dist/entities.js";
import { AttackEffectiveness } from "../../../shared/dist/entity-damage-types.js";
import { Settings } from "../../../shared/dist/settings.js";
import { ComponentArray } from "./ComponentArray.js";
import { damageEntity } from "./HealthComponent.js";
import { getRandomPositionInBox, TransformComponentArray } from "./TransformComponent.js";

/** Interval between damage ticks */
const DAMAGE_TICK_INTERVAL_TICKS = 2 * Settings.TICK_RATE;

export class HungerComponent {
   /** Units of energy that the creature can store */
   public readonly energyCapacity: number;
   /** Number of energy units expended by the creature per second */
   public readonly metabolism: number;

   public energy: number;

   public damageTickTimer = 0;
   public readonly hungerDamage: number;
   
   constructor(energyCapacity: number, metabolism: number, hungerDamage: number) {
      this.energyCapacity = energyCapacity;
      this.energy = energyCapacity;
      this.metabolism = metabolism;
      this.hungerDamage = hungerDamage;
   }
}

export const HungerComponentArray = new ComponentArray<HungerComponent>(ServerComponentType.hunger, true, getDataLength, addDataToPacket);
HungerComponentArray.onTick = {
   tickInterval: 1,
   func: onTick
};

function onTick(entity: Entity): void {
   // @SQUEAM
   if(1+1===2)return;
   const hungerComponent = HungerComponentArray.getComponent(entity);
   hungerComponent.energy -= hungerComponent.metabolism * Settings.DT_S;
   if (hungerComponent.energy < 0) {
      hungerComponent.energy = 0;
      if (hungerComponent.damageTickTimer === 0) {
         hungerComponent.damageTickTimer = DAMAGE_TICK_INTERVAL_TICKS;

         const transformComponent = TransformComponentArray.getComponent(entity);
         // @Hack
         const hitbox = transformComponent.hitboxes[0];
         damageEntity(hitbox, null, hungerComponent.hungerDamage, 0, AttackEffectiveness.effective, getRandomPositionInBox(hitbox.box), 0);
      } else {
         hungerComponent.damageTickTimer--;
      }
   } else {
      hungerComponent.damageTickTimer = DAMAGE_TICK_INTERVAL_TICKS;
   }
}

function getDataLength(): number {
   return 0;
}

function addDataToPacket(): void {}

/** Returns how full an entity is as a proportion of their energy capacity */
export function getEntityFullness(entity: Entity): number {
   if (!HungerComponentArray.hasComponent(entity)) {
      throw new Error();
   }

   const hungerComponent = HungerComponentArray.getComponent(entity);
   return hungerComponent.energy / hungerComponent.energyCapacity;
}

export function addHungerEnergy(entity: Entity, energy: number): void {
   if (!HungerComponentArray.hasComponent(entity)) {
      throw new Error();
   }

   const hungerComponent = HungerComponentArray.getComponent(entity);
   hungerComponent.energy += energy;
   if (hungerComponent.energy > hungerComponent.energyCapacity) {
      hungerComponent.energy = hungerComponent.energyCapacity;
   }
}