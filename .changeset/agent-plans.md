---
'ezrepo': minor
---

Let an agent plan approved issues in GitHub repositories. After your approval, a runner in your own network starts OpenCode,
Claude Code, Codex, or your own script in an isolated container. It commits the plan to a new branch and posts it on the
issue. You read the plan in the inbox, approve it, or request changes in the same chat. The automation is off by default.

System administrators choose the agent of a repository under **Coding agent** and change the prompts for agents under
**Settings** > **Prompts**. Managers can change the prompts of their repositories. The guide "Automation" describes the
setup and the risks, including a check of the workflows that start with every push.

This release changes the database. Run the migrations as described in the upgrade instructions. If you use the runner for
package updates, copy the new file `changes.mjs` next to `apply.mjs` when you update its scripts.
