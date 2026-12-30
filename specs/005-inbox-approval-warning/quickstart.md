# Quickstart: Validate the Warning

Prerequisites: `pnpm install`, and the web application on port 3000 (see `apps/web/playwright.config.ts`). The tests mock the API.

```bash
pnpm --dir apps/web e2e tests/e2e/inbox-details.spec.ts --trace off
pnpm --dir apps/web lint
pnpm --dir apps/web typecheck
```

Then check the screenshots in light and dark mode: the alert is yellow with a warning triangle for all three reasons, and the alert for a failed step stays red.
