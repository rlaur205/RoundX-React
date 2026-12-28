import fixtures from '../../../modules/roundx-live-activities/widget/Assets.xcassets/Demo.dataset/demo.json';

import type { EventBout, FightSnapshot, LiveFightAttributes } from './activity';

const demo = fixtures as { full: LiveFightAttributes; compact: LiveFightAttributes; snapshot: FightSnapshot };

export const demoEvent: LiveFightAttributes = {
  ...demo.full,
  fightId: 'roundx-lab-event',
  eventId: 'roundx-lab-event',
};

const bouts = [demo.full, demo.compact].map((fixture, index): EventBout => ({
  id: fixture.fightId,
  order: index + 1,
  totalRounds: 3,
  roundDurationSeconds: 300,
  left: fixture.left,
  right: fixture.right,
}));

function matchup(bout?: EventBout): FightSnapshot['nextBout'] {
  return bout && { leftName: bout.left.name, rightName: bout.right.name };
}

export function demoUpcoming(now = Date.now()): FightSnapshot {
  return { phase: 'upcoming', bout: bouts[0], nextBout: matchup(bouts[1]), sampledAtMs: now };
}

export type DemoAction = 'startBout' | 'bell' | 'startRound' | 'pause' | 'resume' | 'resync' | 'nearBell' | 'submission' | 'decision';

export function canFinishDemoEvent(snapshot: FightSnapshot): boolean {
  return snapshot.phase === 'finished' && snapshot.bout?.order === bouts.length;
}

export function demoEventEndTime(snapshot: FightSnapshot, now = Date.now()): number {
  return Math.max(now, snapshot.sampledAtMs);
}

function clockRemaining(snapshot: FightSnapshot, now: number): number {
  const clock = snapshot.clock;
  if (!clock) return 0;
  const elapsed = clock.running ? Math.max(0, Math.floor((now - snapshot.sampledAtMs) / 1_000)) : 0;
  return Math.max(0, clock.remainingSeconds - elapsed);
}

export function demoUpdate(snapshot: FightSnapshot, action: DemoAction, now = Date.now()): FightSnapshot {
  const bout = snapshot.bout;
  if (!bout) throw new Error('El laboratorio necesita una actividad por evento.');
  const sampledAtMs = Math.max(now, snapshot.sampledAtMs + 1);
  const next = { ...snapshot, sampledAtMs, staleAtMs: undefined, awaitingDecision: undefined };
  const round = snapshot.round ?? 1;
  const running = (remainingSeconds: number): FightSnapshot => ({
    ...next, phase: 'live', clock: { remainingSeconds, running: true },
    staleAtMs: sampledAtMs + (remainingSeconds + 20) * 1_000,
  });

  switch (action) {
    case 'startBout': {
      const current = snapshot.phase === 'upcoming' ? bout : bouts[bout.order];
      if (!current) throw new Error('No hay un siguiente combate.');
      return {
        ...running(current.roundDurationSeconds),
        bout: current, round: 1, result: undefined, nextBout: matchup(bouts[current.order]),
        left: undefined, right: undefined,
      };
    }
    case 'bell':
      return round < bout.totalRounds
        ? { ...next, phase: 'intermission', round: round + 1, clock: { remainingSeconds: bout.roundDurationSeconds, running: false } }
        : { ...next, phase: 'paused', awaitingDecision: true, clock: { remainingSeconds: 0, running: false } };
    case 'startRound':
      return running(bout.roundDurationSeconds);
    case 'pause':
      return { ...next, phase: 'paused', clock: { remainingSeconds: clockRemaining(snapshot, now), running: false } };
    case 'resume':
      return running(clockRemaining(snapshot, now));
    case 'resync':
    case 'nearBell': {
      const remainingSeconds = Math.min(bout.roundDurationSeconds, action === 'resync' ? 114 : 5);
      const live = snapshot.phase === 'live';
      return {
        ...(live ? running(remainingSeconds) : { ...next, clock: { remainingSeconds, running: false } }),
        left: demo.snapshot.left, right: demo.snapshot.right,
      };
    }
    case 'submission':
    case 'decision':
      return {
        ...next, phase: 'finished', clock: undefined,
        left: snapshot.left ?? demo.snapshot.left, right: snapshot.right ?? demo.snapshot.right,
        result: action === 'submission' ? { winner: 'left', method: 'SUB', round } : { winner: 'right', method: 'UD' },
      };
  }
}
