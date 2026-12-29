import type { ActivityStart } from './contract';
import { liveFightActivity } from './activity';
import { androidLiveUpdates, requestAndroidLiveUpdates } from './android';

export const androidDemoEventId = 'roundx-lab-event-android';

export async function startRemoteActivity(baseUrl: string, eventId: string) {
  if (!liveFightActivity?.startRemote) throw new Error('ActivityKit unavailable');
  const base = new URL(baseUrl);
  if (base.protocol !== 'https:' || base.username || base.password || !/^[a-z0-9][a-z0-9-]{0,119}$/.test(eventId)) {
    throw new Error('Invalid Live Activity endpoint');
  }
  const path = `${base.origin}/v1/live-activities/${eventId}`;
  const response = await fetch(`${path}/snapshot`, { redirect: 'error' });
  if (!response.ok) throw new Error('Live Activity unavailable');
  const { attributes, snapshot } = await response.json() as ActivityStart;
  if (attributes.eventId !== eventId || !snapshot.bout) throw new Error('Invalid Live Activity snapshot');
  await liveFightActivity.startRemote(JSON.stringify(attributes), JSON.stringify(snapshot), `${path}/subscription`);
}


export async function startRemoteAndroidUpdate(baseUrl: string, eventId: string) {
  const activity = androidLiveUpdates;
  if (!activity?.startRemote || !await activity.remoteAvailable()) throw new Error('FCM unavailable');
  const base = new URL(baseUrl);
  const lab = eventId === androidDemoEventId;
  const loopback = __DEV__ && lab && base.origin === 'http://127.0.0.1:8787';
  if ((!loopback && base.protocol !== 'https:') || base.username || base.password
    || (lab && !__DEV__) || !/^[a-z0-9][a-z0-9-]{0,119}$/.test(eventId)) {
    throw new Error('Invalid Live Update endpoint');
  }
  if (!await requestAndroidLiveUpdates()) throw new Error('Notifications unavailable');
  const endpoint = `${base.origin}/v1/live-activities/${eventId}/android`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  const { attributes, snapshot, revision, end } = await (async () => {
    try {
      const response = await fetch(`${endpoint}/snapshot`, { redirect: 'error', signal: controller.signal });
      if (!response.ok) throw new Error('Live Update unavailable');
      return await response.json() as ActivityStart & { revision: number; end: boolean };
    } finally {
      clearTimeout(timeout);
    }
  })();
  if (attributes.eventId !== eventId || attributes.isDemo !== lab || !snapshot.bout
    || end !== false || !Number.isSafeInteger(revision) || revision < 0) {
    throw new Error('Invalid Live Update snapshot');
  }
  await activity.startRemote(attributes, snapshot, endpoint, revision);
}
