import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

type Portrait = 'moreno' | 'johnson' | 'topuria' | 'makhachev';
type Fighter = {
  name: string;
  shortName: string;
  code: string;
  record: string;
  portrait?: Portrait;
  fullPortrait: boolean;
};

type Stats = {
  significant?: number;
  total?: number;
  takedowns?: number;
  knockdowns?: number;
};

type Result = {
  name: string;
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
  totalRounds?: number;
  left: Fighter;
  right: Fighter;
  isDemo: boolean;
};

export type FightSnapshot = {
  phase: 'upcoming' | 'live' | 'intermission' | 'finished';
  round?: number;
  clock?: { remainingSeconds: number; running: boolean };
  /** Time the source measured the remaining clock, as Unix milliseconds. */
  sampledAtMs: number;
  /** Deadline after which the snapshot must be marked out of date. */
  staleAtMs?: number;
  left?: Stats;
  right?: Stats;
  lastBout?: Matchup & { winner?: 'left' | 'right'; method?: string; round?: number };
  nextBout?: Matchup;
  result?: Result;
};

type NativeActivityModule = {
  isEnabled(): boolean;
  activeFightIds(): string[];
  start(attributes: string, snapshot: string): Promise<void>;
  update(fightId: string, snapshot: string): Promise<void>;
  end(fightId: string, snapshot: string, removeNow: boolean): Promise<void>;
};

const native = Platform.OS === 'ios'
  ? requireOptionalNativeModule<NativeActivityModule>('RoundXLiveActivities')
  : null;

export const liveFightActivity = native && {
  isEnabled: () => native.isEnabled(),
  activeFightIds: () => native.activeFightIds(),
  start: (attributes: LiveFightAttributes, snapshot: FightSnapshot) =>
    native.start(JSON.stringify(attributes), JSON.stringify(snapshot)),
  update: (fightId: string, snapshot: FightSnapshot) =>
    native.update(fightId, JSON.stringify(snapshot)),
  end: (fightId: string, snapshot: FightSnapshot, removeNow = false) =>
    native.end(fightId, JSON.stringify(snapshot), removeNow),
};
