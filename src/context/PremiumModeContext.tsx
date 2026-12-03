import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import { StorefrontMode } from '../utils/productModeFilter';

export type TransitionPhase = 'idle' | 'preparation' | 'reveal' | 'brand' | 'transform';
export type TransitionDirection = 'to-premium' | 'to-normal' | null;

const STORAGE_KEY = 'frostybite_store_mode';

interface PremiumModeContextValue {
  mode: StorefrontMode;
  isPremiumMode: boolean;
  isTransitioning: boolean;
  transitionPhase: TransitionPhase;
  transitionDirection: TransitionDirection;
  switchMode: (targetMode: StorefrontMode) => void;
  toggleMode: () => void;
}

const PremiumModeContext = createContext<PremiumModeContextValue | undefined>(undefined);

const readPersistedMode = (): StorefrontMode => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'premium' || saved === 'normal') {
        return saved;
      }
    }
  } catch {
    // Ignore storage access errors in sandboxed WebViews
  }
  return 'normal';
};

const writePersistedMode = (nextMode: StorefrontMode) => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, nextMode);
    }
  } catch {
    // Ignore storage access errors
  }
};

const shouldReduceMotion = (): boolean => {
  if (typeof window === 'undefined') return false;
  try {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const lowPerfTier = document.documentElement?.classList?.contains('perf-tier-low');
    return Boolean(prefersReduced || lowPerfTier);
  } catch {
    return false;
  }
};

export const PremiumModeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Cold launch silently restores persisted mode without triggering cinematic overlay
  const [mode, setMode] = useState<StorefrontMode>(() => readPersistedMode());
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [transitionPhase, setTransitionPhase] = useState<TransitionPhase>('idle');
  const [transitionDirection, setTransitionDirection] = useState<TransitionDirection>(null);

  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  // Sync HTML data attribute for CSS hooks and debugging
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.storeMode = mode;
    }
  }, [mode]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, [clearTimers]);

  const switchMode = useCallback(
    (targetMode: StorefrontMode) => {
      // Lock accidental double-switches or redundant switches
      if (targetMode === mode || isTransitioning) return;

      clearTimers();
      const direction: TransitionDirection = targetMode === 'premium' ? 'to-premium' : 'to-normal';

      try {
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(12);
        }
      } catch {
        // Ignore haptics unsupported
      }

      // Accessible reduced-motion / low-tier device fallback
      if (shouldReduceMotion()) {
        setIsTransitioning(true);
        setTransitionDirection(direction);
        setTransitionPhase('preparation');

        const t1 = window.setTimeout(() => {
          setMode(targetMode);
          writePersistedMode(targetMode);
          setTransitionPhase('transform');
        }, 110);

        const t2 = window.setTimeout(() => {
          setIsTransitioning(false);
          setTransitionPhase('idle');
          setTransitionDirection(null);
        }, 260);

        timersRef.current.push(t1, t2);
        return;
      }

      // 4-Phase Cinematic Transition Engine (~1.35s total, 60fps GPU composited)
      // Phase 1: Transformation Preparation (0ms)
      setIsTransitioning(true);
      setTransitionDirection(direction);
      setTransitionPhase('preparation');

      // Phase 2: Golden Reveal (220ms)
      const tPhase2 = window.setTimeout(() => {
        setTransitionPhase('reveal');
      }, 220);

      // Phase 3: Brand Reveal (500ms)
      const tPhase3 = window.setTimeout(() => {
        setTransitionPhase('brand');
      }, 500);

      // Apply underlying theme & catalog swap behind opaque reveal (760ms)
      const tSwap = window.setTimeout(() => {
        setMode(targetMode);
        writePersistedMode(targetMode);
      }, 760);

      // Phase 4: Store Transformation & Veil Dissolve (980ms)
      const tPhase4 = window.setTimeout(() => {
        setTransitionPhase('transform');
      }, 980);

      // End transition & unlock interaction (1350ms)
      const tEnd = window.setTimeout(() => {
        setIsTransitioning(false);
        setTransitionPhase('idle');
        setTransitionDirection(null);
      }, 1350);

      timersRef.current.push(tPhase2, tPhase3, tSwap, tPhase4, tEnd);
    },
    [mode, isTransitioning, clearTimers]
  );

  const toggleMode = useCallback(() => {
    switchMode(mode === 'premium' ? 'normal' : 'premium');
  }, [mode, switchMode]);

  const value = useMemo<PremiumModeContextValue>(
    () => ({
      mode,
      isPremiumMode: mode === 'premium',
      isTransitioning,
      transitionPhase,
      transitionDirection,
      switchMode,
      toggleMode,
    }),
    [mode, isTransitioning, transitionPhase, transitionDirection, switchMode, toggleMode]
  );

  return <PremiumModeContext.Provider value={value}>{children}</PremiumModeContext.Provider>;
};

export const usePremiumMode = (): PremiumModeContextValue => {
  const ctx = useContext(PremiumModeContext);
  if (!ctx) {
    throw new Error('usePremiumMode must be used within a PremiumModeProvider');
  }
  return ctx;
};
