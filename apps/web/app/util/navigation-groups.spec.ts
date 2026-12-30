import { describe, expect, it } from 'vitest';

import { combineBadges, type NavigationBadge } from './navigation-groups';

/** Create a counter with the fixed appearance of the navigation. */
function createBadge(color: NavigationBadge['color'], label: number): NavigationBadge {
  return { color, label, variant: 'soft' };
}

describe('combineBadges', () => {
  it('returns nothing without counters', () => {
    expect(combineBadges([])).toBeUndefined();
    expect(combineBadges([undefined, undefined])).toBeUndefined();
  });

  it('adds the counters and uses the most severe color', () => {
    expect(combineBadges([undefined, createBadge('warning', 2), createBadge('error', 3)])).toEqual(
      createBadge('error', 5),
    );
    expect(combineBadges([createBadge('warning', 2), undefined])).toEqual(createBadge('warning', 2));
  });
});
