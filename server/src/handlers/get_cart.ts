
import { db } from '../db';
import { cartItemsTable, productsTable, productVariantsTable } from '../db/schema';
import { type GetCartInput, type CartItemWithDetails } from '../schema';
import { eq, and } from 'drizzle-orm';

export async function getCart(input: GetCartInput): Promise<CartItemWithDetails[]> {
  try {
    const results = await db.select()
      .from(cartItemsTable)
      .innerJoin(productsTable, eq(cartItemsTable.product_id, productsTable.id))
      .innerJoin(productVariantsTable, eq(cartItemsTable.variant_id, productVariantsTable.id))
      .where(eq(cartItemsTable.session_id, input.session_id))
      .execute();

    return results.map(result => ({
      id: result.cart_items.id,
      session_id: result.cart_items.session_id,
      product_id: result.cart_items.product_id,
      variant_id: result.cart_items.variant_id,
      quantity: result.cart_items.quantity,
      created_at: result.cart_items.created_at,
      product: {
        id: result.products.id,
        name: result.products.name,
        description: result.products.description,
        category: result.products.category,
        price: parseFloat(result.products.price),
        image_url: result.products.image_url,
        created_at: result.products.created_at
      },
      variant: {
        id: result.product_variants.id,
        product_id: result.product_variants.product_id,
        size: result.product_variants.size,
        color: result.product_variants.color,
        stock_quantity: result.product_variants.stock_quantity,
        sku: result.product_variants.sku
      }
    }));
  } catch (error) {
    console.error('Get cart failed:', error);
    throw error;
  }
}
