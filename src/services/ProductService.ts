import { ProductsRepository } from '../repositories';
import { FoodItem } from '../types';

export class ProductService {
  /**
   * Get all products with Stale-While-Revalidate pattern via ProductsRepository
   */
  static async getProducts(onUpdate?: (items: FoodItem[]) => void, forceFresh = false): Promise<FoodItem[]> {
    return ProductsRepository.getProducts(onUpdate, forceFresh);
  }

  /**
   * Get single product from cache first via ProductsRepository
   */
  static async getProductById(id: string): Promise<FoodItem | null> {
    return ProductsRepository.getProductById(id);
  }
}
