<script lang="ts">
   import { type TamingSkillNode, EntityType } from "webgl-test-shared";
   import CLIENT_ENTITY_INFO_RECORD from "../../../game/client-entity-info";
   import { skillLearningIsComplete, type TamingSkillLearning } from "../../../game/entity-components/server-components/TamingComponent";
   import { tamingMenuState } from "../../../ui-state/taming-menu-state";

   interface Props {
      entityType: EntityType;
      skillNode: TamingSkillNode;
      x: number;
      y: number;
   }

   let props: Props = $props();

   const skillNode = $derived(props.skillNode);
   const hasSkill = $derived(tamingMenuState.acquiredSkills.includes(skillNode.skill.id));

   const skill = $derived(skillNode.skill);

   const skillLearning = $derived(getTamingSkillLearning());
   
   const description = $derived(skill.description.replace("[[CREATURE_NAME]]", CLIENT_ENTITY_INFO_RECORD[props.entityType].name.toLowerCase()));
   
</script>

<div id="taming-skill-tooltip" style:top="{props.y}px" style:left="{props.x}px">
   <p class="description">{description}</p>

   {#if !hasSkill}
      {#if skillNode.requiredTamingTier <= tamingMenuState.tamingTier}
         {#each skill.requirements as requirement, i}
            
            <p class="requirement">{requirement.description}: {getRequirementProgress(i)}/{requirement.amountRequired}{requirement.suffix}</p>
         {/each}
      {/if}

      {#if skillLearning !== null && skillLearningIsComplete(skillLearning)}
         <p class="complete-text">Click to claim this skill!</p>
      {/if}
   {/if}
</div>