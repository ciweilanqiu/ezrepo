# Tasks: Default Control Sizes in the Inbox

**Input**: Design documents from `/specs/004-inbox-control-sizes/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [quickstart.md](./quickstart.md)

**Tests**: The constitution requires focused tests for every behavior change. Each task contains its own code, tests, and documentation instead of separate test tasks.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel with other [P] tasks of the same phase after its listed dependencies are done.
- **[Story]**: User story from the specification.
- Each task is one commit. It is done when its acceptance line and the relevant lint, type, and test checks pass.
- Visual changes are checked in a browser in light and dark mode.

## Phase 1: Setup

No tasks. The existing components and test fixtures are sufficient.

## Phase 2: Foundational

No common blocking tasks.

## Phase 3: User Story 1 - Decide with standard buttons (Priority: P1) 🎯 MVP

**Goal**: The buttons of the details have the default size on wide screens and keep their touch targets on narrow ones.

**Independent Test**: [Quickstart](./quickstart.md), points 1 to 4 for the action row.

- [x] T001 [US1] Use the default size for the decision buttons in `apps/web/app/components/modules/inbox/decision/actions.vue` and for **Open in provider** in the action row of `apps/web/app/components/modules/inbox/details/panel.vue` unless the layout is compact, and adapt `apps/web/tests/e2e/inbox-plan.spec.ts` and `apps/web/tests/e2e/inbox-details.spec.ts`.
  - Depends on: None. Requirements: FR-001, FR-004, FR-006.
  - Acceptance: At 1440 pixels, all buttons of the row are as high as the refresh button of the page, and **Open in provider** ends at the right edge of the content. At 360 and 768 pixels, the decision buttons and both buttons of the top bar are at least 44 pixels high. An entry with three decisions has no horizontal overflow in German at 1024 pixels. The tests for the loading and disabled states pass unchanged.

**Checkpoint**: US1 is releasable.

## Phase 4: User Story 2 - Filter and select in the list with standard controls (Priority: P2)

**Goal**: The filter fields and the buttons of the list have the default size on wide screens.

**Independent Test**: [Quickstart](./quickstart.md), points 1 to 4 for the list.

- [ ] T002 [US2] Pass `compact` from `apps/web/app/pages/inbox/[[id]].vue` to `apps/web/app/components/modules/inbox/list/panel.vue` and `apps/web/app/components/modules/inbox/list/filters.vue`, use the default size for both filter fields and the four buttons unless it is set, extend `apps/web/tests/e2e/inbox.spec.ts`, and record `docs/public/screenshots/inbox.png` again.
  - Depends on: T001, because the screenshot shows both changes. Requirements: FR-002, FR-003, FR-005, FR-006.
  - Acceptance: At 1440 pixels, both fields and all four buttons are as high as the refresh button. At 360 pixels, they are as high as before. Changing the width across 1024 pixels keeps the filters and the selection. The page has no horizontal overflow at 360, 768, 1024, and 1440 pixels in English and German. The new screenshot differs from the old one only in the inbox controls.

**Checkpoint**: US2 is releasable.

## Phase 5: Polish & Cross-Cutting Concerns

- [ ] T003 Run all points of `specs/004-inbox-control-sizes/quickstart.md` and add one Changeset (`patch` for `ezrepo`) in `.changeset/` with the Changesets CLI.
  - Depends on: T001, T002. Requirements: All.
  - Acceptance: All inbox browser tests, the documentation screenshot test, lint, and type check pass. `changeset status` lists the change.

## Dependencies & Execution Order

T001 → T002 → T003. There are no parallel tasks: the stories can be implemented independently, but they share the documentation screenshot.

## Implementation Strategy

T001 is the MVP. T002 follows directly, because different sizes side by side would be noticeable. The feature precedes `005-inbox-approval-warning`, because both change `apps/web/tests/e2e/inbox-details.spec.ts`.
