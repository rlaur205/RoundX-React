import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

import type { FightSnapshot, LiveFightAttributes } from './contract';
export type { EventBout, FightSnapshot, LiveFightAttributes } from './contract';

type NativeActivityModule = {
  isEnabled(): boolean;
  activeFightIds(): string[];
  start(attributes: string, snapshot: string): Promise<void>;
  startRemote?(attributes: string, snapshot: string, endpoint: string): Promise<void>;
  remoteStatus?(eventId: string): Promise<'pending' | 'registered' | 'unavailable' | null>;
  update(fightId: string, snapshot: string): Promise<void>;
  snapshot(eventId: string): Promise<string | null>;
  finishEvent(eventId: string, confirmedAtMs: number): Promise<void>;
  dismiss(eventId: string): Promise<void>;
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
  startRemote: native.startRemote?.bind(native),
  remoteStatus: native.remoteStatus?.bind(native),
  update: (fightId: string, snapshot: FightSnapshot) =>
    native.update(fightId, JSON.stringify(snapshot)),
  snapshot: async (eventId: string): Promise<FightSnapshot | null> => {
    const value = await native.snapshot(eventId);
    return value ? JSON.parse(value) as FightSnapshot : null;
  },
  finishEvent: (eventId: string, confirmedAtMs: number) => native.finishEvent(eventId, confirmedAtMs),
  dismiss: (eventId: string) => native.dismiss(eventId),
  end: (fightId: string, snapshot: FightSnapshot, removeNow = false) =>
    native.end(fightId, JSON.stringify(snapshot), removeNow),
};
