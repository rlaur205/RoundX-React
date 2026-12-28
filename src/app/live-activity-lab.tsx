import { Redirect, Stack } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { liveFightActivity } from '@/features/live-activities/activity';
import { demoFight, sampleDemo } from '@/features/live-activities/demo';
import { useTheme } from '@/theme/ThemeContext';

export default function LiveActivityLabRoute() {
  if (!__DEV__) return <Redirect href="/" />;
  return <LiveActivityLab />;
}

function LiveActivityLab() {
  const { colors } = useTheme();
  const [active, setActive] = useState<string[]>([]);
  const [enabled, setEnabled] = useState(false);
  const [compact, setCompact] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const inFlight = useRef(false);

  useEffect(() => {
    const activity = liveFightActivity;
    if (!activity) return;
    const refresh = () => {
      setEnabled(activity.isEnabled());
      setActive(activity.activeFightIds());
    };
    refresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => subscription.remove();
  }, []);

  const fixture = demoFight(compact);
  const isRunning = active.includes(fixture.fightId);

  async function run(label: string, action: () => Promise<void>) {
    if (inFlight.current) return;
    inFlight.current = true;
    setPending(true);
    try {
      await action();
      setMessage(label);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    } finally {
      setActive(liveFightActivity?.activeFightIds() ?? []);
      setPending(false);
      inFlight.current = false;
    }
  }

  const activity = liveFightActivity;
  const actions = activity ? [
    {
      title: 'Iniciar · Próximo', disabled: !enabled || isRunning,
      action: () => activity.start(fixture, sampleDemo('upcoming', fixture)),
    },
    {
      title: 'Actualizar · En directo', disabled: !isRunning,
      action: () => activity.update(fixture.fightId, sampleDemo('live', fixture)),
    },
    {
      title: 'Resincronizar · 1:54', disabled: !isRunning,
      action: () => activity.update(fixture.fightId, sampleDemo('resync', fixture)),
    },
    {
      title: 'Actualizar · Descanso', disabled: !isRunning,
      action: () => activity.update(fixture.fightId, sampleDemo('intermission', fixture)),
    },
    {
      title: 'Finalizar · Conservar resultado', disabled: !isRunning,
      action: () => activity.end(fixture.fightId, sampleDemo('finished', fixture)),
    },
    {
      title: 'Finalizar · Retirar de inmediato', disabled: !isRunning,
      action: () => activity.end(fixture.fightId, sampleDemo('finished', fixture), true),
    },
  ] : [];

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Stack.Screen options={{ title: 'Live Activity Lab' }} />
      <Text style={[styles.title, { color: colors.textPrimary }]}>{fixture.left.shortName} / {fixture.right.shortName}</Text>
      <Text style={[styles.body, { color: colors.textSecondary }]}>
        {!activity ? 'Abre esta ruta en una compilación nativa de RoundX para iOS.'
          : !enabled ? 'Activa las Live Activities de RoundX en Ajustes de iOS.'
          : 'Datos simulados. Tras iniciar, bloquea el iPhone o vuelve a Inicio para ver la actividad.'}
      </Text>
      {activity && (
        <>
          <View style={styles.variants}>
            {([false, true] as const).map((value) => (
              <Pressable
                key={String(value)} accessibilityRole="button" accessibilityState={{ selected: compact === value }}
                disabled={pending} onPress={() => setCompact(value)}
                style={[styles.button, { borderColor: compact === value ? colors.textPrimary : colors.borderStrong }]}
              >
                <Text style={{ color: colors.textPrimary }}>{value ? 'Retratos compactos' : 'Retratos grandes'}</Text>
              </Pressable>
            ))}
          </View>
          {actions.map(({ title, disabled, action }) => (
            <Pressable
              key={title} accessibilityRole="button" disabled={pending || disabled}
              onPress={() => void run(title, action)}
              style={[styles.button, { borderColor: colors.borderStrong }, (pending || disabled) && styles.disabled]}
            >
              <Text style={{ color: colors.textPrimary }}>{title}</Text>
            </Pressable>
          ))}
        </>
      )}
      <Text accessibilityLiveRegion="polite" style={[styles.body, { color: colors.textSecondary }]}>{message}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 10 },
  title: { fontSize: 24, fontWeight: '700' },
  body: { fontSize: 15, lineHeight: 21 },
  variants: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 6 },
  button: { minHeight: 44, borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, justifyContent: 'center' },
  disabled: { opacity: 0.42 },
});
