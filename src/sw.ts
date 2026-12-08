/// <reference lib="webworker" />
import { openDB } from 'idb';
import { clientsClaim } from 'workbox-core';
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { DB_NAME, DB_VERSION } from './data/db';
import { DEFAULT_SETTINGS, type Settings } from './data/types';
import { decideNotifications } from './pet/notify';
import { computePetStatus } from './pet/state';

declare const self: ServiceWorkerGlobalScope;

interface PeriodicSyncEvent extends ExtendableEvent {
  tag: string;
}

precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')));

void self.skipWaiting();
clientsClaim();

const ICON = 'icon-192.png';

/** Checks the pet in the background and shows any reminder that is due. */
async function checkPet(): Promise<void> {
  const db = await openDB(DB_NAME, DB_VERSION, {
    upgrade(_db, oldVersion, _newVersion, tx) {
      // The app has never been opened here: don't create an empty database.
      if (oldVersion === 0) tx.abort();
    },
  });
  try {
    const stored = (await db.get('settings', 'main')) as Partial<Settings> | undefined;
    const settings: Settings = { ...DEFAULT_SETTINGS, ...stored };
    if (!settings.pet || !settings.petReminders) return;
    const now = new Date();
    const status = computePetStatus(settings.studyLog, settings.dailyGoalMin, settings.pet.adoptedAt, now, settings.reminderHour);
    const decision = decideNotifications(status, settings, now);
    if (!decision.notes.length && decision.petNotified.keys.length === settings.petNotified.keys.length) return;
    for (const n of decision.notes) {
      await self.registration.showNotification(n.title, { body: n.body, tag: n.tag, icon: ICON, badge: ICON });
    }
    // Re-read so we don't overwrite anything the app saved meanwhile.
    const fresh = ((await db.get('settings', 'main')) as Settings | undefined) ?? settings;
    await db.put('settings', { ...fresh, petNotified: decision.petNotified, petEvolvedNotified: decision.petEvolvedNotified, id: 'main' });
  } finally {
    db.close();
  }
}

self.addEventListener('periodicsync', (event) => {
  const e = event as PeriodicSyncEvent;
  if (e.tag === 'pet-check') e.waitUntil(checkPet().catch(() => undefined));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = `${self.registration.scope}#/pet`;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const open = windows.find((c) => c.url.startsWith(self.registration.scope)) ?? windows[0];
      if (open) {
        try {
          await open.focus();
          await open.navigate(url);
          return;
        } catch {
          /* fall through to opening a new window */
        }
      }
      await self.clients.openWindow(url);
    })(),
  );
});
