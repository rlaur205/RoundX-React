import type { FightSnapshot, LiveFightAttributes } from './activity';

export const demoEvent: LiveFightAttributes = {
  fightId: 'roundx-demo',
  event: 'UFC 320 · ROUNDX',
  totalRounds: 5,
  isDemo: true,
  left: { name: 'Ilia Topuria', shortName: 'Topuria', code: 'TOP', record: '16–0–0', portrait: 'topuria', fullPortrait: true },
  right: { name: 'Movsar Evloev', shortName: 'Evloev', code: 'EVL', record: '18–0–0', portrait: 'evloev', fullPortrait: true },
};

export const compactDemoEvent: LiveFightAttributes = {
  ...demoEvent,
  fightId: 'roundx-demo-compact',
  right: { ...demoEvent.right, fullPortrait: false },
};

type DemoPhase = FightSnapshot['phase'] | 'resync';

export function sampleDemo(phase: DemoPhase, now = Date.now()): FightSnapshot {
  const previous = [
    { name: 'Tatiana Suarez', method: 'SUB', round: 2 },
    { name: 'Arnold Allen', method: 'DEC', round: 3 },
  ];
  if (phase === 'upcoming') return { phase, sampledAtMs: now, previous };

  const stats = {
    left: { significant: 46, total: 71, takedowns: 1, knockdowns: 1 },
    right: { significant: 33, total: 54, takedowns: 3, knockdowns: 0 },
  };
  if (phase === 'finished') {
    return {
      ...stats, previous, phase, round: 3, sampledAtMs: now,
      result: { name: 'Ilia Topuria', method: 'TKO', round: 3 },
    };
  }

  const remainingSeconds = phase === 'intermission' ? 48 : phase === 'resync' ? 114 : 167;
  return {
    ...stats, previous, phase: phase === 'resync' ? 'live' : phase, round: 2,
    clock: { remainingSeconds, running: true },
    sampledAtMs: now,
    staleAtMs: now + (remainingSeconds + 15) * 1_000,
  };
}
