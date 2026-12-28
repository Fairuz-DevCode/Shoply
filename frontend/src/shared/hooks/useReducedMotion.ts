import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/**
 * Respects system prefers-reduced-motion across native (iOS/Android) and Expo Web.
 */
export const useReducedMotion = (): boolean => {
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;

    if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      setReducedMotion(mediaQuery.matches);

      const handleChange = (event: MediaQueryListEvent) => {
        if (isMounted) {
          setReducedMotion(event.matches);
        }
      };

      if (typeof mediaQuery.addEventListener === 'function') {
        mediaQuery.addEventListener('change', handleChange);
        return () => {
          isMounted = false;
          mediaQuery.removeEventListener('change', handleChange);
        };
      }
      return () => {
        isMounted = false;
      };
    }

    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (isMounted) {
          setReducedMotion(enabled);
        }
      })
      .catch(() => {});

    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      if (isMounted) {
        setReducedMotion(enabled);
      }
    });

    return () => {
      isMounted = false;
      subscription?.remove?.();
    };
  }, []);

  return reducedMotion;
};
