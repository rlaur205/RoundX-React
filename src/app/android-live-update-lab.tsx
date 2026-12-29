import { Redirect, Stack, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, Platform, Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { androidLiveUpdateStyleLabels } from '@/i18n/android-live-updates';
import { androidLabLabels } from '@/features/live-activities/android-lab-labels';
import { getAndroidLabOrigin, matchesAndroidLabOrigin } from '@/features/live-activities/android-lab-origin';
import { useI18n } from '@/i18n/I18nContext';
import { androidLiveUpdates, requestAndroidLiveUpdates } from '@/features/live-activities/android';
import { androidDemoEventId, startRemoteAndroidUpdate } from '@/features/live-activities/remote';
import type { FightSnapshot } from '@/features/live-activities/contract';
import { canFinishDemoEvent, demoEvent, demoEventEndTime, demoUpcoming, demoUpdate, type DemoAction } from '@/features/live-activities/demo';
import { useTheme } from '@/theme/ThemeContext';

import reference from '../../modules/roundx-live-activities/widget/Assets.xcassets/Demo.dataset/demo.json';

const eventId = demoEvent.eventId!;
const activity = androidLiveUpdates;
const remoteUrl = process.env.EXPO_PUBLIC_ROUNDX_ANDROID_ACTIVITY_LAB_URL?.trim();
const remoteOrigin = getAndroidLabOrigin(remoteUrl);

export default function AndroidLiveUpdateLabRoute() {
  if (!__DEV__ || process.env.EXPO_OS !== 'android') return <Redirect href="/" />;
  return <AndroidLiveUpdateLab />;
}

function AndroidLiveUpdateLab() {
  const { origin: expectedOrigin } = useLocalSearchParams<{ origin?: string | string[] }>();
  const { colors } = useTheme();
  const { locale, formatLocale } = useI18n();
  const labels = androidLabLabels(locale);
  const number = new Intl.NumberFormat(formatLocale, { minimumIntegerDigits: 2 });
  const resyncLabel = (seconds: number) =>
    `${labels.resync} · ${Math.floor(seconds / 60).toLocaleString(formatLocale)}:${number.format(seconds % 60)}`;
  const styleTitle = androidLiveUpdateStyleLabels[locale][0];
  const [error, setError] = useState<'read' | 'action' | null>(null);
  const [snapshot, setSnapshot] = useState<FightSnapshot | null>(null);
  const [presentation, setPresentation] = useState<'promoted' | 'standard' | null>(null);
  const [remote, setRemote] = useState<{
    status: Awaited<ReturnType<NonNullable<typeof activity>['remoteStatus']>>;
    sample: FightSnapshot | null;
    visible: boolean;
  } | null>(null);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);

  const refresh = useCallback(async () => {
    if (!activity || busy.current) return;
    const [sample, shown] = await Promise.all([activity.snapshot(eventId), activity.presentation(eventId)]);
    if (busy.current) return;
    setSnapshot(sample);
    setPresentation(shown);
    if (remoteUrl && await activity.remoteAvailable()) {
      const [status, sample, presentation] = await Promise.all([
        activity.remoteStatus(androidDemoEventId), activity.snapshot(androidDemoEventId), activity.presentation(androidDemoEventId),
      ]);
      if (!busy.current) setRemote({ status, sample, visible: presentation !== null });
    }
  }, []);

  useEffect(() => {
    const observe = () => {
      if (AppState.currentState === 'active') void refresh().catch(() => setError('read'));
    };
    observe();
    const sub = AppState.addEventListener('change', observe);
    const timer = setInterval(observe, 1500);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, [refresh]);

  async function run(action: () => Promise<void>) {
    if (busy.current || !activity) return;
    busy.current = true;
    setPending(true);
    setError(null);
    try {
      await action();
    } catch {
      setError('action');
    } finally {
      busy.current = false;
      setPending(false);
      await refresh().catch(() => setError('read'));
    }
  }

  const actions: [string, () => Promise<void>][] = [];
  if (activity && !snapshot && Number(Platform.Version) >= 33) {
    const start = async () => {
      if (!await requestAndroidLiveUpdates()) throw new Error(labels.actionError);
      const previous = reference.snapshot.lastBout;
      await activity.start(demoEvent, {
        ...demoUpcoming(),
        lastBout: { ...previous, winner: previous.winner === 'left' ? 'left' : 'right' },
      });
    };
    actions.push([labels.start, start]);
    if (presentation) actions.push([labels.dismiss, () => activity.dismiss(eventId)]);
  }
  if (activity && snapshot) {
    const add = (label: string, step: DemoAction) => {
      actions.push([label, () => activity.update(eventId, demoUpdate(snapshot, step))]);
    };
    const addOutcome = (label: string, outcome: 'draw' | 'noContest') => {
      actions.push([label, () => activity.update(eventId, {
        ...demoUpdate(snapshot, 'decision'), result: { outcome },
      })]);
    };
    switch (snapshot.phase) {
      case 'upcoming':
        add(labels.startFight, 'startBout');
        break;
      case 'live':
        add(labels.pause, 'pause');
        add(labels.bell, 'bell');
        add(resyncLabel(114), 'resync');
        add(resyncLabel(5), 'nearBell');
        actions.push([labels.stale, () => {
          const sampledAtMs = Math.max(demoEventEndTime(snapshot), snapshot.sampledAtMs + 1);
          const clock = snapshot.clock && { ...snapshot.clock, sampledAtMs: snapshot.clock.sampledAtMs ?? snapshot.sampledAtMs };
          return activity.update(eventId, { ...snapshot, clock, sampledAtMs, staleAtMs: sampledAtMs + 1000 });
        }]);
        add(labels.submit, 'submission');
        addOutcome(labels.noContest, 'noContest');
        break;
      case 'intermission':
        add(labels.nextRound, 'startRound');
        break;
      case 'paused':
        if (snapshot.awaitingDecision) {
          add(labels.decision, 'decision');
          addOutcome(labels.draw, 'draw');
        } else {
          add(labels.resume, 'resume');
          add(resyncLabel(114), 'resync');
          add(labels.bell, 'bell');
        }
        add(labels.submit, 'submission');
        break;
      case 'finished':
        if (canFinishDemoEvent(snapshot)) {
          actions.push([labels.finish, () => activity.finishEvent(eventId, demoEventEndTime(snapshot))]);
        } else add(labels.nextFight, 'startBout');
        break;
    }
    actions.push(
      [labels.oldSample, () => activity.update(eventId, { ...snapshot, sampledAtMs: snapshot.sampledAtMs - 1 })],
      [labels.dismiss, () => activity.dismiss(eventId)],
    );
  }
  const spanish = locale.startsWith('es');
  const remoteOriginMatches = matchesAndroidLabOrigin(remoteOrigin, expectedOrigin);
  if (activity && remote?.visible) {
    actions.push([spanish ? 'Cerrar prueba FCM' : 'Dismiss FCM test', () => activity.dismiss(androidDemoEventId)]);
  } else if (activity && remote && remoteUrl && remoteOriginMatches) {
    actions.push([spanish ? 'Iniciar prueba remota FCM' : 'Start remote FCM test',
      () => startRemoteAndroidUpdate(remoteUrl, androidDemoEventId)]);
  }
  if (activity) actions.push([styleTitle, async () => { router.push('/settings'); }]);
  if (activity && Number(Platform.Version) >= 36) {
    actions.push([labels.promotionSettings, () => activity.openPromotionSettings()]);
  }
  if (activity && Number(Platform.Version) >= 33) actions.push([labels.notificationSettings, () => Linking.openSettings()]);

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Stack.Screen options={{ title: labels.title }} />
      <Text style={[styles.title, { color: colors.textPrimary }]}>
        {snapshot?.bout ? `${snapshot.bout.left.shortName} / ${snapshot.bout.right.shortName}` : demoEvent.event}
      </Text>
      <Text style={{ color: colors.textSecondary }}>
        {!activity ? labels.requiresBuild
          : Number(Platform.Version) < 33 ? labels.requiresVersion
            : labels.simulated}
      </Text>
      {presentation && <Text accessibilityLiveRegion="polite" style={{ color: colors.textSecondary }}>
        {presentation === 'promoted' ? labels.promoted : labels.compatible}
      </Text>}
      {remoteOrigin && <Text style={{ color: colors.textSecondary }}>
        {spanish ? 'Destino FCM' : 'FCM destination'} · {remoteOrigin}
      </Text>}
      {(remoteUrl || expectedOrigin !== undefined) && !remoteOriginMatches &&
        <Text accessibilityLiveRegion="polite" style={{ color: colors.textSecondary }}>
          {spanish ? 'El destino FCM no coincide. Cierra la app por completo y ábrela con el servidor de desarrollo correcto.'
            : 'The FCM destination does not match. Fully close the app and reopen it with the correct development server.'}
        </Text>}
      {remoteUrl && <Text accessibilityLiveRegion="polite" style={{ color: colors.textSecondary }}>
        {remote?.status === 'registered' ? (spanish ? 'FCM · Suscripción registrada' : 'FCM · Subscription registered')
          : remote?.status === 'pending' ? (spanish ? 'FCM · Registro pendiente' : 'FCM · Registration pending')
            : remote?.status === 'unavailable' || !remote ? (spanish ? 'FCM no disponible' : 'FCM unavailable')
              : (spanish ? 'FCM · Datos simulados' : 'FCM · Simulated data')}
        {remote?.sample?.bout ? ` · ${remote.sample.bout.left.shortName} / ${remote.sample.bout.right.shortName}` : ''}
      </Text>}
      {actions.map(([title, action]) => (
        <Pressable key={title} accessibilityRole="button" disabled={pending}
          onPress={() => void run(action)} style={[styles.button, { borderColor: colors.borderStrong }]}>
          <Text style={{ color: colors.textPrimary }}>{title}</Text>
        </Pressable>
      ))}
      {error && <Text accessibilityLiveRegion="polite" style={{ color: colors.textSecondary }}>{error === 'read' ? labels.readError : labels.actionError}</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 10 },
  title: { fontSize: 24, fontWeight: '700' },
  button: { minHeight: 44, borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, justifyContent: 'center' },
});
