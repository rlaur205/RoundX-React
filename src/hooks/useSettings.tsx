import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import {
  DEFAULT_SETTINGS,
  loadSettings,
  saveSettings,
} from '@/services/storage';
import type {
  AppSettings,
  LanguagePreference,
  NotificationPreferences,
  ThemePreference,
} from '@/types/mma';

import type { OrganizationId } from '@/types/organization';

interface SettingsContextValue {
  settings: AppSettings;
  isLoaded: boolean;
  setOrganization: (organization: OrganizationId) => void;
  setThemePreference: (theme: ThemePreference) => void;
  setLanguagePreference: (lang: LanguagePreference) => void;
  setDataSaver: (enabled: boolean) => void;
  setNotificationPref: (key: keyof NotificationPreferences, enabled: boolean) => void;
}

const SettingsContext = createContext<SettingsContextValue>({
  settings: DEFAULT_SETTINGS,
  isLoaded: false,
  setOrganization: () => {},
  setThemePreference: () => {},
  setLanguagePreference: () => {},
  setDataSaver: () => {},
  setNotificationPref: () => {},
});

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    loadSettings().then((loaded) => {
      if (!active) return;
      setSettings(loaded);
      setIsLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (isLoaded) void saveSettings(settings);
  }, [isLoaded, settings]);

  const updateSettings = useCallback((updater: (prev: AppSettings) => AppSettings) => {
    setSettings(updater);
  }, []);

  const setOrganization = useCallback((organization: OrganizationId) => {
    updateSettings((prev) => ({ ...prev, organization }));
  }, [updateSettings]);

  const setThemePreference = useCallback(
    (themePreference: ThemePreference) => {
      updateSettings((prev) => ({ ...prev, themePreference }));
    },
    [updateSettings]
  );

  const setLanguagePreference = useCallback(
    (languagePreference: LanguagePreference) => {
      updateSettings((prev) => ({ ...prev, languagePreference }));
    },
    [updateSettings]
  );

  const setDataSaver = useCallback(
    (dataSaver: boolean) => {
      updateSettings((prev) => ({ ...prev, dataSaver }));
    },
    [updateSettings]
  );

  const setNotificationPref = useCallback(
    (key: keyof NotificationPreferences, enabled: boolean) => {
      updateSettings((prev) => ({
        ...prev,
        notifications: {
          ...prev.notifications,
          [key]: enabled,
        },
      }));
    },
    [updateSettings]
  );

  const value = useMemo<SettingsContextValue>(
    () => ({
      settings,
      isLoaded,
      setOrganization,
      setThemePreference,
      setLanguagePreference,
      setDataSaver,
      setNotificationPref,
    }),
    [
      settings,
      isLoaded,
      setOrganization,
      setThemePreference,
      setLanguagePreference,
      setDataSaver,
      setNotificationPref,
    ]
  );

  return (
    <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  return useContext(SettingsContext);
}
