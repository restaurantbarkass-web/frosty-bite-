import React from 'react';
import { motion } from 'motion/react';
import { Crown } from 'lucide-react';
import { usePremiumMode } from '../context/PremiumModeContext';
import { StorefrontMode } from '../utils/productModeFilter';
import { cn } from '../lib/utils';
import { LuxuryCrownIcon } from './ui/LuxuryCrownIcon';

interface ModeSwitcherProps {
  variant?: 'bar' | 'account';
  className?: string;
}

export const ModeSwitcher: React.FC<ModeSwitcherProps> = ({
  variant = 'bar',
  className,
}) => {
  const { mode, isPremiumMode, isTransitioning, switchMode } = usePremiumMode();

  const handleSelect = (target: StorefrontMode) => {
    if (isTransitioning || mode === target) return;
    switchMode(target);
  };

  if (variant === 'account') {
    return (
      <div
        className={cn(
          'rounded-2xl sm:rounded-[2rem] border border-stone-200/80 bg-white text-stone-900 shadow-xs p-4 sm:p-6 transition-colors duration-300',
          className
        )}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2">
              <Crown
                size={15}
                className={isPremiumMode ? 'text-[#9B7737]' : 'text-[#E76A54]'}
              />
              <span
                className={cn(
                  'text-[10px] font-black uppercase tracking-[0.2em]',
                  isPremiumMode ? 'text-[#9B7737]' : 'text-[#E76A54]'
                )}
              >
                Shopping Experience
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-bold tracking-tight text-stone-900">
              {isPremiumMode ? (
                <span className="inline-flex items-center gap-1.5">
                  <span>Premium Luxury Collection</span>
                  <LuxuryCrownIcon size={16} />
                </span>
              ) : (
                'Everyday Bakery Collection'
              )}
            </h3>
            <p className="text-xs leading-relaxed text-stone-500">
              {isPremiumMode
                ? 'Viewing signature couture cakes with glowing gold premium badges.'
                : 'Viewing daily classics alongside glowing premium cakes. Switch anytime without losing your cart.'}
            </p>
          </div>

          <div
            role="group"
            aria-label="Storefront Experience Mode"
            className="relative grid grid-cols-2 p-1 rounded-2xl border border-stone-200 bg-[#FAF8F5] shrink-0 w-full sm:w-[290px]"
          >
            <button
              type="button"
              disabled={isTransitioning}
              onClick={() => handleSelect('normal')}
              aria-pressed={!isPremiumMode}
              className={cn(
                'relative z-10 py-2.5 px-3 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60',
                !isPremiumMode
                  ? 'text-white'
                  : 'text-stone-600 hover:text-stone-900'
              )}
            >
              {!isPremiumMode && (
                <motion.div
                  layoutId="account-mode-pill"
                  transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                  className="absolute inset-0 rounded-xl bg-[#4A2E2A] shadow-sm -z-10"
                />
              )}
              <span>Everyday</span>
            </button>

            <button
              type="button"
              disabled={isTransitioning}
              onClick={() => handleSelect('premium')}
              aria-pressed={isPremiumMode}
              className={cn(
                'relative z-10 py-2.5 px-3 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60',
                isPremiumMode
                  ? 'text-[#1c1917]'
                  : 'text-stone-700 hover:text-stone-950'
              )}
            >
              {isPremiumMode && (
                <motion.div
                  layoutId="account-mode-pill"
                  transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#9B7737] via-[#D8B56D] to-[#F4D99A] shadow-[0_4px_14px_rgba(216,181,109,0.4)] -z-10"
                />
              )}
              <LuxuryCrownIcon size={14} />
              <span>Luxury</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Default: Storefront Bar Variant (Always matches warm light Everyday UI)
  return (
    <div
      className={cn(
        'w-full px-4 sm:px-6 pt-2.5 pb-1.5 bg-[#FAF8F5] transition-colors duration-300',
        className
      )}
    >
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Collection Mode Switcher"
          className="relative grid grid-cols-2 w-full sm:w-auto sm:min-w-[360px] p-1 rounded-2xl border border-stone-200/90 bg-white shadow-2xs"
        >
          <button
            type="button"
            disabled={isTransitioning}
            onClick={() => handleSelect('normal')}
            aria-pressed={!isPremiumMode}
            className={cn(
              'relative z-10 py-2 px-3 sm:px-5 rounded-xl text-[11px] sm:text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer select-none disabled:cursor-wait',
              !isPremiumMode
                ? 'text-white'
                : 'text-stone-600 hover:text-stone-900'
            )}
          >
            {!isPremiumMode && (
              <motion.div
                layoutId="storefront-mode-pill"
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                className="absolute inset-0 rounded-xl bg-[#4A2E2A] shadow-xs -z-10"
              />
            )}
            <span className="truncate">Everyday Collection</span>
          </button>

          <button
            type="button"
            disabled={isTransitioning}
            onClick={() => handleSelect('premium')}
            aria-pressed={isPremiumMode}
            className={cn(
              'relative z-10 py-2 px-3 sm:px-5 rounded-xl text-[11px] sm:text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer select-none disabled:cursor-wait',
              isPremiumMode
                ? 'text-[#1c1917]'
                : 'text-stone-700 hover:text-stone-950'
            )}
          >
            {isPremiumMode && (
              <motion.div
                layoutId="storefront-mode-pill"
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#9B7737] via-[#D8B56D] to-[#F4D99A] shadow-[0_4px_14px_rgba(216,181,109,0.4)] -z-10"
              />
            )}
            <span className="truncate">Luxury Collection</span>
          </button>
        </div>

        <div className="hidden md:flex items-center gap-2 text-xs">
          <span
            className={cn(
              'w-2 h-2 rounded-full',
              isPremiumMode ? 'bg-[#D8B56D] shadow-[0_0_8px_rgba(216,181,109,0.8)]' : 'bg-[#E76A54]'
            )}
          />
          <span className="text-stone-500 font-medium">
            {isPremiumMode ? 'Luxury Creations Highlighted' : 'Everyday Collection Active'}
          </span>
        </div>
      </div>
    </div>
  );
};

export default ModeSwitcher;
