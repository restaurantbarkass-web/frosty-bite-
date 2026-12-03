import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { FoodItem } from '../types';
import { MENU_ITEMS } from '../constants';
import { ProductService } from '../services/ProductService';
import { CacheManager } from '../core/cache/CacheManager';
import { CacheNamespace, CacheKeys } from '../core/cache/CacheKeys';
import { supabase, isSupabaseConfigured } from '../supabase';
import { normalizeProductRecord } from '../utils/productNormalizer';
import { RealtimeManager } from '../core/realtime/RealtimeManager';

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
    // 1. Always revalidate fresh products from Supabase on mount (cached items render immediately)
    refreshMenu(true);

    // 2. Ensure store-wide Supabase realtime subscriptions are active
    if (isSupabaseConfigured) {
      RealtimeManager.initializeStoreSubscriptions();
    }

    // 3. Subscribe to CacheManager updates (including realtime surgical updates)
    const unsubscribeCache = CacheManager.subscribe(
      CacheKeys.PRODUCTS,
      CacheNamespace.STORE,
      (updatedItems) => {
        if (Array.isArray(updatedItems) && updatedItems.length > 0) {
          setItems(updatedItems.map((i: any) => normalizeProductRecord(i)));
        }
      }
    );

    // 4. Listen for explicit product catalog updates (same tab)
    const handleCatalogInvalidation = async () => {
      await CacheManager.invalidate(CacheKeys.PRODUCTS, CacheNamespace.STORE);
      await refreshMenu(true);
    };
    window.addEventListener('frostybite-products-updated', handleCatalogInvalidation);

    // 5. Cross-tab sync via BroadcastChannel + storage event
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

    // 6. Direct Supabase Realtime listener for products table changes across devices
    let productsRealtimeChannel: any = null;
    if (isSupabaseConfigured) {
      try {
        productsRealtimeChannel = supabase
          .channel('menu_ctx_products_live')
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'products' },
            () => {
              handleCatalogInvalidation();
            }
          )
          .subscribe();
      } catch {
        // Ignore realtime init failures
      }
    }

    return () => {
      unsubscribeCache();
      window.removeEventListener('frostybite-products-updated', handleCatalogInvalidation);
      if (channel) {
        try {
          channel.close();
        } catch {}
      }
      if (productsRealtimeChannel) {
        supabase.removeChannel(productsRealtimeChannel);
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
