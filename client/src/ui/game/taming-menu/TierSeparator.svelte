<script lang="ts">
   import { type TamingTier } from "webgl-test-shared";
   import { SKILL_TRANSFORM_SCALE_FACTOR, TAMING_TIER_ICONS } from "../../../ui-state/taming-menu-state";

   interface Props {
      readonly tamingTier: TamingTier;
   }

   let props: Props = $props();

   const y = TAMING_TIER_Y_POSITIONS[props.tamingTier];
</script>

<div class="tier-separator-container" style:top="{y * SKILL_TRANSFORM_SCALE_FACTOR}rem">
   <img class="tier-icon" src={TAMING_TIER_ICONS[props.tamingTier]} alt="" />
   <div class="tier-separator"></div>
</div>