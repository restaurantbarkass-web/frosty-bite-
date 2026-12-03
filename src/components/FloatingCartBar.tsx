import React, { useEffect, useRef, useState } from 'react';
import { ShoppingCart, ArrowRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCartActions, useCartState } from '../context/CartContext';
import { usePerformanceTier } from '../context/PerformanceTierContext';
import { cn } from '../lib/utils';
import { playClickSound } from '../utils/soundEffects';

export interface FloatingCartBarProps {
  /** Whether mobile BottomNav is currently mounted and visible on screen */
  isBottomNavVisible?: boolean;
  /** Route or modal gate (e.g. checkout, payment, product detail, open drawer) */
  isHidden?: boolean;
}

const getReducedMotionPreference = (): boolean => {
  if (typeof window === 'undefined') return false;
  try {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const lowPerfTier = document.documentElement?.classList?.contains('perf-tier-low');
    return Boolean(prefersReduced || lowPerfTier);
  } catch {
    return false;
  }
};

export const FloatingCartBar: React.FC<FloatingCartBarProps> = React.memo(
  ({ isBottomNavVisible = false, isHidden = false }) => {
    const { totalItems, totalPrice, isCartOpen, appliedCoupon } = useCartState();
    const { setIsCartOpen } = useCartActions();
    const { reduceMotion: tierReduceMotion, disableHeavyEffects } = usePerformanceTier();

    const [isDesktop, setIsDesktop] = useState<boolean>(() => {
      if (typeof window === 'undefined' || !window.matchMedia) return false;
      return window.matchMedia('(min-width: 768px)').matches;
    });
    const [systemReducedMotion, setSystemReducedMotion] = useState<boolean>(() =>
      getReducedMotionPreference()
    );
    const prefersReducedMotion = Boolean(systemReducedMotion || tierReduceMotion);
    const [isPulsing, setIsPulsing] = useState(false);

    const prevTotalItemsRef = useRef<number>(totalItems);
    const pulseTimerRef = useRef<number | null>(null);

    // Track desktop breakpoint (md: 768px+) so BottomNav offset only applies on mobile
    useEffect(() => {
      if (typeof window === 'undefined' || !window.matchMedia) return;

      const desktopMq = window.matchMedia('(min-width: 768px)');
      const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');

      const handleDesktopChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
      const handleMotionChange = () => setSystemReducedMotion(getReducedMotionPreference());

      setIsDesktop(desktopMq.matches);
      setSystemReducedMotion(getReducedMotionPreference());

      desktopMq.addEventListener?.('change', handleDesktopChange);
      motionMq.addEventListener?.('change', handleMotionChange);

      return () => {
        desktopMq.removeEventListener?.('change', handleDesktopChange);
        motionMq.removeEventListener?.('change', handleMotionChange);
      };
    }, []);

    const triggerPulse = () => {
      if (getReducedMotionPreference()) return;
      if (pulseTimerRef.current !== null) {
        window.clearTimeout(pulseTimerRef.current);
      }
      setIsPulsing(true);
      pulseTimerRef.current = window.setTimeout(() => {
        setIsPulsing(false);
        pulseTimerRef.current = null;
      }, 320);
    };

    // Animate icon & count when adding more items
    useEffect(() => {
      if (totalItems > prevTotalItemsRef.current && prevTotalItemsRef.current > 0) {
        triggerPulse();
      }
      prevTotalItemsRef.current = totalItems;
    }, [totalItems]);

    // Sync pulse with flying-to-cart particle completion
    useEffect(() => {
      if (typeof window === 'undefined') return;
      const handleCartBounce = () => triggerPulse();
      window.addEventListener('cart-bounce', handleCartBounce);
      return () => {
        window.removeEventListener('cart-bounce', handleCartBounce);
        if (pulseTimerRef.current !== null) {
          window.clearTimeout(pulseTimerRef.current);
        }
      };
    }, []);

    const shouldRender = totalItems > 0 && !isHidden && !isCartOpen;
    // On mobile, sit cleanly above BottomNav when visible; glide down into its slot when hidden or on desktop
    const shouldSitAboveDock = !isDesktop && isBottomNavVisible;

    const handleViewCart = () => {
      try {
        playClickSound(600);
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(10);
        }
      } catch {
        // Ignore haptics/sound unsupported errors
      }
      setIsCartOpen(true);
    };

    return (
      <div
        className={cn(
          'fixed inset-x-3 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:w-full md:max-w-lg z-[45] pointer-events-none',
          'bottom-[max(12px,calc(env(safe-area-inset-bottom,0px)+8px))] md:bottom-6'
        )}
      >
        <AnimatePresence>
          {shouldRender && (
            <motion.div
              key="floating-cart-bar"
              initial={
                prefersReducedMotion
                  ? { opacity: 0, y: shouldSitAboveDock ? -74 : 0, scale: 1 }
                  : { opacity: 0, y: (shouldSitAboveDock ? -74 : 0) + 44, scale: 0.96 }
              }
              animate={{
                opacity: 1,
                y: shouldSitAboveDock ? -74 : 0,
                scale: 1,
              }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: (shouldSitAboveDock ? -74 : 0) + 40, scale: 0.96 }
              }
              transition={
                prefersReducedMotion
                  ? { duration: 0.01 }
                  : { duration: 0.32, ease: [0.16, 1, 0.3, 1] }
              }
              className="pointer-events-auto will-change-transform"
            >
              <button
                type="button"
                onClick={handleViewCart}
                aria-label={`View cart: ${totalItems} ${totalItems === 1 ? 'item' : 'items'}, total ₹${totalPrice}`}
                className={cn(
                  'group relative w-full flex items-center justify-between gap-3 px-3 sm:px-4 py-2 rounded-2xl',
                  disableHeavyEffects
                    ? 'bg-[#FAF8F5]'
                    : 'bg-[#FAF8F5]/95 supports-[backdrop-filter]:bg-white/92 backdrop-blur-2xl',
                  'border border-[#EFE8DD] hover:border-[#E76A54]/40',
                  'shadow-[0_14px_36px_-6px_rgba(44,24,16,0.16),0_4px_14px_rgba(231,106,84,0.14),inset_0_1px_1px_rgba(255,255,255,1)]',
                  'transition-colors duration-200 active:scale-[0.985] cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E76A54]'
                )}
              >
                {/* Top coral rim highlight matching BottomNav aesthetic */}
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-8 h-[1.5px] bg-gradient-to-r from-transparent via-[#E76A54]/35 to-transparent pointer-events-none rounded-full"
                />

                {/* Left: Cart Icon + Quantity & Price Summary */}
                <div className="flex items-center gap-3 min-w-0">
                  <motion.div
                    id="floating-cart-icon"
                    animate={
                      isPulsing && !prefersReducedMotion
                        ? { scale: [1, 1.2, 0.94, 1], rotate: [0, -10, 8, 0] }
                        : { scale: 1, rotate: 0 }
                    }
                    transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                    className="w-10 h-10 rounded-xl bg-[#FFF2EE] border border-[#E76A54]/20 text-[#E76A54] flex items-center justify-center shrink-0 shadow-2xs"
                  >
                    <ShoppingCart size={18} strokeWidth={2.25} />
                  </motion.div>

                  <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <motion.span
                        key={totalItems}
                        initial={prefersReducedMotion ? false : { y: -4, opacity: 0.6 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        className="text-[11px] font-extrabold uppercase tracking-wider text-stone-500 tabular-nums whitespace-nowrap"
                      >
                        {totalItems} {totalItems === 1 ? 'ITEM' : 'ITEMS'}
                      </motion.span>
                      {appliedCoupon && (
                        <>
                          <span aria-hidden="true" className="text-stone-300 text-[10px]">
                            ·
                          </span>
                          <span className="text-[10px] font-bold text-emerald-700 truncate">
                            {appliedCoupon.code}
                          </span>
                        </>
                      )}
                    </div>

                    <motion.span
                      key={totalPrice}
                      initial={prefersReducedMotion ? false : { scale: 1.07 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className="text-sm sm:text-base font-black text-stone-900 leading-tight tabular-nums whitespace-nowrap"
                    >
                      ₹{totalPrice}
                    </motion.span>
                  </div>
                </div>

                {/* Right: Primary VIEW CART CTA */}
                <span className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 sm:px-5 rounded-xl bg-[#E76A54] group-hover:bg-[#d65943] text-white text-xs font-extrabold uppercase tracking-wider whitespace-nowrap shrink-0 shadow-[0_6px_16px_rgba(231,106,84,0.3)] transition-colors">
                  <span>VIEW CART</span>
                  <ArrowRight
                    size={15}
                    strokeWidth={2.5}
                    className="transition-transform duration-200 group-hover:translate-x-0.5"
                  />
                </span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }
);

FloatingCartBar.displayName = 'FloatingCartBar';

export default FloatingCartBar;
