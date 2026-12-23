import type { Fight, LiveSnapshot, MmaEvent } from '../types/mma';

export const LIVE_SAMPLE_MS = 6 * 60_000;

export function isEventWindow(dateIso: string | null | undefined, now: number) {
  const start = dateIso ? Date.parse(dateIso) : NaN;
  return now >= start - 30 * 60_000 && now <= start + 8 * 60 * 60_000;
}

export function selectLive(live: LiveSnapshot | null | undefined, now: number) {
  if (!live || live.state !== 'tracking' || !live.fetchedAt) return null;
  const age = now - Date.parse(live.fetchedAt);
  return Number.isFinite(age) && age < LIVE_SAMPLE_MS ? live : null;
}

export function applyLiveFight(fight: Fight, live: LiveSnapshot | null): Fight {
  if (fight.status === 'completed' || fight.status === 'cancelled') return fight;
  const sample = live?.liveFights.find((entry) =>
    entry.status === 'live'
    && (entry.fightId === fight.id || entry.fightId === fight.liveTrackingId)
    && (!entry.eventId || entry.eventId === fight.eventId));
  if (!sample) return fight;
  const [minutes, seconds] = sample.clock && /^\d+:[0-5]\d$/.test(sample.clock)
    ? sample.clock.split(':').map(Number) : [];
  return {
    ...fight, status: 'live',
    currentRound: sample.currentRound ?? undefined,
    clockSecondsRemaining: minutes !== undefined ? minutes * 60 + seconds : undefined,
  };
}

export function applyLiveEvent(event: MmaEvent, live: LiveSnapshot | null): MmaEvent {
  if (!live || event.status === 'completed' || event.status === 'cancelled') return event;
  const fights = event.fights.map((fight) => applyLiveFight(fight, live));
  const changed = fights.some((fight, index) => fight !== event.fights[index]);
  const tracking = fights.some((fight) => fight.status === 'live')
    || live.events.some((candidate) => candidate.eventId === event.id);
  const status = tracking ? 'live' : event.status;
  if (!changed && status === event.status) return event;
  return { ...event, fights: changed ? fights : event.fights, status };
}
