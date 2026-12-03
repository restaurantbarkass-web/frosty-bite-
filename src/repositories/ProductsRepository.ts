import { BaseRepository } from './BaseRepository';
import { supabase } from '../supabase';
import { CacheKeys, CacheNamespace } from '../core/cache/CacheKeys';
import { FoodItem } from '../types';
import { MENU_ITEMS } from '../constants';
import { normalizeProductRecord } from '../utils/productNormalizer';

class ProductsRepositoryImpl extends BaseRepository {
  /**
   * Fetch all products using CacheOrchestrator SWR policy (with optional forceFresh revalidation)
   */
  async getProducts(onUpdate?: (items: FoodItem[]) => void, forceFresh = false): Promise<FoodItem[]> {
    const data = await this.fetchWithCache<FoodItem[]>(
      CacheKeys.PRODUCTS,
      async () => {
        const { data, error } = await supabase
          .from('products')
          .select('*')
          .order('created_at', { ascending: false });

        if (error) throw error;
        if (!data || data.length === 0) return MENU_ITEMS;

        return data.map((item: any) => normalizeProductRecord(item));
      },
      {
        namespace: CacheNamespace.STORE,
        forceFresh,
        fallbackData: MENU_ITEMS,
        onUpdate: (freshItems) => {
          if (onUpdate) onUpdate(freshItems);
        },
      }
    );

    return (data && data.length > 0 ? data : MENU_ITEMS).map((item) => normalizeProductRecord(item));
  }

  /**
   * Get single product with cache fallback
   */
  async getProductById(id: string): Promise<FoodItem | null> {
    const products = await this.getProducts();
    const found = products.find((p) => p.id === id);
    if (found) return found;

    return this.deduplicate(`product_${id}`, async () => {
      try {
        const { data, error } = await supabase
          .from('products')
          .select('*')
          .eq('id', id)
          .maybeSingle();

        if (error || !data) return null;
        return normalizeProductRecord(data);
      } catch {
        return null;
      }
    });
  }
}

export const ProductsRepository = new ProductsRepositoryImpl();
