import React, { useState, useEffect } from 'react';
import { Sparkles, Heart } from 'lucide-react';

interface LoadingScreenProps {
  fullScreen?: boolean;
  message?: string;
}

const MESSAGES = [
  "Preparing the finest artisan treats...",
  "Warming the stone ovens...",
  "Whipping fresh velvety frosting...",
  "Selecting organic vanilla & cocoa...",
  "Adding the finishing sprinkle of magic..."
];

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ fullScreen = true, message }) => {
  const [msgIndex, setMsgIndex] = useState(0);
  const [reduceMotion] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      return Boolean(
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
        document.documentElement.classList.contains('perf-tier-low')
      );
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (message) return;
    const interval = setInterval(() => {
      setMsgIndex((prev) => (prev + 1) % MESSAGES.length);
    }, 2400);
    return () => clearInterval(interval);
  }, [message]);

  const activeMessage = message || MESSAGES[msgIndex];

  return (
    <div
      className={`${
        fullScreen ? 'fixed inset-0 z-[100]' : 'w-full h-full min-h-[400px]'
      } flex flex-col items-center justify-center bg-[#FAF8F5] text-stone-900 overflow-hidden select-none`}
    >
      {/* Ambient Warm Gradients */}
      {!reduceMotion && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-gradient-to-br from-orange-200/45 via-[#E76A54]/15 to-transparent blur-3xl opacity-60" />
          <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-gradient-to-tl from-amber-200/45 via-orange-100/25 to-transparent blur-3xl opacity-60" />
        </div>
      )}

      <div className="relative flex flex-col items-center max-w-sm w-full px-6 z-10">
        <div className="relative w-36 h-36 flex items-center justify-center mb-6">
          <div
            className={`relative w-24 h-24 rounded-3xl bg-gradient-to-br from-white via-orange-50/70 to-amber-50 border border-orange-200/70 shadow-[0_12px_36px_rgba(231,106,84,0.12)] flex items-center justify-center ${
              !reduceMotion ? 'animate-pulse' : ''
            }`}
          >
            <svg viewBox="0 0 64 64" className="w-14 h-14" fill="none" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <defs>
                <linearGradient id="frosty-orange" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#E76A54" />
                  <stop offset="100%" stopColor="#f97316" />
                </linearGradient>
              </defs>
              <path
                d="M12 40 C12 36, 52 36, 52 40 L52 50 C52 54, 12 54, 12 50 Z"
                stroke="url(#frosty-orange)"
                fill="#FFF5F2"
              />
              <path
                d="M16 28 C16 24, 48 24, 48 28 L48 38 C48 42, 16 42, 16 38 Z"
                stroke="url(#frosty-orange)"
                fill="#FFFFFF"
              />
              <path
                d="M18 30 Q24 34 30 30 Q36 34 42 30 Q48 34 48 28"
                stroke="#f97316"
                strokeWidth="2"
              />
              <circle cx="32" cy="18" r="3.5" fill="#E76A54" stroke="#d55943" />
              <path d="M32 10 Q34 13 32 15 Q30 13 32 10 Z" fill="#f59e0b" />
            </svg>

            <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-amber-400 text-white flex items-center justify-center shadow-md shadow-amber-400/30">
              <Sparkles size={13} className="text-white fill-white" />
            </div>
          </div>
        </div>

        <div className="text-center space-y-2 mb-6">
          <div className="flex items-center justify-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-[0.25em] text-[#E76A54] bg-[#E76A54]/10 px-3 py-1 rounded-full border border-[#E76A54]/20">
              Artisan Patisserie
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-display uppercase tracking-tight text-stone-900">
            Frosty Bite
          </h2>
        </div>

        <div className="w-44 h-1.5 bg-stone-200/80 rounded-full overflow-hidden relative mb-4 shadow-inner">
          <div
            className="h-full w-2/3 bg-gradient-to-r from-[#E76A54] via-amber-400 to-[#E76A54] rounded-full"
            style={
              reduceMotion
                ? undefined
                : { animation: 'initial-progress 1.4s cubic-bezier(0.4, 0, 0.2, 1) infinite' }
            }
          />
        </div>

        <div className="h-6 flex items-center justify-center">
          <p className="text-xs font-semibold text-stone-500 tracking-wide text-center transition-opacity duration-200">
            {activeMessage}
          </p>
        </div>
      </div>

      {fullScreen && (
        <div className="absolute bottom-8 text-center pointer-events-none opacity-60">
          <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest flex items-center justify-center gap-1.5">
            Crafted with <Heart size={10} className="fill-[#E76A54] text-[#E76A54]" /> for sweet moments
          </p>
        </div>
      )}
    </div>
  );
};

export default LoadingScreen;
