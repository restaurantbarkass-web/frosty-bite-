import { FoodItem } from '../types';

/**
 * Normalizes a raw Supabase `products` row or cached product record into a consistent `FoodItem`.
 * Handles both native SQL columns (`is_premium`, `estimated_delivery_time`, etc.)
 * and JSON-serialized metadata inside `ai_description` when schema columns are absent or defaulted.
 */
export const normalizeProductRecord = (item: any): FoodItem => {
  if (!item || typeof item !== 'object') {
    return item as FoodItem;
  }

  let ai_desc = item.ai_description || '';
  let est_time =
    item.estimated_delivery_time !== undefined && item.estimated_delivery_time !== null
      ? Number(item.estimated_delivery_time)
      : undefined;
  let est_unit = item.estimated_delivery_time_unit || '';
  let est_string = item.estimated_delivery_time_string || '';
  let avail_date = item.available_date || '';
  let avail_day = item.available_day || '';
  let is_premium = Boolean(item.is_premium);

  if (typeof ai_desc === 'string') {
    const trimmed = ai_desc.trim();
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      try {
        const parsed = JSON.parse(trimmed);
        ai_desc = parsed.ai_description || '';
        if (
          (est_time === undefined || Number.isNaN(est_time)) &&
          parsed.estimated_delivery_time !== undefined &&
          parsed.estimated_delivery_time !== null
        ) {
          est_time = Number(parsed.estimated_delivery_time);
        }
        if (!est_unit && parsed.estimated_delivery_time_unit !== undefined) {
          est_unit = parsed.estimated_delivery_time_unit;
        }
        if (!est_string && parsed.estimated_delivery_time_string !== undefined) {
          est_string = parsed.estimated_delivery_time_string;
        }
        if (!avail_date && parsed.available_date !== undefined) {
          avail_date = parsed.available_date;
        }
        if (!avail_day && parsed.available_day !== undefined) {
          avail_day = parsed.available_day;
        }
        if (parsed.is_premium !== undefined) {
          is_premium = Boolean(item.is_premium || parsed.is_premium);
        }
      } catch {
        // Keep raw string if not valid JSON
      }
    }
  }

  return {
    id: item.id,
    name: item.name,
    price: Number(item.price || 0),
    image: item.image,
    category: item.category || 'General',
    available: item.available ?? item.is_available ?? true,
    stock_quantity: item.stock_quantity ?? 0,
    description: item.description ?? '',
    ai_description: ai_desc,
    rating: item.rating ? Number(item.rating) : 5,
    tags: Array.isArray(item.tags) ? item.tags : [],
    is_ai_boosted: Boolean(item.is_ai_boosted),
    is_recommended: Boolean(item.is_recommended),
    is_bestseller: Boolean(item.is_bestseller),
    is_premium,
    estimated_delivery_time: est_time || 30,
    estimated_delivery_time_unit: (est_unit || 'mins') as 'mins' | 'days',
    estimated_delivery_time_string: est_string,
    available_date: avail_date,
    available_day: avail_day,
  };
};
