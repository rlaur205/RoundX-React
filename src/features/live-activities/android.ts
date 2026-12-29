import { requireOptionalNativeModule } from 'expo';
import { PermissionsAndroid } from 'react-native';

import type { FightSnapshot, LiveFightAttributes } from './contract';

export type AndroidLiveUpdateStyle = 'detailed' | 'system';

type AndroidLiveUpdatesModule = {
  canPromote(): Promise<boolean>;
  setLocale(tag: string): Promise<void>;
  style(): Promise<AndroidLiveUpdateStyle>;
  setStyle(style: AndroidLiveUpdateStyle): Promise<void>;
  isEnabled(): Promise<boolean>;
  remoteAvailable?(): Promise<boolean>;
  remoteStatus?(eventId: string): Promise<'pending' | 'registered' | 'unavailable' | null>;
  startRemote?(attributes: string, snapshot: string, endpoint: string, revision: number): Promise<void>;
  start(attributes: string, snapshot: string): Promise<void>;
  update(eventId: string, snapshot: string): Promise<void>;
  snapshot(eventId: string): Promise<string | null>;
  presentation(eventId: string): Promise<'promoted' | 'standard' | null>;
  finishEvent(eventId: string, confirmedAt: number): Promise<void>;
  dismiss(eventId: string): Promise<void>;
  openPromotionSettings(): Promise<void>;
};

const native = process.env.EXPO_OS === 'android'
  ? requireOptionalNativeModule<AndroidLiveUpdatesModule>('RoundXLiveUpdates')
  : null;

export const androidLiveUpdates = native && {
  isEnabled: () => native.isEnabled(),
  remoteAvailable: () => native.remoteAvailable?.() ?? Promise.resolve(false),
  remoteStatus: (eventId: string) => native.remoteStatus?.(eventId) ?? Promise.resolve(null),
  startRemote: native.startRemote && ((attributes: LiveFightAttributes, snapshot: FightSnapshot, endpoint: string, revision: number) =>
    native.startRemote!(JSON.stringify(attributes), JSON.stringify(snapshot), endpoint, revision)),
  canPromote: () => native.canPromote(),
  setLocale: (tag: string) => native.setLocale(tag),
  style: () => native.style(),
  setStyle: (style: AndroidLiveUpdateStyle) => native.setStyle(style),
  start: (attributes: LiveFightAttributes, snapshot: FightSnapshot) =>
    native.start(JSON.stringify(attributes), JSON.stringify(snapshot)),
  update: (eventId: string, snapshot: FightSnapshot) => native.update(eventId, JSON.stringify(snapshot)),
  snapshot: async (eventId: string) => {
    const json = await native.snapshot(eventId);
    return json ? JSON.parse(json) as FightSnapshot : null;
  },
  presentation: (eventId: string) => native.presentation(eventId),
  finishEvent: (eventId: string, confirmedAt: number) => native.finishEvent(eventId, confirmedAt),
  dismiss: (eventId: string) => native.dismiss(eventId),
  openPromotionSettings: () => native.openPromotionSettings(),
};


export async function requestAndroidLiveUpdates(): Promise<boolean> {
  const permission = PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS;
  const granted = await PermissionsAndroid.check(permission) ||
    await PermissionsAndroid.request(permission) === PermissionsAndroid.RESULTS.GRANTED;
  return granted && (await androidLiveUpdates?.isEnabled() ?? false);
}
