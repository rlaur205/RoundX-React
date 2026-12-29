import { useEffect, useRef, useState } from 'react';
import { AppState, Platform, Pressable } from 'react-native';

import { Text } from '@/components/ui/LocalizedText';
import { useI18n } from '@/i18n/I18nContext';
import { API_CONFIG, useMockMmaData } from '@/services/apiConfig';
import { useTheme } from '@/theme/ThemeContext';
import { typography } from '@/theme/tokens';
import type { MmaEvent } from '@/types/mma';

import { liveFightActivity } from './activity';
import { androidLiveUpdates } from './android';
import { startRemoteActivity, startRemoteAndroidUpdate } from './remote';

export function FollowEvent({ event }: { event: MmaEvent }) {
  const { colors } = useTheme();
  const { locale } = useI18n();
  const spanish = locale.startsWith('es');
  const [now, setNow] = useState(Date.now);
  const [active, setActive] = useState(false);
  const [androidAvailable, setAndroidAvailable] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const busy = useRef(false);
  const activity = liveFightActivity;
  const android = androidLiveUpdates;
  const isAndroid = Platform.OS === 'android';

  async function following() {
    return android ? !!await android.snapshot(event.id) : (activity?.activeFightIds().includes(event.id) ?? false);
  }

  useEffect(() => {
    if (!activity && !android) return;
    let disposed = false;
    const refresh = async () => {
      const next = android ? !!await android.snapshot(event.id) : (activity?.activeFightIds().includes(event.id) ?? false);
      const available = !!android && Number(Platform.Version) >= 33 && await android.remoteAvailable();
      if (disposed) return;
      setNow(Date.now());
      setAndroidAvailable(available);
      setActive(next);
    };
    const observe = () => { void refresh().catch(() => { if (!disposed) setError(true); }); };
    observe();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') observe();
    });
    return () => {
      disposed = true;
      sub.remove();
    };
  }, [activity, android, event.id]);

  const start = Date.parse(event.earlyPrelimsDateIso ?? event.prelimsDateIso ?? event.dateIso ?? '');
  const upcoming = event.status === 'upcoming' && now >= start - 30 * 60_000
    && now <= Date.parse(event.dateIso ?? '') + 8 * 60 * 60_000;

  const available = isAndroid ? androidAvailable : !!activity?.startRemote && activity.isEnabled();
  if ((isAndroid && useMockMmaData) || process.env.EXPO_PUBLIC_ROUNDX_LIVE_ACTIVITIES !== '1' || !API_CONFIG.workerBaseUrl
    || (!active && (!available || (!upcoming && event.status !== 'live')))) return null;

  const toggle = async () => {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError(false);
    try {
      if (await following()) {
        if (android) await android.dismiss(event.id);
        else await activity?.dismiss(event.id);
      } else if (isAndroid) {
        await startRemoteAndroidUpdate(API_CONFIG.workerBaseUrl, event.id);
      } else {
        await startRemoteActivity(API_CONFIG.workerBaseUrl, event.id);
      }
    } catch {
      setError(true);
    } finally {
      try {
        setActive(await following());
      } catch {
        setError(true);
      }
      setPending(false);
      busy.current = false;
    }
  };

  const label = active ? (spanish ? 'Dejar de seguir en bloqueo' : 'Stop following on Lock Screen')
    : (spanish ? 'Seguir en la pantalla de bloqueo' : 'Follow on Lock Screen');
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: pending }} disabled={pending}
        onPress={() => void toggle()} style={{ minHeight: 44, justifyContent: 'center' }}>
        <Text style={[typography.caption, { color: colors.textPrimary }]}>{label}</Text>
      </Pressable>
      {error && <Text accessibilityLiveRegion="polite" style={[typography.caption, { color: colors.textSecondary }]}>
        {spanish ? 'La actividad no está disponible por ahora.' : 'The Live Activity is currently unavailable.'}
      </Text>}
    </>
  );
}
