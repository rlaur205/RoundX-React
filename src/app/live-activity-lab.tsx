import { Redirect, Stack } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { liveFightActivity, type FightSnapshot } from '@/features/live-activities/activity';
import { canFinishDemoEvent, demoEvent, demoEventEndTime, demoUpcoming, demoUpdate, type DemoAction } from '@/features/live-activities/demo';
import { startRemoteActivity } from '@/features/live-activities/remote';
import { useTheme } from '@/theme/ThemeContext';

export default function LiveActivityLabRoute() {
  if (!__DEV__) return <Redirect href="/" />;
  return <LiveActivityLab />;
}

function LiveActivityLab() {
  const { colors } = useTheme();
  const activity = liveFightActivity;
  const eventId = demoEvent.eventId!;
  const [snapshot, setSnapshot] = useState<FightSnapshot | null>(null);
  const [remote, setRemote] = useState<'pending' | 'registered' | 'unavailable' | null>(null);
  const labUrl = process.env.EXPO_PUBLIC_ROUNDX_ACTIVITY_LAB_URL?.trim();
  const [enabled, setEnabled] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const inFlight = useRef(false);

  useEffect(() => {
    if (!activity) return;
    let mounted = true;
    const refresh = async () => {
      if (inFlight.current) return;
      setEnabled(activity.isEnabled());
      try {
        const [current, registration] = await Promise.all([activity.snapshot(eventId), activity.remoteStatus?.(eventId)]);
        if (mounted && !inFlight.current) {
          setSnapshot(current);
          setRemote(registration ?? null);
        }
      } catch (error) {
        if (mounted) setMessage(error instanceof Error ? error.message : String(error));
      }
    };
    void refresh();
    const timer = labUrl ? setInterval(() => {
      if (AppState.currentState === 'active') void refresh();
    }, 2_000) : undefined;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    return () => {
      mounted = false;
      clearInterval(timer);
      subscription.remove();
    };
  }, [activity, eventId, labUrl]);

  async function run(label: string, action: () => Promise<void>) {
    if (inFlight.current || !activity) return;
    inFlight.current = true;
    setPending(true);
    try {
      await action();
      setMessage(label);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    } finally {
      try {
        setSnapshot(await activity.snapshot(eventId));
        setRemote(await activity.remoteStatus?.(eventId) ?? null);
      } catch (error) {
        setMessage(error instanceof Error ? error.message : String(error));
      } finally {
        inFlight.current = false;
        setPending(false);
      }
    }
  }

  const actions: { title: string; action: () => Promise<void>; disabled?: boolean }[] = [];
  const bout = snapshot?.bout;
  if (activity && !snapshot) {
    actions.push({
      title: 'Iniciar evento de prueba', disabled: !enabled,
      action: () => activity.start(demoEvent, demoUpcoming()),
    });
  }
  if (activity?.startRemote && !snapshot && labUrl) {
    actions.push({
      title: 'Iniciar prueba remota APNs', disabled: !enabled,
      action: () => startRemoteActivity(labUrl, eventId),
    });
  }
  if (activity && remote) {
    actions.push({ title: 'Retirar actividad', action: () => activity.dismiss(eventId) });
  }
  if (activity && snapshot && bout && !remote) {
    const add = (title: string, step: DemoAction) => {
      actions.push({ title, action: () => activity.update(eventId, demoUpdate(snapshot, step)) });
    };
    switch (snapshot.phase) {
      case 'upcoming':
        add('Confirmar inicio del combate', 'startBout');
        break;
      case 'live':
        add('Interrumpir combate', 'pause');
        add('Confirmar fin del round', 'bell');
        add('Resincronizar · 1:54', 'resync');
        add('Resincronizar · 0:05', 'nearBell');
        add('Confirmar victoria por sumisión', 'submission');
        break;
      case 'intermission':
        add('Confirmar inicio del siguiente round', 'startRound');
        break;
      case 'paused':
        if (snapshot.awaitingDecision) {
          add('Confirmar decisión', 'decision');
        } else {
          add('Reanudar combate', 'resume');
          add('Resincronizar pausa · 1:54', 'resync');
          add('Confirmar fin del round', 'bell');
        }
        add('Confirmar victoria por sumisión', 'submission');
        break;
      case 'finished':
        if (canFinishDemoEvent(snapshot)) {
          actions.push({
            title: 'Confirmar fin del evento',
            action: () => activity.finishEvent(eventId, demoEventEndTime(snapshot)),
          });
        } else {
          add('Confirmar inicio del siguiente combate', 'startBout');
        }
        break;
    }
    actions.push({
      title: 'Enviar muestra antigua',
      action: () => activity.update(eventId, { ...snapshot, sampledAtMs: snapshot.sampledAtMs - 1 }),
    }, {
      title: 'Retirar actividad',
      action: () => activity.dismiss(eventId),
    });
  }

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Stack.Screen options={{ title: 'Live Activity Lab' }} />
      <Text style={[styles.title, { color: colors.textPrimary }]}>{bout ? `${bout.left.shortName} / ${bout.right.shortName}` : demoEvent.event}</Text>
      <Text style={[styles.body, { color: colors.textSecondary }]}>
        {!activity ? 'Abre esta ruta en una compilación nativa de RoundX para iOS.'
          : !enabled ? 'Activa las Live Activities de RoundX en Ajustes de iOS.'
          : 'Datos simulados. La misma actividad pasa del primer combate, con retratos grandes, al segundo, con retratos compactos.'}
      </Text>
      {remote && <Text accessibilityLiveRegion="polite" style={[styles.body, { color: colors.textSecondary }]}>
        {remote === 'registered' ? 'Token registrado. Ya puedes enviar el primer paso desde el Mac.'
          : remote === 'pending' ? 'Registrando actividad con el Worker…' : 'El Worker no aceptó el registro.'}
      </Text>}
      {actions.map(({ title, disabled, action }) => (
        <Pressable
          key={title} accessibilityRole="button" disabled={pending || disabled}
          onPress={() => void run(title, action)}
          style={[styles.button, { borderColor: colors.borderStrong }, (pending || disabled) && styles.disabled]}
        >
          <Text style={{ color: colors.textPrimary }}>{title}</Text>
        </Pressable>
      ))}
      <Text accessibilityLiveRegion="polite" style={[styles.body, { color: colors.textSecondary }]}>{message}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 10 },
  title: { fontSize: 24, fontWeight: '700' },
  body: { fontSize: 15, lineHeight: 21 },
  button: { minHeight: 44, borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, justifyContent: 'center' },
  disabled: { opacity: 0.42 },
});
