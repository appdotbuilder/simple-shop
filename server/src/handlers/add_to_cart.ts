
import { db } from '../db';
import { cartItemsTable, productVariantsTable } from '../db/schema';
import { type AddToCartInput, type CartItem } from '../schema';
import { eq, and } from 'drizzle-orm';

export async function addToCart(input: AddToCartInput): Promise<CartItem> {
  try {
    // First, verify the variant exists and has sufficient stock
    const variant = await db.select()
      .from(productVariantsTable)
      .where(eq(productVariantsTable.id, input.variant_id))
      .execute();

    if (variant.length === 0) {
      throw new Error('Product variant not found');
    }

    if (variant[0].stock_quantity < input.quantity) {
      throw new Error('Insufficient stock');
    }

    // Check if the item already exists in the cart for this session
    const existingCartItem = await db.select()
      .from(cartItemsTable)
      .where(
        and(
          eq(cartItemsTable.session_id, input.session_id),
          eq(cartItemsTable.variant_id, input.variant_id)
        )
      )
      .execute();

    if (existingCartItem.length > 0) {
      // Update existing cart item quantity
      const newQuantity = existingCartItem[0].quantity + input.quantity;
      
      // Check if total quantity exceeds stock
      if (newQuantity > variant[0].stock_quantity) {
        throw new Error('Insufficient stock for requested quantity');
      }

      const result = await db.update(cartItemsTable)
        .set({ quantity: newQuantity })
        .where(eq(cartItemsTable.id, existingCartItem[0].id))
        .returning()
        .execute();

      return result[0];
    } else {
      // Create new cart item
      const result = await db.insert(cartItemsTable)
        .values({
          session_id: input.session_id,
          product_id: input.product_id,
          variant_id: input.variant_id,
          quantity: input.quantity
        })
        .returning()
        .execute();

      return result[0];
    }
  } catch (error) {
    console.error('Add to cart failed:', error);
    throw error;
  }
}
