# Implementation Plan: Default Control Sizes in the Inbox

**Branch**: `claude/adoring-clarke-jdh6va` | **Date**: 2026-12-30 | **Spec**: [spec.md](./spec.md)

## Summary

In the wide layout, the decision buttons, **Open in provider**, the filter fields, and the buttons of the list use the default size of Nuxt UI. The narrow layout keeps its larger touch targets. The existing `compact` state decides, see [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript on Node.js 26 with the workspace's pinned versions

**Primary Dependencies**: Nuxt 4, Nuxt UI 4.12. No new dependency

**Storage**: N/A

**Testing**: Playwright with mocked API responses, ESLint, `nuxt typecheck`

**Target Platform**: Current browsers on phones and computers

**Project Type**: Web application, only `apps/web` changes

**Performance Goals**: N/A

**Constraints**: Touch targets of 44 by 44 pixels in the details below 1024 pixels

**Scale/Scope**: 5 Vue files, 3 test files, 1 screenshot of the documentation

## Constitution Check

| Principle                      | Before research | After design                                             |
| ------------------------------ | --------------- | -------------------------------------------------------- |
| I. Read-Only Provider Access   | Pass            | Pass. No provider calls                                  |
| II. Authorization in the Query | Pass            | Pass. No data access changes                             |
| III. Secrets Stay Secret       | Pass            | Pass. Not affected                                       |
| IV. Idempotent Background Work | Pass            | Pass. Not affected                                       |
| V. Tested, Explicit Contracts  | Pass            | Pass. Browser tests check sizes, screenshots are checked |

## Changes

| File                                                    | Change                                                                                                          |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `app/components/modules/inbox/decision/actions.vue`     | `size="lg"` and `min-h-11 justify-center px-4` only if `compact`                                                |
| `app/components/modules/inbox/details/panel.vue`        | **Open in provider** in the action row without `size` and `min-h-11`. `ml-auto` stays. The top bar is unchanged |
| `app/pages/inbox/[[id]].vue`                            | Passes `:compact="!wide"` to the list                                                                           |
| `app/components/modules/inbox/list/panel.vue`           | New prop `compact`, `lg` only if `compact` for the four buttons, passes the prop to the filters                 |
| `app/components/modules/inbox/list/filters.vue`         | New prop `compact`, `lg` only if `compact` for both select fields                                               |
| `tests/e2e/inbox-details.spec.ts`, `inbox-plan.spec.ts` | Default size and equal height in the wide layout, 44 pixels in the narrow layout                                |
| `tests/e2e/inbox.spec.ts`                               | Size of the filter fields and the four buttons in both layouts                                                  |
| `docs/public/screenshots/inbox.png` (repository root)   | Recorded again                                                                                                  |

Paths are relative to `apps/web` unless noted. No text changes, so the locale files stay unchanged.

## Project Structure

### Documentation (this feature)

```text
specs/004-inbox-control-sizes/
├── checklists/requirements.md
├── plan.md
├── quickstart.md
├── research.md
├── spec.md
└── tasks.md             # Created by /speckit-tasks after approval
```

There is no data model and no new contract. The touch targets in the [inbox contract](../002-work-item-approval/contracts/inbox-ui.md) stay valid.

**Structure Decision**: The change stays in the existing inbox components of `apps/web`.

## Delivery

Two increments, each with its tests: first the details, then the list with the new documentation screenshot. One Changeset (`patch` for `ezrepo`) follows after both.

## Risks

- A tablet with at least 1024 pixels gets targets of 32 pixels. This is the same size as on all other pages.
