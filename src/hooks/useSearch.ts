import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { FoodItem } from '../types';
import { searchService, AiRecommendationResponse } from '../services/searchService';
import { useAuth } from '../context/AuthContext';

export const useSearch = (allItems: FoodItem[]) => {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
  const [trending, setTrending] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [smartRec, setSmartRec] = useState<AiRecommendationResponse | null>(null);
  const [isProcessingRec, setIsProcessingRec] = useState(false);

  // Compute Search Results synchronously with useMemo to eliminate extra effect and state update
  const results = useMemo(() => {
    const norm = (query || '').trim();
    if (norm.length > 0) {
      return searchService.filterAndRankItems(allItems, norm);
    }
    return [];
  }, [query, allItems]);

  // Load recent searches from localStorage
  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    const saved = localStorage.getItem('frosty_recent_searches');
    if (saved) {
      try {
        setRecent(JSON.parse(saved));
      } catch (e) {
        console.error(e);
      }
    }
    
    // Load trending (deduplicated & cached in searchService)
    searchService.getTrendingSearches(6, controller.signal)
      .then((list) => {
        if (active) setTrending(list);
      })
      .catch((err) => {
        if (active && err?.name !== 'AbortError') {
          console.error("Error loading trending searches:", err);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const allItemsRef = useRef(allItems);
  allItemsRef.current = allItems;
  const searchSeqRef = useRef(0);

  // Debounced & cancellable AI Suggestions + Smart Recommendation (local results remain synchronous)
  useEffect(() => {
    const requestSeq = ++searchSeqRef.current;
    const controller = new AbortController();
    let processingTimeout: ReturnType<typeof setTimeout> | null = null;

    const trimmedQuery = (query || '').trim();
    if (trimmedQuery.length <= 2) {
      setAiSuggestions(prev => prev.length > 0 ? [] : prev);
      setSmartRec(prev => prev !== null ? null : prev);
      setIsProcessingRec(prev => prev ? false : prev);
      return () => {
        controller.abort();
      };
    }

    const timer = setTimeout(() => {
      if (controller.signal.aborted || searchSeqRef.current !== requestSeq) return;
      const itemsToUse = allItemsRef.current;
      if (itemsToUse.length === 0) return;

      // Get AI Suggestions (aborted & sequence-checked so stale replies never overwrite newer ones)
      searchService.getAiSuggestions(trimmedQuery, itemsToUse, controller.signal)
        .then((s) => {
          if (!controller.signal.aborted && searchSeqRef.current === requestSeq) {
            setAiSuggestions(s);
          }
        })
        .catch((err) => {
          if (!controller.signal.aborted && err?.name !== 'AbortError') {
            console.error("Error getting AI suggestions:", err);
          }
        });

      // Fetch Smart AI Recommendation automatically while typing
      setIsProcessingRec(true);
      processingTimeout = setTimeout(() => {
        if (!controller.signal.aborted && searchSeqRef.current === requestSeq) {
          setIsProcessingRec(false);
        }
      }, 15000);

      searchService.getSmartRecommendation(trimmedQuery, itemsToUse, controller.signal)
        .then((rec) => {
          if (processingTimeout) clearTimeout(processingTimeout);
          if (controller.signal.aborted || searchSeqRef.current !== requestSeq) return;
          setSmartRec(rec);
          setIsProcessingRec(false);
        })
        .catch((err) => {
          if (processingTimeout) clearTimeout(processingTimeout);
          if (controller.signal.aborted || err?.name === 'AbortError' || searchSeqRef.current !== requestSeq) return;
          setSmartRec(null);
          setIsProcessingRec(false);
        });
    }, 450);

    return () => {
      controller.abort();
      clearTimeout(timer);
      if (processingTimeout) clearTimeout(processingTimeout);
    };
  }, [query]);

  const performSearch = useCallback(async (searchTerm: string) => {
    const trimmed = (searchTerm || '').trim();
    if (!trimmed) return;

    setQuery(trimmed);
    
    try {
      // Log search for analytics and history
      await searchService.logSearch(trimmed, user?.uid || 'guest');
    } catch (err) {
      console.warn('Logging search failed:', err);
    }

    // Update local recent searches
    setRecent(prev => {
      const updated = [trimmed, ...prev.filter(s => s !== trimmed)].slice(0, 8);
      localStorage.setItem('frosty_recent_searches', JSON.stringify(updated));
      return updated;
    });
  }, [user?.uid]);

  const removeRecent = useCallback((term: string) => {
    setRecent(prev => {
      const updated = prev.filter(s => s !== term);
      localStorage.setItem('frosty_recent_searches', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const clearRecent = useCallback(() => {
    setRecent([]);
    localStorage.removeItem('frosty_recent_searches');
  }, []);

  const clear = useCallback(() => {
    setQuery('');
    setAiSuggestions([]);
    setSmartRec(null);
    setIsProcessingRec(false);
  }, []);

  return {
    query,
    setQuery,
    results,
    isSearching,
    setIsSearching,
    aiSuggestions,
    trending,
    recent,
    smartRec,
    isProcessingRec,
    performSearch,
    removeRecent,
    clearRecent,
    clear
  };
};
