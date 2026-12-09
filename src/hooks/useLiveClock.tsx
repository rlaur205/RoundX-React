import React, { createContext, useContext, useEffect, useState } from 'react';

import { useSettings } from '@/hooks/useSettings';

const LiveClockElapsedContext = createContext<number>(0);

export function LiveClockProvider({ children }: { children: React.ReactNode }) {
  const { settings } = useSettings();
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    const step = settings.dataSaver ? 5 : 1;
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + step);
    }, step * 1000);
    return () => clearInterval(timer);
  }, [settings.dataSaver]);

  return (
    <LiveClockElapsedContext.Provider value={elapsedSeconds}>
      {children}
    </LiveClockElapsedContext.Provider>
  );
}

export function useLiveClock(
  initialSeconds: number | undefined,
  isLive: boolean
): number {
  const elapsedSeconds = useContext(LiveClockElapsedContext);
  const baseSeconds = initialSeconds ?? 0;

  if (!isLive || baseSeconds <= 0) return baseSeconds;
  const remaining = baseSeconds - (elapsedSeconds % 300);
  return remaining > 0 ? remaining : remaining + 300;
}
