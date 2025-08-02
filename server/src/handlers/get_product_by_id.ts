
import { db } from '../db';
import { productsTable, productVariantsTable } from '../db/schema';
import { type GetProductByIdInput, type ProductWithVariants } from '../schema';
import { eq } from 'drizzle-orm';

export async function getProductById(input: GetProductByIdInput): Promise<ProductWithVariants | null> {
  try {
    // Query product with all its variants using join
    const results = await db.select()
      .from(productsTable)
      .leftJoin(productVariantsTable, eq(productsTable.id, productVariantsTable.product_id))
      .where(eq(productsTable.id, input.id))
      .execute();

    if (results.length === 0) {
      return null;
    }

    // Extract product data from first result (all rows have same product data)
    const productData = results[0].products;
    
    // Collect variants, filtering out null entries from left join
    const variants = results
      .map(result => result.product_variants)
      .filter(variant => variant !== null)
      .map(variant => ({
        ...variant!,
        // No numeric conversion needed for integer fields
      }));

    // Return product with variants, converting numeric price field
    return {
      ...productData,
      price: parseFloat(productData.price), // Convert numeric to number
      variants
    };
  } catch (error) {
    console.error('Failed to fetch product by ID:', error);
    throw error;
  }
}
