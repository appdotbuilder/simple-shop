
import { db } from '../db';
import { cartItemsTable, productVariantsTable } from '../db/schema';
import { type UpdateCartItemInput, type CartItem } from '../schema';
import { eq } from 'drizzle-orm';

export const updateCartItem = async (input: UpdateCartItemInput): Promise<CartItem> => {
  try {
    // First, check if cart item exists and get its variant_id
    const existingCartItems = await db.select()
      .from(cartItemsTable)
      .where(eq(cartItemsTable.id, input.cart_item_id))
      .execute();

    if (existingCartItems.length === 0) {
      throw new Error('Cart item not found');
    }

    const existingCartItem = existingCartItems[0];

    // Check if there's enough stock for the requested quantity
    const variants = await db.select()
      .from(productVariantsTable)
      .where(eq(productVariantsTable.id, existingCartItem.variant_id))
      .execute();

    if (variants.length === 0) {
      throw new Error('Product variant not found');
    }

    const variant = variants[0];

    if (input.quantity > variant.stock_quantity) {
      throw new Error('Insufficient stock available');
    }

    // Update the cart item quantity
    const result = await db.update(cartItemsTable)
      .set({
        quantity: input.quantity
      })
      .where(eq(cartItemsTable.id, input.cart_item_id))
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Cart item update failed:', error);
    throw error;
  }
};
