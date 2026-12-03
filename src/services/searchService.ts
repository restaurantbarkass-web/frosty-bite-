import { supabase } from '../supabase';
import { FoodItem } from '../types';
import { MENU_ITEMS } from '../constants';
import { diagnosticFetch } from '../utils/apiDiagnostics';
import { safeFetchJson } from '../utils/safeFetch';
import { safeTrim, safeTrimLowerCase } from '../utils/string';

// AI is now handled server-side to keep API keys secure
// const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export interface SearchHistory {
  id?: string;
  query: string;
  user_id: string;
  created_at: string;
}

export interface SearchAnalytics {
  query: string;
  count: number;
  last_searched: string;
}

export interface AiRecommendationResponse {
  bestMatchId: string;
  reason: string;
  intent: string;
  alternatives: string[];
  isEmotionalMatch: boolean;
  occasionDetected: string;
  moodDetected: string;
  budgetDetected?: string;
  recommendationType: 'occasion' | 'flavor' | 'budget' | 'trending' | 'standard';
  butlerResponse: string;
}

export function getLocalClientRecommendation(query: string, items: FoodItem[]): AiRecommendationResponse | null {
  const norm = safeTrimLowerCase(query);
  if (!norm) return null;
  if (Array.isArray(items) && items.length === 0) return null;
  const activeItems = (items && items.length > 0) ? items : MENU_ITEMS;
  if (!activeItems || activeItems.length === 0) return null;

  // Filter out unavailable items if applicable
  const availableItems = activeItems.filter(i => i.available !== false);
  const pool = availableItems.length > 0 ? availableItems : activeItems;

  // Find matches
  let matchedItems = pool.filter(i => 
    i.name.toLowerCase().includes(norm) || 
    i.category.toLowerCase().includes(norm) ||
    (Array.isArray(i.tags) && i.tags.some(t => t.toLowerCase().includes(norm)))
  );

  if (matchedItems.length === 0) {
    matchedItems = pool;
  }

  // Sort by recommendation flag, then rating
  matchedItems.sort((a, b) => {
    if (a.is_recommended && !b.is_recommended) return -1;
    if (!a.is_recommended && b.is_recommended) return 1;
    return (b.rating || 0) - (a.rating || 0);
  });

  const firstItem = matchedItems[0];
  const secondItem = matchedItems[1] || pool[0] || firstItem;
  const thirdItem = matchedItems[2] || pool[1] || firstItem;

  return {
    bestMatchId: String(firstItem.id),
    reason: `Our custom handcrafted ${firstItem.name} matches your desire for a premium indulgence.`,
    intent: "Artisan Culinary Experience",
    alternatives: [String(secondItem.id), String(thirdItem.id)].filter(id => id !== String(firstItem.id)),
    isEmotionalMatch: true,
    occasionDetected: "Indulgent Moment",
    moodDetected: "Refined",
    recommendationType: "standard",
    butlerResponse: `A magnificent selection, sir. This custom-baked ${firstItem.name} showcases the very zenith of our confectionary art.`
  };
}

const SEARCH_CACHE_TTL_MS = 5 * 60 * 1000;
const SEARCH_CACHE_MAX_ENTRIES = 50;

interface CachedSearchEntry<T> {
  value: T;
  timestamp: number;
}

const aiSuggestionsCache = new Map<string, CachedSearchEntry<string[]>>();
const smartRecCache = new Map<string, CachedSearchEntry<AiRecommendationResponse | null>>();
let cachedTrending: CachedSearchEntry<string[]> | null = null;
let inFlightTrending: Promise<string[]> | null = null;

function setBoundedSearchCache<T>(cache: Map<string, CachedSearchEntry<T>>, key: string, value: T) {
  if (cache.has(key)) cache.delete(key);
  cache.set(key, { value, timestamp: Date.now() });
  while (cache.size > SEARCH_CACHE_MAX_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey === undefined) break;
    cache.delete(oldestKey);
  }
}

function getBoundedSearchCache<T>(cache: Map<string, CachedSearchEntry<T>>, key: string): T | undefined {
  const entry = cache.get(key);
  if (!entry) return undefined;
  if (Date.now() - entry.timestamp > SEARCH_CACHE_TTL_MS) {
    cache.delete(key);
    return undefined;
  }
  return entry.value;
}

