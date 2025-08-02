
import { db } from '../db';
import { cartItemsTable } from '../db/schema';
import { type RemoveFromCartInput } from '../schema';
import { eq } from 'drizzle-orm';

export async function removeFromCart(input: RemoveFromCartInput): Promise<{ success: boolean }> {
  try {
    // Check if cart item exists
    const existingItem = await db.select()
      .from(cartItemsTable)
      .where(eq(cartItemsTable.id, input.cart_item_id))
      .execute();

    if (existingItem.length === 0) {
      throw new Error(`Cart item with id ${input.cart_item_id} not found`);
    }

    // Delete the cart item
    await db.delete(cartItemsTable)
      .where(eq(cartItemsTable.id, input.cart_item_id))
      .execute();

    return { success: true };
  } catch (error) {
    console.error('Cart item removal failed:', error);
    throw error;
  }
}
