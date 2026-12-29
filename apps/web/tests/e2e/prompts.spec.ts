import { expect, test, type Page } from '@playwright/test';

import { expectNoHorizontalOverflow, mockWorkspace, prompts } from './workspace.fixture';

/** Store changed prompts like the API and record every change. */
async function mockPrompts(page: Page, scope: 'GLOBAL' | 'REPOSITORY'): Promise<string[]> {
  const changes: string[] = [];
  const bodies = new Map<string, string>();
  await page.route(/\/api\/v1\/prompt-templates/, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const kind = url.pathname.split('/').at(-1)!;
    if (request.method() === 'GET') {
      return route.fulfill({
        json: prompts.map((prompt) =>
          bodies.has(prompt.kind)
            ? {
                ...prompt,
                body: bodies.get(prompt.kind),
                source: scope,
                updatedAt: '2026-12-29T10:00:00.000Z',
                updatedByUsername: 'vera',
              }
            : prompt,
        ),
      });
    }
    changes.push(`${request.method()} ${kind}${url.search}`);
    if (kind === 'preview')
      return route.fulfill({ json: { prompt: 'Plan <issue-text-1>\nAdd an export as CSV.\n</issue-text-1>' } });
    if (request.method() === 'PUT') bodies.set(kind, (request.postDataJSON() as { body: string }).body);
    else bodies.delete(kind);
    return route.fulfill({ status: 204 });
  });
  return changes;
}

test('changes, previews, and resets a global prompt', async ({ page }, testInfo) => {
  await mockWorkspace(page);
  const changes = await mockPrompts(page, 'GLOBAL');
  await page.goto('/admin/settings/prompts');
  const editor = page.getByRole('textbox', { name: 'Prompt' });
  const save = page.getByRole('button', { exact: true, name: 'Save' });
  await expect(page.getByText('Default text of ezRepo')).toBeVisible();
  await expect(save).toBeDisabled();

  await editor.fill('Plan {{issue.text}}');
  await expect(page.getByText('Unknown placeholders: {{issue.text}}')).toBeVisible();
  await expect(save).toBeDisabled();
  await editor.fill('Plan ');
  await expect(page.getByText('The text must contain {{issue.body}}.')).toBeVisible();
  await page.getByRole('button', { name: '{{issue.body}}' }).click();
  await expect(editor).toHaveValue('Plan {{issue.body}}');
  await expect(editor).toBeFocused();

  await page.getByRole('button', { name: 'Preview' }).click();
  await expect(page.getByRole('region', { name: 'Preview with an example issue' })).toContainText('<issue-text-1>');
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ height: 900, width });
    await expectNoHorizontalOverflow(page);
    await page.screenshot({ fullPage: true, path: testInfo.outputPath(`prompts-${width}.png`) });
  }
  await save.click();
  await expect(page.getByText('The prompt was saved.', { exact: true })).toBeVisible();
  await expect(page.getByText(/^Text for all repositories · Changed by vera/u)).toBeVisible();

  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(editor).toHaveValue(prompts[0]!.body);
  expect(changes).toEqual(['POST preview', 'PUT PLAN', 'DELETE PLAN']);
});

test('changes a prompt of a repository as manager without access to the global prompts', async ({ page }) => {
  await mockWorkspace(page, { role: 'MANAGER' });
  const changes = await mockPrompts(page, 'REPOSITORY');
  await page.goto('/repositories/repository-1');
  await page.getByRole('combobox', { name: 'Task' }).click();
  await page.getByRole('option', { name: 'Request changes' }).click();
  await page.getByRole('textbox', { name: 'Prompt' }).fill('Only {{feedback}}');
  await page.getByRole('button', { exact: true, name: 'Save' }).click();
  await expect(page.getByText(/^Own text of this repository/u)).toBeVisible();
  expect(changes).toEqual(['PUT REQUEST_CHANGES?repositoryId=repository-1']);

  await page.goto('/admin/settings');
  await expect(page.getByRole('link', { name: 'API tokens' })).toBeVisible();
  await expect(page.getByRole('link', { exact: true, name: 'Prompts' })).toHaveCount(0);
});

test('hides the prompts of a repository that the user does not manage', async ({ page }) => {
  await mockWorkspace(page, { role: 'MANAGER' });
  await page.route(/\/api\/v1\/prompt-templates/, (route) => route.fulfill({ json: {}, status: 403 }));
  await page.goto('/repositories/repository-1');
  await expect(page.getByRole('heading', { name: 'tobiaswaelde/ezrepo' }).first()).toBeVisible();
  await expect(page.getByText('Prompts for agents')).toHaveCount(0);
});

test('shows the prompts in German', async ({ baseURL, context, page }, testInfo) => {
  await context.addCookies([{ name: 'ezrepo-locale', url: baseURL!, value: 'de' }]);
  await mockWorkspace(page);
  await page.setViewportSize({ height: 800, width: 360 });
  await page.goto('/admin/settings/prompts');
  await expect(page.getByText('Prompts für Agenten')).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await page.screenshot({ fullPage: true, path: testInfo.outputPath('prompts-de.png') });
});
