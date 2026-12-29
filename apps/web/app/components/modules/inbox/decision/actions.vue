<template>
  <div v-if="decisions.length > 0" class="flex gap-2" :class="{ 'flex-wrap': compact }">
    <UButton
      v-for="kind in ordered"
      :key="kind"
      class="min-h-11 justify-center px-4"
      size="lg"
      :class="getWidth(kind)"
      :color="presentation[kind].color"
      :disabled="deciding !== null && deciding !== kind"
      :icon="presentation[kind].icon"
      :label="$t(`inbox.actions.${kind === 'APPROVE' && effect ? `APPROVE_AND_${effect}` : kind}`)"
      :loading="deciding === kind"
      :variant="presentation[kind].variant"
      @click="emit('decide', kind)"
    />
  </div>
</template>

<script setup lang="ts">
import type { ButtonProps } from '#ui/types';

import type { WorkItemDecisionKind } from '~/types/api/resources';

const props = defineProps<{
  /** Fills the action bar of a phone, with the primary action on the right. */
  compact?: boolean;
  deciding: WorkItemDecisionKind | null;
  decisions: WorkItemDecisionKind[];
  /** Automation that an approval starts. */
  effect: 'MERGE' | 'PLAN' | null;
}>();
const emit = defineEmits<{ decide: [kind: WorkItemDecisionKind] }>();

const presentation: Record<WorkItemDecisionKind, Pick<ButtonProps, 'color' | 'icon' | 'variant'>> = {
  APPROVE: { color: 'primary', icon: 'i-lucide-check', variant: 'solid' },
  APPROVE_PLAN: { color: 'primary', icon: 'i-lucide-check', variant: 'solid' },
  RECONSIDER: { color: 'primary', icon: 'i-lucide-rotate-ccw', variant: 'solid' },
  REJECT: { color: 'neutral', icon: 'i-lucide-x', variant: 'outline' },
  REQUEST_CHANGES: { color: 'neutral', icon: 'i-lucide-message-square-reply', variant: 'outline' },
  RETRY: { color: 'primary', icon: 'i-lucide-rotate-cw', variant: 'solid' },
  WITHDRAW: { color: 'neutral', icon: 'i-lucide-undo-2', variant: 'outline' },
};
const priority: WorkItemDecisionKind[] = [
  'APPROVE',
  'APPROVE_PLAN',
  'RETRY',
  'RECONSIDER',
  'WITHDRAW',
  'REQUEST_CHANGES',
  'REJECT',
];
const ordered = computed(() => {
  const decisions = priority.filter((kind) => props.decisions.includes(kind));
  return props.compact ? decisions.reverse() : decisions;
});

/** Three actions need two rows on a phone, with the primary action in its own row. */
function getWidth(kind: WorkItemDecisionKind): string | undefined {
  if (!props.compact) return undefined;
  if (props.decisions.length < 3) return kind === ordered.value.at(-1) ? 'flex-1' : undefined;
  return kind === ordered.value.at(-1) ? 'basis-full' : 'flex-1';
}
</script>
