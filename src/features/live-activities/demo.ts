import fixtures from '../../../modules/roundx-live-activities/widget/Assets.xcassets/Demo.dataset/demo.json';

import type { FightSnapshot, LiveFightAttributes } from './activity';

const demo = fixtures as { full: LiveFightAttributes; compact: LiveFightAttributes; snapshot: FightSnapshot };

export function demoFight(compact: boolean): LiveFightAttributes {
  return compact ? demo.compact : demo.full;
}

type DemoPhase = FightSnapshot['phase'] | 'resync';

export function sampleDemo(phase: DemoPhase, fight: LiveFightAttributes, now = Date.now()): FightSnapshot {
  const { lastBout, nextBout, left, right } = demo.snapshot;
  const schedule = { lastBout, nextBout };
  if (phase === 'upcoming') return { ...schedule, phase, sampledAtMs: now };

  const stats = { left, right };
  if (phase === 'finished') {
    return {
      ...stats, ...schedule, phase, round: 3, sampledAtMs: now,
      result: { name: fight.left.name, method: 'TKO', round: 3 },
    };
  }

  const remainingSeconds = phase === 'intermission' ? 48 : phase === 'resync' ? 114 : 167;
  return {
    ...stats, ...schedule, phase: phase === 'resync' ? 'live' : phase, round: 2,
    clock: { remainingSeconds, running: true },
    sampledAtMs: now,
    staleAtMs: now + (remainingSeconds + 15) * 1_000,
  };
}
