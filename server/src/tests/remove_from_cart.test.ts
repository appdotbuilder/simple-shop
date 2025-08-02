
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { productsTable, productVariantsTable, cartItemsTable } from '../db/schema';
import { type RemoveFromCartInput } from '../schema';
import { removeFromCart } from '../handlers/remove_from_cart';
import { eq } from 'drizzle-orm';

describe('removeFromCart', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should remove cart item successfully', async () => {
    // Create prerequisite product
    const productResult = await db.insert(productsTable)
      .values({
        name: 'Test Product',
        description: 'Test description',
        category: 'shirts',
        price: '29.99',
        image_url: null
      })
      .returning()
      .execute();

    const product = productResult[0];

    // Create prerequisite product variant
    const variantResult = await db.insert(productVariantsTable)
      .values({
        product_id: product.id,
        size: 'M',
        color: 'blue',
        stock_quantity: 50,
        sku: 'TEST-M-BLUE'
      })
      .returning()
      .execute();

    const variant = variantResult[0];

    // Create cart item
    const cartItemResult = await db.insert(cartItemsTable)
      .values({
        session_id: 'test-session-123',
        product_id: product.id,
        variant_id: variant.id,
        quantity: 2
      })
      .returning()
      .execute();

    const cartItem = cartItemResult[0];

    const input: RemoveFromCartInput = {
      cart_item_id: cartItem.id
    };

    // Remove cart item
    const result = await removeFromCart(input);

    expect(result.success).toBe(true);

    // Verify cart item was deleted
    const remainingItems = await db.select()
      .from(cartItemsTable)
      .where(eq(cartItemsTable.id, cartItem.id))
      .execute();

    expect(remainingItems).toHaveLength(0);
  });

  it('should throw error when cart item does not exist', async () => {
    const input: RemoveFromCartInput = {
      cart_item_id: 999
    };

    await expect(removeFromCart(input)).rejects.toThrow(/cart item with id 999 not found/i);
  });

  it('should not affect other cart items', async () => {
    // Create prerequisite product
    const productResult = await db.insert(productsTable)
      .values({
        name: 'Test Product',
        description: 'Test description',
        category: 'shirts',
        price: '29.99',
        image_url: null
      })
      .returning()
      .execute();

    const product = productResult[0];

    // Create prerequisite product variant
    const variantResult = await db.insert(productVariantsTable)
      .values({
        product_id: product.id,
        size: 'M',
        color: 'blue',
        stock_quantity: 50,
        sku: 'TEST-M-BLUE'
      })
      .returning()
      .execute();

    const variant = variantResult[0];

    // Create multiple cart items
    const cartItem1Result = await db.insert(cartItemsTable)
      .values({
        session_id: 'test-session-123',
        product_id: product.id,
        variant_id: variant.id,
        quantity: 2
      })
      .returning()
      .execute();

    const cartItem2Result = await db.insert(cartItemsTable)
      .values({
        session_id: 'test-session-456',
        product_id: product.id,
        variant_id: variant.id,
        quantity: 1
      })
      .returning()
      .execute();

    const cartItem1 = cartItem1Result[0];
    const cartItem2 = cartItem2Result[0];

    const input: RemoveFromCartInput = {
      cart_item_id: cartItem1.id
    };

    // Remove first cart item
    const result = await removeFromCart(input);

    expect(result.success).toBe(true);

    // Verify first cart item was deleted
    const deletedItem = await db.select()
      .from(cartItemsTable)
      .where(eq(cartItemsTable.id, cartItem1.id))
      .execute();

    expect(deletedItem).toHaveLength(0);

    // Verify second cart item still exists
    const remainingItem = await db.select()
      .from(cartItemsTable)
      .where(eq(cartItemsTable.id, cartItem2.id))
      .execute();

    expect(remainingItem).toHaveLength(1);
    expect(remainingItem[0].session_id).toEqual('test-session-456');
    expect(remainingItem[0].quantity).toEqual(1);
  });
});