export const searchService = {
  // Better AI suggestions with intent prediction
  async getAiSuggestions(searchTerm: string, items: FoodItem[], signal?: AbortSignal): Promise<string[]> {
    const norm = safeTrimLowerCase(searchTerm);
    if (!norm || norm.length < 2) return [];
    if (Array.isArray(items) && items.length === 0) return [];
    if (signal?.aborted) return [];

    const cached = getBoundedSearchCache(aiSuggestionsCache, norm);
    if (cached !== undefined) return cached;

    try {
      const menuReference = items.map(i => ({ name: i.name, category: i.category, tags: i.tags })).slice(0, 60);

      const res = await safeFetchJson('/api/butler/suggestions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ searchTerm, items: menuReference }),
        signal
      });

      if (signal?.aborted || res.error === 'Aborted') return [];
      if (!res.ok || !res.data) return [];

      const suggestions = Array.isArray(res.data.suggestions) ? res.data.suggestions : [];
      setBoundedSearchCache(aiSuggestionsCache, norm, suggestions);
      return suggestions;
    } catch (error: any) {
      if (signal?.aborted || error?.name === 'AbortError') return [];
      console.error('AI Suggestion Error:', error);
      return [];
    }
  },

  // Deep AI Recommendation Engine v2
  async getSmartRecommendation(query: string, items: FoodItem[], signal?: AbortSignal): Promise<AiRecommendationResponse | null> {
    const trimmed = safeTrim(query);
    if (!trimmed || trimmed.length < 2) return null;
    if (Array.isArray(items) && items.length === 0) return null;
    if (signal?.aborted) return null;

    const norm = trimmed.toLowerCase();
    const cached = getBoundedSearchCache(smartRecCache, norm);
    if (cached !== undefined) return cached;

    const activeItems = (items && items.length > 0) ? items : MENU_ITEMS;

    try {
      // Get a broad set of items to give the AI context
      const relevantItems = activeItems.filter(i => i.available !== false).slice(0, 100).map(i => ({
        id: i.id,
        name: i.name,
        category: i.category,
        description: i.description,
        ai_description: i.ai_description,
        price: i.price,
        tags: i.tags,
        is_recommended: i.is_recommended,
        is_ai_boosted: i.is_ai_boosted
      }));

      const res = await safeFetchJson('/api/butler/recommend', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ query, items: relevantItems }),
        signal
      });

      if (signal?.aborted || res.error === 'Aborted') {
        return null;
      }

      if (!res.ok || !res.data) {
        if (res.status === 429) {
          console.log(`[SearchService] Butler AI matches rate-limit of 429. Silently deploying local matching backend...`);
        } else {
          console.warn(`[SearchService] Butler API returned code ${res.status}. Deploying client matches.`);
        }
        const fallbackRec = getLocalClientRecommendation(query, activeItems);
        setBoundedSearchCache(smartRecCache, norm, fallbackRec);
        return fallbackRec;
      }
      
      const recommendation = res.data;
      console.log('[Butler Rec] AI Success Payload:', recommendation);
      
      if (!recommendation || !recommendation.bestMatchId) {
        const fallbackRec = getLocalClientRecommendation(query, activeItems);
        setBoundedSearchCache(smartRecCache, norm, fallbackRec);
        return fallbackRec;
      }

      // Verify item exists - force string comparison
      const validItem = activeItems.find(i => String(i.id) === String(recommendation.bestMatchId));
      if (!validItem) {
        console.warn(`[Butler Rec] Recommended ID ${recommendation.bestMatchId} not found in current items list, using client fallback.`);
        const fallbackRec = getLocalClientRecommendation(query, activeItems);
        setBoundedSearchCache(smartRecCache, norm, fallbackRec);
        return fallbackRec;
      }

      setBoundedSearchCache(smartRecCache, norm, recommendation);
      return recommendation;
    } catch (error: any) {
      if (signal?.aborted || error?.name === 'AbortError') {
        return null;
      }
      console.warn('[SearchService] Smart Rec Engine connection issue. Deploying client matches:', error);
      const fallbackRec = getLocalClientRecommendation(query, activeItems);
      setBoundedSearchCache(smartRecCache, norm, fallbackRec);
      return fallbackRec;
    }
  },

  // Record a search for analytics
  async logSearch(searchTerm: string, userId: string = 'anonymous') {
    const trimmed = safeTrimLowerCase(searchTerm);
    if (!trimmed) return;
    try {
      await safeFetchJson('/api/search/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ searchTerm: trimmed, userId })
      });
    } catch (error) {
      console.error('Logging Search Error:', error);
    }
  },

  // Get trending searches
  async getTrendingSearches(limitCount: number = 6, signal?: AbortSignal): Promise<string[]> {
    const fallback = ['Anniversary Cakes', 'Chocolate Truffle', 'Coffee Pastries', 'Custom Gifts', 'Cupcakes', 'Fresh Fruit Cake'];

    if (cachedTrending && Date.now() - cachedTrending.timestamp < SEARCH_CACHE_TTL_MS) {
      return cachedTrending.value.slice(0, limitCount);
    }

    if (inFlightTrending) {
      try {
        const result = await inFlightTrending;
        return result.slice(0, limitCount);
      } catch {
        return fallback.slice(0, limitCount);
      }
    }

    inFlightTrending = (async () => {
      try {
        const res = await safeFetchJson<string[]>(`/api/search/trending?limit=${Math.max(limitCount, 6)}`, { signal }, fallback);
        if (!res.ok || !res.data) return fallback;
        const list = Array.isArray(res.data) && res.data.length > 0 ? res.data : fallback;
        cachedTrending = { value: list, timestamp: Date.now() };
        return list;
      } catch {
        return fallback;
      } finally {
        inFlightTrending = null;
      }
    })();

    const resolved = await inFlightTrending;
    return resolved.slice(0, limitCount);
  },

  // Basic ranking for non-AI fallback
  filterAndRankItems(items: FoodItem[], searchTerm: string): FoodItem[] {
    const rawQuery = safeTrimLowerCase(searchTerm);
    if (!rawQuery) return [];

    // Basic singularization (removing trailing 's') for better plural/singular match
    const queries = [rawQuery];
    if (rawQuery.endsWith('s')) {
      queries.push(rawQuery.substring(0, rawQuery.length - 1));
    } else {
      queries.push(rawQuery + 's');
    }

    return items
      .map(item => {
        let score = 0;
        const name = item.name.toLowerCase();
        const category = item.category.toLowerCase();
        const description = (item.description || '').toLowerCase();
        const tags = (item.tags || []).map(t => t.toLowerCase());

        queries.forEach((q, idx) => {
          const weight = idx === 0 ? 1 : 0.8; // Primary query has full weight

          if (name === q) score += 100 * weight;
          else if (name.startsWith(q)) score += 50 * weight;
          else if (name.includes(q)) score += 20 * weight;
          
          if (category.includes(q)) score += 30 * weight;
          if (tags.some(t => t.includes(q))) score += 25 * weight;
          if (description.includes(q)) score += 10 * weight;
        });

        // Boost items with AI boosting
        if (item.is_ai_boosted) score *= 1.2;

        return { item, score };
      })
      .filter(entry => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .map(entry => entry.item);
  }
};

