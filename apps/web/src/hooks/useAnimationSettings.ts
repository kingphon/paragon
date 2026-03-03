import { useSyncExternalStore } from 'react';
import { trpc } from '@/lib/trpc';

const reducedMotionMQ =
  typeof window !== 'undefined'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

function subscribePrefersReducedMotion(callback: () => void) {
  reducedMotionMQ?.addEventListener('change', callback);
  return () => reducedMotionMQ?.removeEventListener('change', callback);
}

function getReducedMotion() {
  return reducedMotionMQ?.matches ?? false;
}

export function useAnimationSettings() {
  const { data: settings } = trpc.settings.get.useQuery(undefined, {
    staleTime: 60_000,
  });

  const prefersReducedMotion = useSyncExternalStore(
    subscribePrefersReducedMotion,
    getReducedMotion,
    () => false, // SSR fallback
  );

  return {
    animationsEnabled:
      (settings?.animationsEnabled ?? true) && !prefersReducedMotion,
    soundEnabled: settings?.soundEnabled ?? true,
  };
}
