/**
 * Register the service worker for installation, asset caching, and push notifications.
 *
 * A new service worker activates on its own (`skipWaiting` in `nuxt.config.ts`). Open pages are never reloaded here, so
 * unsaved input is kept; they load the new version with the next page load, or when Nuxt detects outdated files during
 * navigation.
 */
export default defineNuxtPlugin(() => {
  if (import.meta.dev || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch((error: unknown) => {
    console.warn('The service worker could not be registered.', error);
  });
});
