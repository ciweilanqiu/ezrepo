# Feature Specification: Default Control Sizes in the Inbox

**Feature Branch**: `claude/adoring-clarke-jdh6va`

**Created**: 2026-12-30

**Status**: Draft

**Input**: [Issue #302](https://github.com/tobiaswaelde/ezrepo/issues/302): "Use the default Nuxt UI size for buttons and filters in the inbox"

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Decide with standard buttons (Priority: P1)

A user reads an entry on a computer. The decision buttons and **Open in provider** look like the buttons on every other page.

**Why this priority**: These buttons are the largest deviation and the reason for the request.

**Independent Test**: Open an entry on a wide screen and compare the buttons with the refresh button of the page.

**Acceptance Scenarios**:

1. **Given** an entry with several possible decisions on a wide screen, **When** it is shown, **Then** all buttons of the action row have the default size and the same height, and **Open in provider** is on the right.
2. **Given** a decision that is being saved, **When** the user looks at the action row, **Then** its button shows the loading state and the others are disabled, as before.
3. **Given** the same entry on a narrow screen, **When** it is shown, **Then** the decision buttons and the buttons of the top bar have touch targets of at least 44 by 44 pixels.

---

### User Story 2 - Filter and select in the list with standard controls (Priority: P2)

A user filters the list or selects entries on a computer. The filter fields and buttons match the other pages.

**Why this priority**: The list is next to the details, so different sizes would be noticeable once the details are changed.

**Independent Test**: Use the filters, select entries, and load more entries on a wide and a narrow screen.

**Acceptance Scenarios**:

1. **Given** the inbox on a wide screen, **When** the user filters, selects entries, clears an empty filter, or loads more entries, **Then** both filter fields and all four buttons have the default size.
2. **Given** the inbox on a narrow screen, **When** the user does the same, **Then** these controls are as large as before.

### Edge Cases

- The window crosses the boundary between the wide and the narrow layout: the controls change their size with the layout and keep the filters and the selection.
- Three decisions and long German labels: the action row wraps and does not overflow the page.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: In the wide layout, all decision buttons and **Open in provider** MUST have the default size, without their own height or padding.
- **FR-002**: In the wide layout, the filter fields for the type and the repository MUST have the default size.
- **FR-003**: In the wide layout, the buttons to clear the selection, reject the selection, clear the filters, and load more MUST have the default size.
- **FR-004**: In the narrow layout, the buttons of the details MUST keep touch targets of at least 44 by 44 pixels.
- **FR-005**: In the narrow layout, the controls of the list MUST NOT become smaller.
- **FR-006**: Colors, variants, icons, labels, order, and the loading and disabled states MUST NOT change.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: From 1024 pixels, all controls in scope are exactly as high as the controls of the same type with the default size on other pages.
- **SC-002**: Below 1024 pixels, no control in scope is smaller than before.
- **SC-003**: The page has no horizontal overflow at 360, 768, 1024, and 1440 pixels in English and German.

## Assumptions

- The wide layout starts at 1024 pixels, as before. A tablet at or above this width gets the default size.
- "Default" refers to the size. Colors and variants keep expressing the importance of an action.
- Not in scope: view tabs, repository group headings, the dialog for requesting changes, and the buttons in the plan, the comments, the chat reference, and the notice about a package update.
