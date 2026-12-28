type Portrait = 'moreno' | 'johnson' | 'topuria' | 'makhachev';
type Fighter = {
  name: string;
  shortName: string;
  code: string;
  record: string;
  portrait?: Portrait;
  fullPortrait: boolean;
};

export type Stats = {
  significant?: number;
  total?: number;
  takedowns?: number;
  knockdowns?: number;
};

type Result = {
  name?: string;
  winner?: 'left' | 'right';
  outcome?: 'draw' | 'noContest';
  method?: string;
  round?: number;
};

type Matchup = {
  leftName: string;
  rightName: string;
};

export type LiveFightAttributes = {
  fightId: string;
  event: string;
  eventId?: string;
  totalRounds?: number;
  left: Fighter;
  right: Fighter;
  isDemo: boolean;
};

export type EventBout = {
  id: string;
  /** Confirmed order of appearance in the event. */
  order: number;
  totalRounds: number;
  roundDurationSeconds: number;
  left: Fighter;
  right: Fighter;
};

export type FightSnapshot = {
  phase: 'upcoming' | 'live' | 'intermission' | 'paused' | 'finished';
  bout?: EventBout;
  round?: number;
  clock?: { remainingSeconds: number; running: boolean; sampledAtMs?: number };
  awaitingDecision?: boolean;
  /** Time the source measured the remaining clock, as Unix milliseconds. */
  sampledAtMs: number;
  /** Deadline after which the snapshot must be marked out of date. */
  staleAtMs?: number;
  left?: Stats;
  right?: Stats;
  lastBout?: Matchup & { winner?: 'left' | 'right'; method?: string; round?: number; outcome?: Result['outcome'] };
  nextBout?: Matchup;
  result?: Result;
};

export type ActivityStart = { attributes: LiveFightAttributes; snapshot: FightSnapshot };
