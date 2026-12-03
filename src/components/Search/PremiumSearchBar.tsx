import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  Mic, 
  X, 
  TrendingUp, 
  Clock, 
  Sparkles, 
  ChevronRight,
  Command,
  ArrowRight,
  Loader2,
  Cpu,
  QrCode
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { safeTrim } from '../../utils/string';
import { usePremiumMode } from '../../context/PremiumModeContext';
import { usePerformanceTier } from '../../context/PerformanceTierContext';

interface PremiumSearchBarProps {
  onSearch: (query: string) => void;
  initialQuery?: string;
  className?: string;
  suggestions?: string[];
  trendingSearches?: string[];
  aiRecommendations?: string[];
  onFocusChange?: (focused: boolean) => void;
}

const PLACEHOLDERS = [
  "Search for Chocolate Truffle...",
  "Looking for some Bento Cakes?",
  "Search for freshly baked Croissants...",
  "Try 'Eggless Strawberry Cake'",
  "Search for Designer Cupcakes...",
  "How about some Almond Brownies?"
];

const LUXURY_PLACEHOLDERS = [
  "Search the Luxury Collection...",
  "Find signature celebration cakes...",
  "Filter by flavor, occasion, or craft...",
  "Discover Atelier exclusives..."
];

export const PremiumSearchBar: React.FC<PremiumSearchBarProps> = ({
  onSearch,
  initialQuery = '',
  className,
  suggestions = [],
  trendingSearches = ['Chocolate Cake', 'Vanilla Bento', 'Butter Cookies', 'Red Velvet'],
  aiRecommendations = ['Artisanal Sourdough', 'Custom Celebration Cake', 'Belgian Hot Chocolate', 'Macaron Gift Box'],
  onFocusChange
}) => {
  const { isPremiumMode } = usePremiumMode();
  const { reduceMotion, disableHeavyEffects } = usePerformanceTier();
  const activePlaceholders = isPremiumMode ? LUXURY_PLACEHOLDERS : PLACEHOLDERS;
  const activeTrending = isPremiumMode ? ['Signature Cakes', 'Chocolate', 'Celebration', 'Cheesecake'] : trendingSearches;
  const activeRecommendations = isPremiumMode
    ? ['Signature Celebrations', 'Belgian Chocolate', 'Gold Leaf Editions']
    : aiRecommendations;
  const [query, setQuery] = useState(initialQuery);
  const [isFocused, setIsFocused] = useState(false);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [placeholderText, setPlaceholderText] = useState("");
  const [isTyping, setIsTyping] = useState(true);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [isListening, setIsListening] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const blurTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
    };
  }, []);

  // Load recent searches on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('recent_searches');
      if (saved) {
        setRecentSearches(JSON.parse(saved));
      }
    } catch (e) {}
  }, []);

  const onSearchRef = useRef(onSearch);
  onSearchRef.current = onSearch;

  // Sync initial query
  useEffect(() => {
    if (initialQuery !== undefined) {
      setQuery(prev => (prev !== initialQuery ? initialQuery : prev));
    }
  }, [initialQuery]);

  // Debounced search logic
  useEffect(() => {
    if (query !== initialQuery && isFocused) {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = setTimeout(() => {
        onSearchRef.current(query);
      }, 400);
    }
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [query, initialQuery, isFocused]);

  // Animated Placeholder Typing Effect (paused when query exists, tab hidden, or reduced-motion)
  useEffect(() => {
    if (reduceMotion) {
      setPlaceholderText(activePlaceholders[0] || '');
      return;
    }
    if (query) return;
    if (typeof document !== 'undefined' && document.hidden) return;

    let timeout: ReturnType<typeof setTimeout>;
    const safeIdx = placeholderIndex % activePlaceholders.length;
    const target = activePlaceholders[safeIdx];

    if (isTyping) {
      if (placeholderText.length < target.length) {
        timeout = setTimeout(() => {
          setPlaceholderText(target.slice(0, placeholderText.length + 1));
        }, 55);
      } else {
        timeout = setTimeout(() => setIsTyping(false), 2000);
      }
    } else {
      if (placeholderText.length > 0) {
        timeout = setTimeout(() => {
          setPlaceholderText(placeholderText.slice(0, -1));
        }, 35);
      } else {
        setPlaceholderIndex((prev) => (prev + 1) % activePlaceholders.length);
        setIsTyping(true);
      }
    }

    return () => clearTimeout(timeout);
  }, [placeholderText, placeholderIndex, isTyping, activePlaceholders, reduceMotion, query]);

  // Keyboard shortcut listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSearch = useCallback((searchTerm: string) => {
    const trimmed = safeTrim(searchTerm);
    if (!trimmed) return;

    // Save to recent
    const updated = [trimmed, ...recentSearches.filter(s => s !== trimmed)].slice(0, 5);
    setRecentSearches(updated);
    try {
      localStorage.setItem('recent_searches', JSON.stringify(updated));
    } catch (e) {}

    onSearch(trimmed);
    inputRef.current?.blur();
    setIsFocused(false);
  }, [onSearch, recentSearches]);

  const handleVoiceSearch = () => {
    // @ts-ignore
    if (window.__voiceAssistantReady) {
      window.dispatchEvent(new CustomEvent('open-voice-assistant'));
      return;
    }

    // @ts-ignore
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Voice search is not supported in this browser.");
      return;
    }

    setIsListening(true);
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onresult = (event: any) => {
      const result = event.results[event.results.length - 1][0].transcript;
      setQuery(result);
      setIsListening(false);
      handleSearch(result);
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error", event.error);
      setIsListening(false);
    };
    recognition.onend = () => setIsListening(false);

    recognition.start();
  };

  const clearSearch = () => {
    setQuery('');
    inputRef.current?.focus();
  };

  return (
    <div className={cn("relative w-full z-50", className)}>
      {/* Backdrop overlay when focused */}
      <AnimatePresence>
        {isFocused && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/30 backdrop-blur-xs -z-10 cursor-pointer"
            onClick={() => setIsFocused(false)}
          />
        )}
      </AnimatePresence>

      <motion.div
        animate={{
          scale: isFocused ? 1.01 : 1,
          y: isFocused ? -2 : 0,
        }}
        transition={{ type: "spring", stiffness: 300, damping: 25 }}
        className={cn(
          "relative rounded-3xl border transition-all duration-200 overflow-hidden",
          isFocused
            ? "bg-white border-[#E76A54] shadow-[0_10px_30px_rgba(231,106,84,0.15)] ring-2 ring-[#E76A54]/15"
            : "bg-white border-stone-200/90 shadow-[0_2px_12px_rgba(0,0,0,0.03)] hover:border-stone-300"
        )}
      >
        <div className="flex items-center px-3 sm:px-4 py-2 sm:py-3 h-[56px] sm:h-[66px]">
          {/* Search Icon */}
          <div className="flex items-center justify-center w-10 sm:w-12 text-stone-400 shrink-0">
            <motion.div
              animate={{
                rotate: isListening ? [0, 360] : 0,
                scale: isFocused ? 1.1 : 1,
                color: isFocused ? "#E76A54" : "#a8a29e"
              }}
              transition={{
                rotate: isListening ? { repeat: Infinity, duration: 2, ease: "linear" } : { duration: 0.2 }
              }}
            >
              {isListening
                ? <Loader2 size={20} className="animate-spin text-[#E76A54]" />
                : <Search size={20} />}
            </motion.div>
          </div>

          {/* Input field */}
          <div className="flex-1 relative h-full flex items-center mx-2">
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => {
                setIsFocused(true);
                onFocusChange?.(true);
              }}
              onBlur={() => {
                if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
                blurTimerRef.current = setTimeout(() => {
                  setIsFocused(false);
                  onFocusChange?.(false);
                }, 200);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSearch(query);
                if (e.key === 'Escape') inputRef.current?.blur();
              }}
              className="w-full bg-transparent border-none focus:ring-0 font-medium text-sm sm:text-base placeholder:text-transparent focus:outline-none text-stone-900"
            />
            
            {/* Animated Placeholder Overlay */}
            {!query && (
              <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 pointer-events-none font-normal text-sm sm:text-base flex items-center gap-1 text-stone-400">
                <span className="truncate">{placeholderText || activePlaceholders[0]}</span>
                {!reduceMotion && (
                  <motion.div 
                    animate={{ opacity: [1, 0] }}
                    transition={{ repeat: Infinity, duration: 0.8 }}
                    className="w-[2px] h-5 shrink-0 bg-[#E76A54]"
                  />
                )}
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {query && (
              <motion.button
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                onClick={clearSearch}
                className="p-2 rounded-full transition-colors cursor-pointer hover:bg-stone-100 text-stone-400 hover:text-stone-700"
                title="Clear search"
              >
                <X size={18} />
              </motion.button>
            )}

            {!isFocused && !query && (
              <div className="hidden sm:flex items-center gap-1 px-2.5 py-1 border rounded-lg font-semibold text-[10px] uppercase tracking-widest mr-1 bg-stone-100 border-stone-200/80 text-stone-500">
                <Command size={10} />
                <span>K</span>
              </div>
            )}

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                window.dispatchEvent(new CustomEvent('open-search', { detail: { scan: true } }));
              }}
              className="hidden sm:flex p-2.5 rounded-xl transition-all cursor-pointer bg-stone-100 hover:bg-orange-50 text-stone-600 hover:text-[#E76A54]"
              title="Scan QR / Butler"
            >
              <QrCode size={18} />
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleVoiceSearch}
              className={cn(
                "p-2.5 rounded-xl transition-all relative overflow-hidden cursor-pointer",
                isListening
                  ? "bg-red-50 text-red-600 border border-red-200"
                  : "bg-stone-100 text-stone-600 hover:text-stone-900 hover:bg-stone-200"
              )}
              title="Voice Search"
            >
              {isListening && (
                <motion.div 
                  initial={{ scale: 0 }}
                  animate={{ scale: [1, 1.5], opacity: [0.5, 0] }}
                  transition={{ repeat: Infinity, duration: 1.5 }}
                  className="absolute inset-0 bg-red-500 rounded-full -z-10"
                />
              )}
              {isListening ? <Loader2 size={18} className="animate-spin" /> : <Mic size={18} />}
            </motion.button>

            <button 
              type="button"
              onClick={() => handleSearch(query)}
              className="h-[40px] sm:h-[46px] px-5 sm:px-7 rounded-2xl font-bold uppercase tracking-wider text-[11px] sm:text-xs active:scale-95 transition-all cursor-pointer bg-[#E76A54] hover:bg-[#d55943] text-white shadow-md shadow-[#E76A54]/25"
            >
              Search
            </button>
          </div>
        </div>

        {/* Suggestions & Recent Dropdown Panel */}
        <AnimatePresence>
          {isFocused && (
            <motion.div
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: reduceMotion ? 0.1 : 0.22, ease: [0.23, 1, 0.32, 1] }}
              className={cn(
                'w-full border-t overflow-hidden shadow-xl bg-white/98 border-stone-200/80 text-stone-900',
                !disableHeavyEffects && 'backdrop-blur-2xl'
              )}
            >
              <div 
                className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-6 max-h-[65vh] overflow-y-auto custom-scrollbar"
                data-lenis-prevent
              >
                {/* Left Column: Recent & Trending */}
                <div className="space-y-5">
                  {recentSearches.length > 0 && !query && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <h4 className="text-[10px] font-black uppercase tracking-[0.15em] text-stone-400">
                          Recent Searches
                        </h4>
                        <button 
                          type="button"
                          onMouseDown={() => {
                            setRecentSearches([]);
                            try {
                              localStorage.removeItem('recent_searches');
                            } catch (e) {}
                          }}
                          className="text-[10px] hover:underline uppercase font-bold cursor-pointer text-[#E76A54]"
                        >
                          Clear
                        </button>
                      </div>
                      <div className="space-y-1">
                        {recentSearches.map((s, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onMouseDown={() => {
                              setQuery(s);
                              handleSearch(s);
                            }}
                            className="w-full flex items-center gap-3 p-2 rounded-xl transition-all group cursor-pointer hover:bg-stone-50 text-stone-700"
                          >
                            <Clock size={14} className="text-stone-400 group-hover:text-[#E76A54]" />
                            <span className="text-xs sm:text-sm font-medium">{s}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="space-y-2.5">
                    <h4 className="text-[10px] font-black uppercase tracking-[0.15em] text-stone-400">
                      Trending Now
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {activeTrending.map((s, idx) => (
                        <motion.button
                          key={idx}
                          type="button"
                          whileHover={{ scale: 1.03 }}
                          whileTap={{ scale: 0.97 }}
                          onMouseDown={() => {
                            setQuery(s);
                            handleSearch(s);
                          }}
                          className="flex items-center gap-1.5 px-3 py-1.5 border rounded-full text-xs font-bold transition-all cursor-pointer bg-stone-100 hover:bg-orange-50 border-stone-200/80 text-stone-700 hover:text-[#E76A54] hover:border-[#E76A54]/30"
                        >
                          <TrendingUp size={12} className="text-[#E76A54]" />
                          <span>{s}</span>
                        </motion.button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right Column: AI & Suggestions */}
                <div className="space-y-5">
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-1.5 text-[#E76A54]">
                      <Sparkles size={14} className={reduceMotion ? '' : 'animate-pulse'} />
                      <h4 className="text-[10px] font-black uppercase tracking-[0.15em]">Smart Recommendations</h4>
                    </div>
                    <div className="space-y-1">
                      {(query ? suggestions.slice(0, 5) : activeRecommendations.slice(0, 4)).map((s, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onMouseDown={() => {
                            setQuery(s);
                            handleSearch(s);
                          }}
                          className="w-full flex items-center justify-between p-2.5 border rounded-xl transition-all group cursor-pointer bg-stone-50 hover:bg-orange-50/60 border-stone-200/60 hover:border-[#E76A54]/30 text-stone-800"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform bg-orange-100/70 text-[#E76A54]">
                              <Cpu size={13} />
                            </div>
                            <span className="text-xs sm:text-sm font-medium">{s}</span>
                          </div>
                          <ChevronRight size={14} className="transition-colors text-stone-400 group-hover:text-[#E76A54]" />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* AI Promo Banner */}
                  {!query && (
                    <div className="p-4 border rounded-2xl relative overflow-hidden group bg-gradient-to-br from-orange-500/10 via-amber-500/10 to-orange-500/5 border-orange-200/60">
                      <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-25 transition-opacity">
                        <Sparkles size={48} className="text-[#E76A54]" />
                      </div>
                      <h5 className="text-xs font-bold mb-1 text-stone-900">
                        Ask our AI Bakery Assistant
                      </h5>
                      <p className="text-[11px] leading-relaxed mb-3 text-stone-600">
                        {isPremiumMode
                          ? '"Find a signature celebration cake from the Luxury Collection..."'
                          : '"Find me an eggless chocolate birthday cake under ₹1000..."'}
                      </p>
                      <button 
                        type="button"
                        onClick={handleVoiceSearch}
                        className="flex items-center gap-1.5 text-[11px] font-bold hover:underline cursor-pointer text-[#E76A54]"
                      >
                        <span>Try AI Voice Search</span>
                        <ArrowRight size={13} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

export default PremiumSearchBar;
