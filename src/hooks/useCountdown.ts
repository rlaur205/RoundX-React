import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isExpired: boolean;
}

function computeParts(targetMs: number, nowMs: number): CountdownParts {
  const remaining = Number.isFinite(targetMs) ? Math.max(0, targetMs - nowMs) : 0;
  const seconds = Math.ceil(remaining / 1000);
  return {
    days: Math.floor(seconds / 86400),
    hours: Math.floor((seconds % 86400) / 3600),
    minutes: Math.floor((seconds % 3600) / 60),
    seconds: seconds % 60,
    isExpired: remaining === 0,
  };
}

export function useCountdown(targetIso: string | null | undefined, dataSaver = false, visible = true): CountdownParts {
  const target = targetIso ? Date.parse(targetIso) : NaN;
  const [nowMs, setNowMs] = useState(Date.now);

  useEffect(() => {
    if (!visible || !Number.isFinite(target)) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      clearTimeout(timer);
      if (AppState.currentState !== 'active') return;
      const now = Date.now();
      setNowMs(now);
      const remaining = target - now;
      if (remaining <= 0) return;
      const step = remaining > 86400000 ? 60000 : dataSaver ? 5000 : 1000;
      timer = setTimeout(tick, remaining % step || step);
    };

    timer = setTimeout(tick, 0);
    const subscription = AppState.addEventListener('change', tick);
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [visible, target, dataSaver]);

  return computeParts(target, nowMs);
}
