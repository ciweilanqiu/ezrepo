import { expect, test } from '@playwright/test';

/** Keep unauthenticated routing stable while exercising the production client. */
async function mockSetupStatus(page: import('@playwright/test').Page): Promise<void> {
  await page.route('**/api/v1/auth/setup-status', (route) => route.fulfill({ json: { initialized: true } }));
}

test('publishes an installable manifest without caching protected application data', async ({ page }) => {
  await mockSetupStatus(page);
  await page.goto('/auth/signin');

  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/manifest.webmanifest');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#0891b2');
  await expect(page.locator('meta[name="mobile-web-app-capable"]')).toHaveAttribute('content', 'yes');
  await expect(page.locator('meta[name="apple-mobile-web-app-capable"]')).toHaveAttribute('content', 'yes');
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', '/apple-touch-icon-180x180.png');

  const manifestResponse = await page.request.get('/manifest.webmanifest');
  expect(manifestResponse.ok()).toBe(true);
  expect(manifestResponse.headers()['content-type']).toContain('application/manifest+json');
  const manifest = (await manifestResponse.json()) as {
    display: string;
    icons: { purpose?: string; sizes: string; src: string; type: string }[];
    name: string;
    scope: string;
    start_url: string;
  };
  expect(manifest).toMatchObject({ display: 'standalone', name: 'ezRepo', scope: '/', start_url: '/' });
  expect(manifest.icons).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ sizes: '192x192', type: 'image/png' }),
      expect.objectContaining({ sizes: '512x512', type: 'image/png' }),
      expect.objectContaining({ purpose: 'maskable', sizes: '512x512', type: 'image/png' }),
    ]),
  );
  for (const icon of manifest.icons) expect((await page.request.get(icon.src)).ok()).toBe(true);

  await expect
    .poll(() =>
      page.evaluate(async () => {
        const registration = await navigator.serviceWorker.ready;
        return registration.active?.state;
      }),
    )
    .toBe('activated');

  const chromiumSession = await page.context().newCDPSession(page);
  const { installabilityErrors } = await chromiumSession.send('Page.getInstallabilityErrors');
  expect(installabilityErrors).toEqual([]);

  const cachedUrls = await page.evaluate(async () => {
    const urls: string[] = [];
    for (const cacheName of await caches.keys()) {
      for (const request of await (await caches.open(cacheName)).keys()) urls.push(request.url);
    }
    return urls;
  });
  expect(cachedUrls.length).toBeGreaterThan(0);
  expect(cachedUrls.some((url) => /\/api(?:\/|$)|\/socket\.io(?:\/|$)/.test(new URL(url).pathname))).toBe(false);
});

test('activates a new service worker without a prompt or a reload', async ({ page }) => {
  await mockSetupStatus(page);
  await page.goto('/auth/signin');
  await page.evaluate(async () => navigator.serviceWorker.ready);
  await page.reload();
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller?.state ?? null)).toBe('activated');

  const input = page.locator('input').first();
  await input.fill('unsaved input');
  await page.evaluate(() => Object.assign(window, { previousWorker: navigator.serviceWorker.controller }));

  // A changed script URL installs a new worker for the same scope, like a new release does.
  await page.evaluate(async () => {
    await navigator.serviceWorker.register('/sw.js?browser-test-update', { scope: '/', updateViaCache: 'none' });
  });

  // The marker disappears when the page reloads, so this also proves that the document stayed open.
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const { previousWorker } = window as unknown as { previousWorker?: ServiceWorker };
        const registration = await navigator.serviceWorker.getRegistration();
        const { controller } = navigator.serviceWorker;
        return {
          changed: Boolean(previousWorker) && controller !== previousWorker,
          state: controller?.state,
          waiting: Boolean(registration?.waiting),
        };
      }),
    )
    .toEqual({ changed: true, state: 'activated', waiting: false });

  // A reload triggered by the update would follow the activation shortly afterwards.
  await page.waitForTimeout(1_000);
  expect(await page.evaluate(() => 'previousWorker' in window)).toBe(true);
  await expect(input).toHaveValue('unsaved input');
});

test('opens the requested page when an old asset is no longer available', async ({ page }) => {
  await mockSetupStatus(page);
  await page.goto('/auth/signin');
  await page.evaluate(async () => navigator.serviceWorker.ready);
  await page.evaluate(() => Object.assign(window, { previousDocument: true }));

  // The first request for a page chunk fails, as after a deployment that removed the old files.
  let removedAsset = '';
  await page.route('**/_nuxt/*.js', async (route) => {
    if (removedAsset) return route.fallback();
    removedAsset = route.request().url();
    return route.fulfill({ status: 404 });
  });
  await page.evaluate(() => {
    const { $router } = (
      window as unknown as { useNuxtApp: () => { $router: { push: (path: string) => Promise<unknown> } } }
    ).useNuxtApp();
    void $router.push('/auth/oidc/callback').catch(() => undefined);
  });

  await expect.poll(() => page.evaluate(() => 'previousDocument' in window).catch(() => true)).toBe(false);
  // The callback page opened: without a code, it returns to the sign-in page with this error.
  await expect(page).toHaveURL(/\/auth\/signin\?oidc_error=oidc_invalid_request$/);
  expect(removedAsset).not.toBe('');
});
