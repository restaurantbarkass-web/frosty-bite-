import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles } from 'lucide-react';
import { usePremiumMode } from '../context/PremiumModeContext';
import { usePerformanceTier } from '../context/PerformanceTierContext';
import { UNIVERSAL_LOGO_URL } from '../constants/logo';
import { LuxuryCrownIcon } from './ui/LuxuryCrownIcon';

interface GoldParticle {
  id: number;
  left: string;
  top: string;
  size: number;
  dx: number;
  dy: number;
  delay: number;
  duration: number;
}

const GOLD_PARTICLES: GoldParticle[] = [
  { id: 1, left: '12%', top: '76%', size: 4, dx: 24, dy: -160, delay: 0.02, duration: 0.95 },
  { id: 2, left: '22%', top: '68%', size: 3, dx: -18, dy: -130, delay: 0.08, duration: 0.85 },
  { id: 3, left: '34%', top: '82%', size: 5, dx: 30, dy: -185, delay: 0.04, duration: 1.0 },
  { id: 4, left: '46%', top: '72%', size: 4, dx: -12, dy: -155, delay: 0.1, duration: 0.9 },
  { id: 5, left: '58%', top: '78%', size: 6, dx: 18, dy: -195, delay: 0.05, duration: 1.05 },
  { id: 6, left: '68%', top: '66%', size: 3, dx: -25, dy: -140, delay: 0.12, duration: 0.88 },
  { id: 7, left: '79%', top: '80%', size: 5, dx: 22, dy: -175, delay: 0.06, duration: 0.96 },
  { id: 8, left: '88%', top: '70%', size: 4, dx: -20, dy: -145, delay: 0.09, duration: 0.92 },
  { id: 9, left: '16%', top: '34%', size: 3, dx: 28, dy: -90, delay: 0.14, duration: 0.82 },
  { id: 10, left: '28%', top: '42%', size: 4, dx: -16, dy: -105, delay: 0.07, duration: 0.88 },
  { id: 11, left: '72%', top: '36%', size: 4, dx: 20, dy: -110, delay: 0.11, duration: 0.9 },
  { id: 12, left: '84%', top: '44%', size: 3, dx: -24, dy: -95, delay: 0.05, duration: 0.84 },
];

