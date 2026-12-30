# Feature Specification: Warning Color for a Blocked Approval

**Feature Branch**: `claude/adoring-clarke-jdh6va`

**Created**: 2026-12-30

**Status**: Draft

**Input**: [Issue #303](https://github.com/tobiaswaelde/ezrepo/issues/303): "Show the alert "Approval is not possible yet" in the warning color"

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Notice why an approval is blocked (Priority: P1)

A user opens an entry that cannot be approved yet. The alert with the reason stands out as a warning instead of looking like a general note.

**Why this priority**: It is the only change of this feature.

**Independent Test**: Open an entry with each reason and check the color, the icon, and the text of the alert.

**Acceptance Scenarios**:

1. **Given** a pull request without known checks, **When** the user opens it, **Then** the alert **Approval is not possible yet** has the warning color and the warning icon.
2. **Given** a draft or an issue without a configured project, **When** the user opens it, **Then** the alert looks the same and names its own reason.
3. **Given** an entry whose last step failed and that is also blocked, **When** the user opens it, **Then** the failure has the error color and the blocked approval has the warning color.
4. **Given** an entry that can be approved, **When** the user opens it, **Then** no warning is shown.

### Edge Cases

- The color is not the only signal: the icon, the title, and the reason carry the same meaning.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The alert MUST use the warning color for every reason that blocks an approval.
- **FR-002**: The alert MUST use the same icon as the other warning in the details.
- **FR-003**: The title, the reasons, and the conditions for showing the alert MUST NOT change.
- **FR-004**: The alert for a failed step MUST keep the error color.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: All three reasons show the same warning style in light and dark mode.
- **SC-002**: The alert looks the same as the existing warning about changed content in the details.

## Assumptions

- The alert follows the existing warning style of the application. Changing that style for all pages is not in scope.
