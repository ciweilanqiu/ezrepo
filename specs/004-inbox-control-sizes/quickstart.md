# Quickstart: Validate the Control Sizes

Prerequisites: `pnpm install`, and the web application on port 3000 (see `apps/web/playwright.config.ts`). The tests mock the API.

```bash
pnpm --dir apps/web e2e tests/e2e/inbox.spec.ts tests/e2e/inbox-details.spec.ts tests/e2e/inbox-plan.spec.ts --trace off
pnpm --dir apps/web lint
pnpm --dir apps/web typecheck
```

Then check the screenshots:

1. At 1440 pixels, the action row, the filter fields, and the buttons of the list have the default size. **Open in provider** is on the right.
2. At 1024 pixels in German, an entry with three decisions wraps without overflow.
3. At 360 and 768 pixels, the controls look as before.
4. Light and dark mode both look correct.
