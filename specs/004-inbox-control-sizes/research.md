# Research: Default Control Sizes in the Inbox

## R1: Size per layout

- **Decision**: Set `size` from the existing `compact` state. Wide: `undefined`, so Nuxt UI uses its own default. Narrow: `lg`, as before.
- **Rationale**: The page already decides about the layout with one media query and passes `compact` to the details. A changed default in Nuxt UI or in `app.config.ts` applies automatically.
- **Alternatives considered**: `size="md"` repeats the default. Responsive utility classes would again override the padding and height of Nuxt UI. Default size everywhere violates the contract of `002-work-item-approval` for touch targets.

## R2: State for the list

- **Decision**: The list panel gets a `compact` prop from the page and passes it to the filters.
- **Rationale**: Same pattern as in the details panel, and one source for the boundary.
- **Alternatives considered**: A media query in each component repeats the boundary of 1024 pixels.

## R3: Heights

- **Finding**: In Nuxt UI 4.12, the default size `md` uses `px-2.5 py-1.5 text-sm`, and `lg` uses `px-3 py-2 text-sm`. The buttons are 32 and 36 pixels high with the current theme. The details additionally force 44 pixels.
- **Decision**: Tests compare the height with the refresh button of the page, which has the default size, instead of a fixed number.

## R4: Existing tests

- `inbox-plan.spec.ts` requires 44 pixels at 360 and at 1440 pixels. The check stays for 360 and becomes a check of the default size at 1440.
- `inbox-details.spec.ts` requires 44 pixels at 360 and 768 pixels. It stays unchanged.
- `docs/public/screenshots/inbox.png` shows the changed controls and must be recorded again with `DOCS_SCREENSHOTS`.
