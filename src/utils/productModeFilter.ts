import { FoodItem } from '../types';

export type StorefrontMode = 'normal' | 'premium';

/**
 * Deterministic predicate for whether a product belongs to the Premium Luxury Collection.
 */
export const isProductPremium = (item: Pick<FoodItem, 'is_premium'> | null | undefined): boolean => {
  return Boolean(item?.is_premium);
};

/**
 * Centralized Product Filtering Engine.
 * - Luxury Collection ('premium'): displays only products marked is_premium = true.
 * - Everyday Collection ('normal'): displays all products (including premium cakes, which render with a golden glow and Premium badge).
 */
export const filterProductsByMode = (items: FoodItem[], mode: StorefrontMode): FoodItem[] => {
  if (!Array.isArray(items) || items.length === 0) return [];
  if (mode === 'premium') {
    return items.filter((item) => isProductPremium(item));
  }
  return items;
};

/**
 * Extracts active categories present within the current mode's isolated catalog.
 */
export const getModeCategories = (items: FoodItem[], mode: StorefrontMode): string[] => {
  const modeItems = filterProductsByMode(items, mode);
  const unique = Array.from(new Set(modeItems.map((i) => i.category).filter(Boolean)));
  return ['All', ...unique];
};
