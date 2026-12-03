import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { FoodItem } from '../types';
import { MENU_ITEMS } from '../constants';
import { ProductService } from '../services/ProductService';
import { CacheManager } from '../core/cache/CacheManager';
import { CacheNamespace, CacheKeys } from '../core/cache/CacheKeys';
import { isSupabaseConfigured } from '../supabase';
import { normalizeProductRecord } from '../utils/productNormalizer';
import { RealtimeManager } from '../core/realtime/RealtimeManager';

let hasInitialMenuSyncRun = false;

interface MenuContextType {
  items: FoodItem[];
  loading: boolean;
  categories: string[];
  refreshMenu: (forceFresh?: boolean) => Promise<void>;
}

const MenuContext = createContext<MenuContextType | undefined>(undefined);

export const MenuProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<FoodItem[]>(() => {
    try {
      const cached = localStorage.getItem('fb_cache_store:products') || localStorage.getItem('menu_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        const list = Array.isArray(parsed) ? parsed : parsed.data;
        if (Array.isArray(list) && list.length > 0) {
          return list.map((item: any) => normalizeProductRecord(item));
        }
      }
      return MENU_ITEMS;
    } catch {
      return MENU_ITEMS;
    }
  });

  const [loading, setLoading] = useState(false);
  const itemsRef = useRef(items);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const refreshMenu = useCallback(async (forceFresh = true) => {
    try {
      const freshItems = await ProductService.getProducts((updatedItems) => {
        if (Array.isArray(updatedItems) && updatedItems.length > 0) {
          setItems(updatedItems.map((i) => normalizeProductRecord(i)));
        }
      }, forceFresh);
      if (freshItems && freshItems.length > 0) {
        setItems(freshItems.map((i) => normalizeProductRecord(i)));
      }
    } catch (err) {
      console.warn('[MenuContext] Error fetching products:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    // 1. Revalidate fresh products once on session mount (cached items already rendered at 0ms);
    // subsequent updates arrive via RealtimeManager + CacheManager subscription
    if (!hasInitialMenuSyncRun) {
      hasInitialMenuSyncRun = true;
      refreshMenu(true);
    }

    // 2. Ensure store-wide Supabase realtime subscriptions are active (single shared channel)
    if (isSupabaseConfigured) {
      RealtimeManager.initializeStoreSubscriptions();
    }

    // 3. Subscribe to CacheManager updates (including realtime surgical updates from RealtimeManager)
    const unsubscribeCache = CacheManager.subscribe(
      CacheKeys.PRODUCTS,
      CacheNamespace.STORE,
      (updatedItems, metadata) => {
        if (!mounted) return;
        if (metadata?.isStale) {
          refreshMenu(true);
          return;
        }
        if (Array.isArray(updatedItems) && updatedItems.length > 0) {
          setItems(updatedItems.map((i: any) => normalizeProductRecord(i)));
        }
      }
    );

    // 4. Listen for explicit product catalog updates (same tab)
    const handleCatalogInvalidation = () => {
      CacheManager.deduplicate('menu_ctx_invalidation_refresh', async () => {
        await CacheManager.invalidate(CacheKeys.PRODUCTS, CacheNamespace.STORE);
        await refreshMenu(true);
      }).catch(() => {});
    };
    window.addEventListener('frostybite-products-updated', handleCatalogInvalidation);

    // 5. Cross-tab sync via BroadcastChannel
    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel('frostybite_catalog_sync');
        channel.onmessage = () => {
          handleCatalogInvalidation();
        };
      }
    } catch {
      // Ignore BroadcastChannel unavailable
    }

    return () => {
      mounted = false;
      unsubscribeCache();
      window.removeEventListener('frostybite-products-updated', handleCatalogInvalidation);
      if (channel) {
        try {
          channel.close();
        } catch {}
      }
    };
  }, [refreshMenu]);

  const categories = useMemo(() => {
    return ['All', ...Array.from(new Set(items.map((i) => i.category)))].filter(Boolean);
  }, [items]);

  const value = useMemo(
    () => ({
      items,
      loading,
      categories,
      refreshMenu,
    }),
    [items, loading, categories, refreshMenu]
  );

  return <MenuContext.Provider value={value}>{children}</MenuContext.Provider>;
};

export const useMenu = () => {
  const context = useContext(MenuContext);
  if (!context) throw new Error('useMenu must be used within a MenuProvider');
  return context;
};
