import AsyncStorage from '@react-native-async-storage/async-storage';

import { readLanguagePreference } from '@/i18n/languages';
import { readOrganization } from '@/types/organization';
import type { AppSettings } from '@/types/mma';

const SETTINGS_STORAGE_KEY = '@mma_live/app_settings_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  organization: 'ufc',
  themePreference: 'system',
  languagePreference: 'system',
  dataSaver: false,
  notifications: {
    liveFightStart: true,
    mainEventReminder: true,
    finalResults: false,
  },
};

export async function loadSettings(): Promise<AppSettings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      organization: readOrganization(parsed.organization),
      languagePreference: readLanguagePreference(parsed.languagePreference),
      notifications: {
        ...DEFAULT_SETTINGS.notifications,
        ...(parsed.notifications ?? {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

let pendingWrite = Promise.resolve();

export function saveSettings(settings: AppSettings): Promise<void> {
  const value = JSON.stringify(settings);
  pendingWrite = pendingWrite.then(() => AsyncStorage.setItem(SETTINGS_STORAGE_KEY, value)).catch(() => {});
  return pendingWrite;
}
