/** Counter that a navigation entry shows next to its label. */
export interface NavigationBadge {
  color: 'error' | 'warning';
  label: number;
  variant: 'soft';
}

/**
 * Combine the counters of the subpages of a navigation group.
 *
 * @param badges - Counters of the subpages. Subpages without entries have none.
 * @returns The sum in the most severe color, or nothing if no subpage has entries.
 */
export function combineBadges(badges: (NavigationBadge | undefined)[]): NavigationBadge | undefined {
  const visible = badges.filter((badge) => badge !== undefined);
  if (visible.length === 0) return undefined;
  return {
    color: visible.some(({ color }) => color === 'error') ? 'error' : 'warning',
    label: visible.reduce((sum, { label }) => sum + label, 0),
    variant: 'soft',
  };
}
