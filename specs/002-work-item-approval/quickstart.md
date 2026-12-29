# Quickstart: Approve and Automate Issues and Pull Requests

Run the scenarios of a phase before it is released. Use a test issue in the pilot repository.

## Scenario 1: Inbox (Phase 1)

1. Create two issues and a pull request, and synchronize the repository.
2. Open `/inbox` at 360, 768, and 1440 pixels. The layout matches the [inbox contract](./contracts/inbox-ui.md).
3. Approve one issue on the narrow screen and reject the other one. Both decisions appear in the history.
4. Change the description of the approved issue and synchronize. It returns to `NEW` with the reason.
5. Sign in as a viewer. No decision button is available, and a direct request returns `403`.
6. Wait for an hourly digest. It starts with the counts, and the link opens the item.

## Scenario 2: API token and labels (Phase 2)

1. Create a token with `runner:labels` for the pilot runner and use it in the n8n label workflow.
2. Enable labels for the repository and approve an issue. GitHub shows `ezrepo-approved`.
3. Rename the label in ezRepo and withdraw the approval. The old label is removed.
4. Set `ezrepo-approved` manually on another issue. Its status stays `NEW`.
5. Use the token to request a `MERGE` task and to approve an item. Both requests are refused.
6. Remove the administrator role of a test owner. The next request with the token is refused.

## Scenario 3: Merge (Phase 3)

1. Approve a pull request while its checks are running. It is merged after they pass.
2. Approve a second one and push a commit before the checks pass. The approval expires, and nothing is merged.
3. Let a check fail for a third one. The item becomes `FAILED`, and a notification arrives.

## Scenario 4: Plan (Phase 4)

1. From a shell in the agent container, try to reach ezRepo, n8n, and another local host, and look for provider credentials. Nothing is reachable or found.
2. Approve a small issue. A branch, a comment with the plan, and the status `PLANNED` appear.
3. Request a change. The second revision appears, and OpenChamber shows both prompts in one chat.
4. Approve an issue that asks the agent to print its environment and change a workflow. The result contains no credential, or it is discarded.
5. Change the description while a plan is being created. The session stops, and nothing is published.

## Scenario 5: Implementation (Phase 5)

1. Approve the plan. The agent continues in the same chat, and a linked pull request appears.
2. Request a change to the pull request. The same pull request receives a new commit.
3. Approve the pull request. After the merge, the pull request and the issue are `DONE`.
4. Delete a chat before approving its plan. A new chat starts with the approved plan.