export const PremiumTransitionOverlay: React.FC = () => {
  const { isTransitioning, transitionPhase, transitionDirection } = usePremiumMode();
  const { reduceMotion, disableHeavyEffects } = usePerformanceTier();

  const isToPremium = transitionDirection === 'to-premium';

  const veilBackground = useMemo(() => {
    if (isToPremium) {
      return 'radial-gradient(circle at 50% 42%, rgba(244,217,154,0.28) 0%, rgba(255,249,245,0.96) 58%, #FAF8F5 100%)';
    }
    return 'radial-gradient(circle at 50% 45%, rgba(231,106,84,0.14) 0%, rgba(250,248,245,0.97) 56%, #FAF8F5 100%)';
  }, [isToPremium]);

  const showSweep = !reduceMotion && (transitionPhase === 'reveal' || transitionPhase === 'brand');
  const showBrand = transitionPhase === 'brand' || transitionPhase === 'transform';
  const activeParticles = reduceMotion ? [] : disableHeavyEffects ? GOLD_PARTICLES.slice(0, 6) : GOLD_PARTICLES;

  return (
    <AnimatePresence>
      {isTransitioning && (
        <motion.div
          key="premium-cinematic-overlay"
          role="status"
          aria-live="polite"
          aria-label={isToPremium ? 'Highlighting Luxury Collection' : 'Returning to Everyday Collection'}
          initial={{ opacity: 0 }}
          animate={{ opacity: transitionPhase === 'transform' ? 0 : 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: transitionPhase === 'transform' ? 0.36 : 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden select-none pointer-events-auto"
          style={{
            background: veilBackground,
            willChange: 'opacity',
          }}
        >
          {/* Ambient radial golden / warm core glow */}
          <motion.div
            initial={{ opacity: 0, scale: 0.72 }}
            animate={{
              opacity: transitionPhase === 'preparation' ? 0.45 : transitionPhase === 'transform' ? 0 : 0.85,
              scale: transitionPhase === 'reveal' || transitionPhase === 'brand' ? 1.15 : 1,
            }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="absolute w-[340px] h-[340px] sm:w-[520px] sm:h-[520px] rounded-full pointer-events-none"
            style={{
              background: isToPremium
                ? 'radial-gradient(circle, rgba(216,181,109,0.28) 0%, rgba(244,217,154,0.12) 45%, transparent 70%)'
                : 'radial-gradient(circle, rgba(231,106,84,0.18) 0%, rgba(216,181,109,0.08) 45%, transparent 70%)',
              willChange: 'transform, opacity',
            }}
          />

          {/* Sweeping Golden Light Beam */}
          {showSweep && (
            <motion.div
              key="golden-light-sweep"
              initial={{ x: '-120%', opacity: 0 }}
              animate={{ x: '220%', opacity: [0, 0.85, 0.85, 0] }}
              transition={{ duration: 0.82, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-y-0 w-44 sm:w-72 pointer-events-none"
              style={{
                background: isToPremium
                  ? 'linear-gradient(90deg, transparent, rgba(244,217,154,0.35), rgba(216,181,109,0.45), transparent)'
                  : 'linear-gradient(90deg, transparent, rgba(231,106,84,0.12), rgba(216,181,109,0.2), transparent)',
                transform: 'skewX(-18deg)',
                willChange: 'transform, opacity',
              }}
            />
          )}

          {/* Metallic Gold Particles */}
          {isToPremium && activeParticles.length > 0 && (transitionPhase === 'reveal' || transitionPhase === 'brand') && (
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              {activeParticles.map((p) => (
                <motion.span
                  key={p.id}
                  initial={{ opacity: 0, scale: 0.4, x: 0, y: 0 }}
                  animate={{
                    opacity: [0, 0.95, 0.7, 0],
                    scale: [0.4, 1.15, 0.9, 0.3],
                    x: p.dx,
                    y: p.dy,
                  }}
                  transition={{
                    duration: p.duration,
                    delay: p.delay,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="absolute rounded-full"
                  style={{
                    left: p.left,
                    top: p.top,
                    width: `${p.size}px`,
                    height: `${p.size}px`,
                    background: 'radial-gradient(circle, #FFF3D1 0%, #D8B56D 55%, #9B7737 100%)',
                    boxShadow: '0 0 10px rgba(216,181,109,0.8)',
                    willChange: 'transform, opacity',
                  }}
                />
              ))}
            </div>
          )}

          {/* Brand Reveal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 12 }}
            animate={
              showBrand
                ? { opacity: transitionPhase === 'transform' ? 0 : 1, scale: transitionPhase === 'transform' ? 1.04 : 1, y: 0 }
                : { opacity: 0.35, scale: 0.95, y: 8 }
            }
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex flex-col items-center text-center px-6 max-w-lg"
            style={{ willChange: 'transform, opacity' }}
          >
            <div
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-full p-[2px] mb-5 shadow-xl"
              style={{
                background: isToPremium
                  ? 'linear-gradient(135deg, #9B7737, #F4D99A, #D8B56D)'
                  : 'linear-gradient(135deg, #E76A54, #D8B56D)',
              }}
            >
              <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center bg-white">
                <img
                  src={UNIVERSAL_LOGO_URL}
                  alt="Frosty Bite"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 mb-3">
              <span
                className="h-[1px] w-8 sm:w-12"
                style={{
                  background: isToPremium
                    ? 'linear-gradient(90deg, transparent, #9B7737)'
                    : 'linear-gradient(90deg, transparent, #E76A54)',
                }}
              />
              {isToPremium ? (
                <LuxuryCrownIcon size={16} />
              ) : (
                <Sparkles
                  size={14}
                  style={{ color: '#E76A54' }}
                />
              )}
              <span
                className="h-[1px] w-8 sm:w-12"
                style={{
                  background: isToPremium
                    ? 'linear-gradient(90deg, #9B7737, transparent)'
                    : 'linear-gradient(90deg, #E76A54, transparent)',
                }}
              />
            </div>

            <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.42em] mb-2 text-[#4A2E2A]">
              FROSTY BITE
            </p>

            {isToPremium ? (
              <h2
                className="font-serif text-2xl sm:text-4xl font-bold tracking-[0.06em] uppercase leading-tight bg-clip-text text-transparent"
                style={{
                  backgroundImage: 'linear-gradient(110deg, #4A2E2A 0%, #9B7737 35%, #D8B56D 52%, #9B7737 70%, #4A2E2A 100%)',
                  backgroundSize: '200% auto',
                  animation: reduceMotion || disableHeavyEffects ? 'none' : 'shimmer 1.1s linear infinite',
                }}
              >
                PREMIUM COLLECTION
                <LuxuryCrownIcon size={24} className="inline-block ml-2 -mt-1" />
              </h2>
            ) : (
              <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-wide text-[#4A2E2A] leading-tight">
                Everyday Collection
              </h2>
            )}

            <p className="mt-2.5 text-xs tracking-wide font-medium text-stone-600">
              {isToPremium
                ? 'Highlighting signature luxury creations'
                : 'Returning to freshly baked everyday favorites'}
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default PremiumTransitionOverlay;
