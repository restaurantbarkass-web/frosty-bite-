import React, { Suspense, lazy, useState } from 'react';
import { Gift } from 'lucide-react';
import { cn } from '../lib/utils';
import { usePerformanceTier } from '../context/PerformanceTierContext';

const LazyLottiePlayer = lazy(async () => {
  const [{ default: Lottie }, { default: offerAnim }] = await Promise.all([
    import('lottie-react'),
    import('../assets/offer.json')
  ]);
  return {
    default: ({ loop, autoplay, className }: { loop: boolean; autoplay: boolean; className: string }) => (
      <Lottie animationData={offerAnim} loop={loop} autoplay={autoplay} className={className} />
    ),
  };
});

interface LottieOfferButtonProps {
  active: boolean;
  onClick?: () => void;
  className?: string;
}

export const LottieOfferButton: React.FC<LottieOfferButtonProps> = React.memo(({ active, onClick, className }) => {
  const { reduceMotion, disableHeavyEffects } = usePerformanceTier();
  const [enableLottie, setEnableLottie] = useState(false);

  const shouldRenderLottie = !reduceMotion && !disableHeavyEffects && (enableLottie || active);

  const handleInternalClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onClick) onClick();
  };

  return (
    <div className={cn("relative flex flex-col items-center", className)}>
      <button
        type="button"
        onClick={handleInternalClick}
        onMouseEnter={() => {
          if (!reduceMotion && !disableHeavyEffects) setEnableLottie(true);
        }}
        className={cn(
          "relative flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 rounded-[2rem] transition-all duration-300 overflow-hidden cursor-pointer transform-gpu active:scale-90",
          !reduceMotion && "md:hover:scale-[1.04]",
          active 
            ? "bg-stone-900 shadow-[0_15px_35px_rgba(231,106,84,0.35)] border border-primary/40 text-white"
            : "bg-white hover:bg-stone-50 border border-stone-200 hover:border-stone-300 shadow-sm text-stone-700"
        )}
      >
        {/* Mesh Gradient Background (Active Only, GPU composited) */}
        {active && (
          <div className="absolute inset-0 overflow-hidden rounded-[2rem]">
            <div className="absolute -inset-[100%] bg-gradient-to-tr from-primary via-orange-400 to-amber-300 opacity-90 blur-[16px]" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.4),transparent_50%)]" />
            <div className="absolute inset-0 bg-gradient-to-b from-transparent to-stone-900/20" />
          </div>
        )}

        {!active && (
          <div className="absolute inset-0 bg-gradient-to-tr from-stone-50/50 to-transparent pointer-events-none" />
        )}

        {/* Lazy Lottie Icon activated on hover/active with crisp SVG fallback */}
        <div className="relative z-10 flex items-center justify-center">
          {shouldRenderLottie ? (
            <Suspense fallback={<Gift className={cn("w-6 h-6", active ? "text-white" : "text-[#E76A54]")} />}>
              <LazyLottiePlayer
                loop={!reduceMotion}
                autoplay={!reduceMotion}
                className="w-10 h-10 sm:w-12 sm:h-12 transform scale-125"
              />
            </Suspense>
          ) : (
            <Gift className={cn("w-6 h-6 transition-transform duration-200", active ? "text-white scale-110" : "text-[#E76A54]")} />
          )}
        </div>

        {/* Small "ELITE" Badge */}
        {!active && (
          <span className="absolute -top-1 -right-1 bg-primary text-white text-[7px] font-black italic px-2 py-0.5 rounded-full shadow-lg border border-white/20 tracking-tighter">
            ELITE
          </span>
        )}
      </button>

      <span className={cn(
        "text-[8px] mt-2 uppercase font-black tracking-[0.3em] transition-colors duration-300",
        active ? "text-primary italic translate-y-0.5" : "text-zinc-500"
      )}>
        Offers
      </span>
    </div>
  );
});

LottieOfferButton.displayName = 'LottieOfferButton';
