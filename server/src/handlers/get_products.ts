
import { db } from '../db';
import { productsTable } from '../db/schema';
import { type GetProductsInput, type Product } from '../schema';
import { eq } from 'drizzle-orm';

export async function getProducts(input: GetProductsInput = {}): Promise<Product[]> {
  try {
    // Use defaults if not provided
    const limit = input.limit || 50;
    const offset = input.offset || 0;

    // Build query based on whether we have filters
    let results;
    
    if (input.category) {
      // Query with category filter
      results = await db.select()
        .from(productsTable)
        .where(eq(productsTable.category, input.category))
        .limit(limit)
        .offset(offset)
        .execute();
    } else {
      // Query without filters
      results = await db.select()
        .from(productsTable)
        .limit(limit)
        .offset(offset)
        .execute();
    }

    // Convert numeric fields and return
    return results.map(product => ({
      ...product,
      price: parseFloat(product.price) // Convert numeric field from string to number
    }));
  } catch (error) {
    console.error('Failed to fetch products:', error);
    throw error;
  }
}
