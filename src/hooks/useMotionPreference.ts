import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

export function useMotionPreference() {
  const initial = useReducedMotion();
  const [reduced, setReduced] = useState(initial);

  useEffect(() => {
    let active = true;
    let receivedChange = false;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => {
      receivedChange = true;
      setReduced(value);
    });

    AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (active && !receivedChange) setReduced(value);
    }).catch(() => {});

    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return reduced;
}
