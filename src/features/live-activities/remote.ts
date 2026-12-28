import type { ActivityStart } from './contract';
import { liveFightActivity } from './activity';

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
