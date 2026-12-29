# Research: Approve and Automate Issues and Pull Requests

## R1: Source of the status

- **Decision**: ezRepo stores the status. Labels are a one-way mirror.
- **Rationale**: Everyone with triage access, and every bot with write access to issues, can set labels. A label must therefore not start an agent or a merge.
- **Alternatives considered**: Labels as the source need no new table, but offer no binding to the approved content and no reliable history in ezRepo.

## R2: Writing labels without provider writes by ezRepo

- **Decision**: The runner receives the label to set and the label to remove. Its local configuration accepts only names with an allowed prefix, `ezrepo-` by default.
- **Rationale**: This keeps the first principle of the constitution. The prefix prevents that a changed setting in ezRepo triggers workflows that react to other labels.
- **Alternatives considered**: Giving ezRepo write access would be simpler, but breaks the promise to users and puts a write credential on a public server.

## R3: Extending the runner

- **Decision**: Add a `WorkItemTask` model and separate routes. Share the lease logic with `UpdateJob`.
- **Rationale**: `UpdateJob` requires an update request, and its unique key consists of update fields. Installed n8n workflows for package updates stay unchanged.
- **Alternatives considered**: One table for all kinds needs many nullable fields and a migration of running jobs.

## R4: API tokens

- **Decision**: Add `ApiToken` with a list of permissions, optional repositories, optional expiry, and an optional runner. Routes declare the permission that they accept.
- **Rationale**: `McpAccessToken` already resolves the current rights of its owner for each request, which this design reuses. It has no permissions, and `Runner` has no owner. Neither fits as it is.
- **Alternatives considered**: Extending MCP tokens would change the meaning of issued tokens. Keeping only runner tokens does not allow users to select permissions.
- **Note**: Runner administration already needs a system administrator, so tokens with runner permissions do too. If the owner is deleted or loses this role, the runner stops. The interface states this before both actions.

## R5: Agent and chat

- **Decision**: Use one OpenCode session and one worktree per issue. Store the session reference in ezRepo and pass it to the next task. Runner configuration maps the project reference to a tool and a directory.
- **Rationale**: The [OpenCode 2 API](https://opencode.ai/v2/docs/api) offers `POST /api/session/{id}/prompt` for an existing session. The AI repair of feature 001 already uses sessions in worktrees, which appear in OpenChamber below the linked project.
- **Rationale for isolation**: The AI repair session has no shell. Planning with Spec Kit runs scripts, and an implementation has to run tests. A shell on the host would expose all files and the local network, so the server moves into a container.
- **Consequence**: OpenChamber connects to [one external OpenCode server](https://docs.openchamber.dev/opencode-server/) through `OPENCODE_HOST`. If an existing OpenChamber already uses another server, the agent container needs a second instance.
- **Still to verify before Phase 4**: A second prompt hours after the first one, permissions of an existing session, the network allowlist of the container, and links to a session. OpenChamber's documentation does not describe such links, so ezRepo shows the reference as text at first.

## R6: Publishing plans and branches

- **Decision**: The agent writes its summary to a result file. The runner commits the plan files to a branch, posts the summary as a comment on the issue, and reports the text and commit to ezRepo.
- **Rationale**: Changing the description would invalidate the approval. A comment keeps the plan at the issue if the chat is lost, and the commit identifies exactly what the user approves.
- **Branch**: `ezrepo/issue-<number>-<short id>`. GitHub offers the GraphQL mutation `createLinkedBranch` to show the branch at the issue.
- **Still to verify before Phase 4**: Whether this mutation works with a fine-grained token. If it does not, the comment links the branch.

## R7: Linking issues and pull requests

- **Decision**: The runner adds `Closes #<number>` to its pull request and reports the number to ezRepo. Only this reported link changes the status. ezRepo also reads closing keywords in other pull requests and shows them as references.
- **Rationale**: GitHub [closes the issue](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue) only when the pull request is merged into the default branch. For other target branches, ezRepo sets `DONE` after the merge itself. Anyone can mention an issue in a pull request, so a mention must not change its status.

## R8: Inbox layout

- **Decision**: Use nested routes. Wide screens show the list and the selected item. Narrow screens show the details as a separate page.
- **Rationale**: A page works with the back gesture and with links from notifications. A full-screen dialog would need a second implementation for both.

## R9: Digest counts

- **Decision**: Count the events that are part of the digest, and add the number of open decisions in the repositories of the channel.
- **Rationale**: Digests already collect all events since the previous one. The counts respect the subscriptions of the channel and need no second time window.

## R10: Comments

- **Decision**: Read comments from the provider when a user opens an item, and do not store them. GitHub is supported first. Other providers show a link.
- **Rationale**: The user needs the discussion for a decision. Storing all comments would increase every synchronization.
- **Limit**: Comments are not part of the approval and are not passed to the agent. To use information from a comment, the user adds it to the description or to a change request.
