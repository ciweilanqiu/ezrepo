# Contract: Inbox

## Routes

| Route         | From 1024 pixels                  | Below 1024 pixels      |
| ------------- | --------------------------------- | ---------------------- |
| `/inbox`      | List with the first item selected | List only              |
| `/inbox/{id}` | List with this item selected      | Details as a full page |

View, repository, and type filters are part of the address. The sidebar shows the number of items that need a decision. Existing pages for issues and pull requests show the status and link to the inbox.

## List

- Views: **Needs decision** (`NEW`, `PLANNED`, `FAILED`), **In progress** (`APPROVED`, `IN_PROGRESS`, `IN_REVIEW`), and **Finished** (`DONE`, `REJECTED`).
- Items are grouped by repository. Groups can be collapsed and show their count. The newest change comes first.
- Every row shows type, number, title, two lines of the description without Markdown, status, and age.
- Several items can be selected to reject them together. Approval is always given per item, because the user has to see its content.

## Details

- Header with repository, number, title, status, author, age, and a link to the provider.
- For a plan, the plan comes first and the original description is collapsible. For a pull request, branches and check status come first.
- Description, labels, assignees, milestone, linked items, comments, and history follow.
- The chat reference is shown for issues with an agent task, with the notice that it is available only on the local network.

## Decisions

| Status        | Primary action                 | Other actions           |
| ------------- | ------------------------------ | ----------------------- |
| `NEW`         | Approve                        | Reject                  |
| `APPROVED`    | None                           | Withdraw                |
| `PLANNED`     | Approve plan                   | Request changes, reject |
| `IN_PROGRESS` | None                           | Withdraw                |
| `IN_REVIEW`   | Open pull request in the inbox | Request changes, reject |
| `FAILED`      | Retry                          | Reject                  |
| `REJECTED`    | Reconsider                     | None                    |

- The approval button states its effect, for example "Approve and create plan", "Approve and merge", or "Approve" when no automation is enabled.
- The request contains the fingerprint of the displayed content. If it is outdated, the server answers `409`, and the page shows the new content without a decision.
- After a decision, wide screens select the next open item, and narrow screens return to the list. A message offers to withdraw the decision until the runner starts.
- On narrow screens, the actions stay at the lower edge above the safe area. Touch targets are at least 44 by 44 pixels.

## Accessibility

- The list can be used with the keyboard. After a selection or decision, the focus moves to the heading of the details.
- Status is never shown by color alone. New text exists in every locale file.
