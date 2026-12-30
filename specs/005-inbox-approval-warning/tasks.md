# Tasks: Warning Color for a Blocked Approval

**Input**: Design documents from `/specs/005-inbox-approval-warning/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [quickstart.md](./quickstart.md)

**Tests**: The constitution requires focused tests for every behavior change. The task contains its own code and tests.

## Format: `[ID] [P?] [Story] Description`

- **[Story]**: User story from the specification.
- Each task is one commit. It is done when its acceptance line and the relevant lint, type, and test checks pass.

## Phase 1: Setup

No tasks.

## Phase 2: Foundational

No common blocking tasks.

## Phase 3: User Story 1 - Notice why an approval is blocked (Priority: P1) 🎯 MVP

**Goal**: A blocked approval looks like a warning.

**Independent Test**: [Quickstart](./quickstart.md).

- [ ] T001 [US1] Use the warning color and `i-lucide-triangle-alert` for the blocked approval in `apps/web/app/components/modules/inbox/details/approval-note.vue`, and extend `apps/web/tests/e2e/inbox-details.spec.ts`.
  - Depends on: `004-inbox-control-sizes` is complete, because both change the same test file. Requirements: FR-001, FR-002, FR-003, FR-004.
  - Acceptance: Tests cover `DRAFT`, `NO_CHECKS`, and `NO_PROJECT` with their texts and the same color as the warning about changed content. An entry that failed and is blocked shows two alerts with different colors. An entry that can be approved shows no warning. Screenshots in light and dark mode are checked.

**Checkpoint**: The feature is releasable.

## Phase 4: Polish & Cross-Cutting Concerns

- [ ] T002 Run all points of `specs/005-inbox-approval-warning/quickstart.md` and add one Changeset (`patch` for `ezrepo`) in `.changeset/` with the Changesets CLI.
  - Depends on: T001. Requirements: All.
  - Acceptance: The browser tests, lint, and type check pass. `changeset status` lists the change.

## Dependencies & Execution Order

T001 → T002. There are no parallel tasks.

## Implementation Strategy

One increment that is complete with T001.
