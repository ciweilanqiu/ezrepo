# Research: Warning Color for a Blocked Approval

## R1: Style of the alert

- **Decision**: `color="warning"` with `variant="subtle"` and `i-lucide-triangle-alert`.
- **Rationale**: The warning about changed content in `details/panel.vue` uses exactly this combination.
- **Alternatives considered**: `soft` or `solid` would add a second warning style to the same view.

## R2: Contrast in light mode

- **Finding**: `subtle` uses the warning color for the text too. The theme sets it to yellow. In light mode, `yellow-500` on its light background has a contrast of roughly 2:1 (estimated from the palette), below the 4.5:1 of WCAG 2.2, 1.4.3. All existing warning alerts have this problem. Dark mode is not affected.
- **Decision**: Follow the existing style. Fixing the contrast belongs in one change for all warning alerts, not in this alert alone.
- **Alternatives considered**: Neutral text in this alert only would be readable, but would make it differ from the other warnings.

## R3: Tests

- `inbox-details.spec.ts` covers the texts for `DRAFT` and `NO_CHECKS`. `NO_PROJECT` is missing there and is added.
- The color is checked by comparing the computed style with the alert of a failed step, plus screenshots in both modes.
