# Implementation Plan: Warning Color for a Blocked Approval

**Branch**: `claude/adoring-clarke-jdh6va` | **Date**: 2026-12-30 | **Spec**: [spec.md](./spec.md)

## Summary

The alert **Approval is not possible yet** changes from neutral to the existing warning style of the details, see [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript on Node.js 26 with the workspace's pinned versions

**Primary Dependencies**: Nuxt 4, Nuxt UI 4.12. No new dependency

**Storage**: N/A

**Testing**: Playwright with mocked API responses, ESLint, `nuxt typecheck`

**Target Platform**: Current browsers on phones and computers

**Project Type**: Web application, only `apps/web` changes

**Performance Goals**: N/A

**Constraints**: Same style as the other warning alerts

**Scale/Scope**: 1 Vue file, 1 test file

## Constitution Check

| Principle                      | Before research | After design                                                   |
| ------------------------------ | --------------- | -------------------------------------------------------------- |
| I. Read-Only Provider Access   | Pass            | Pass. No provider calls                                        |
| II. Authorization in the Query | Pass            | Pass. No data access changes                                   |
| III. Secrets Stay Secret       | Pass            | Pass. Not affected                                             |
| IV. Idempotent Background Work | Pass            | Pass. Not affected                                             |
| V. Tested, Explicit Contracts  | Pass            | Pass. A browser test checks the style, screenshots are checked |

## Changes

| File                                                     | Change                                                                                      |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `app/components/modules/inbox/details/approval-note.vue` | `color="warning"` and `icon="i-lucide-triangle-alert"` for the blocked approval             |
| `tests/e2e/inbox-details.spec.ts`                        | Adds `NO_PROJECT`, checks the warning style, and records screenshots in light and dark mode |

Paths are relative to `apps/web`. No text changes, so the locale files stay unchanged. The documentation has no screenshot of this alert.

## Project Structure

### Documentation (this feature)

```text
specs/005-inbox-approval-warning/
├── checklists/requirements.md
├── plan.md
├── quickstart.md
├── research.md
├── spec.md
└── tasks.md             # Created by /speckit-tasks after approval
```

There is no data model and no new contract.

**Structure Decision**: The change stays in the existing component.

## Delivery

One increment with its test, followed by its own Changeset (`patch` for `ezrepo`).

## Risks

- The text has a low contrast in light mode, like all warning alerts of the application. See R2 in [research.md](./research.md).
