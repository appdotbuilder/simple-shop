
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { productsTable, productVariantsTable, cartItemsTable } from '../db/schema';
import { type UpdateCartItemInput } from '../schema';
import { updateCartItem } from '../handlers/update_cart_item';
import { eq } from 'drizzle-orm';

describe('updateCartItem', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update cart item quantity', async () => {
    // Create test product
    const product = await db.insert(productsTable)
      .values({
        name: 'Test Shirt',
        description: 'A test shirt',
        category: 'shirts',
        price: '29.99'
      })
      .returning()
      .execute();

    // Create test variant with sufficient stock
    const variant = await db.insert(productVariantsTable)
      .values({
        product_id: product[0].id,
        size: 'M',
        color: 'blue',
        stock_quantity: 50,
        sku: 'TEST-SHIRT-M-BLUE'
      })
      .returning()
      .execute();

    // Create test cart item
    const cartItem = await db.insert(cartItemsTable)
      .values({
        session_id: 'test-session',
        product_id: product[0].id,
        variant_id: variant[0].id,
        quantity: 2
      })
      .returning()
      .execute();

    const input: UpdateCartItemInput = {
      cart_item_id: cartItem[0].id,
      quantity: 5
    };

    const result = await updateCartItem(input);

    expect(result.id).toEqual(cartItem[0].id);
    expect(result.quantity).toEqual(5);
    expect(result.session_id).toEqual('test-session');
    expect(result.product_id).toEqual(product[0].id);
    expect(result.variant_id).toEqual(variant[0].id);
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should update cart item in database', async () => {
    // Create test product
    const product = await db.insert(productsTable)
      .values({
        name: 'Test Pants',
        description: 'Test pants',
        category: 'pants',
        price: '49.99'
      })
      .returning()
      .execute();

    // Create test variant
    const variant = await db.insert(productVariantsTable)
      .values({
        product_id: product[0].id,
        size: 'L',
        color: 'black',
        stock_quantity: 30,
        sku: 'TEST-PANTS-L-BLACK'
      })
      .returning()
      .execute();

    // Create test cart item
    const cartItem = await db.insert(cartItemsTable)
      .values({
        session_id: 'test-session-2',
        product_id: product[0].id,
        variant_id: variant[0].id,
        quantity: 1
      })
      .returning()
      .execute();

    const input: UpdateCartItemInput = {
      cart_item_id: cartItem[0].id,
      quantity: 3
    };

    await updateCartItem(input);

    // Verify update in database
    const updatedCartItems = await db.select()
      .from(cartItemsTable)
      .where(eq(cartItemsTable.id, cartItem[0].id))
      .execute();

    expect(updatedCartItems).toHaveLength(1);
    expect(updatedCartItems[0].quantity).toEqual(3);
    expect(updatedCartItems[0].session_id).toEqual('test-session-2');
  });

  it('should throw error for non-existent cart item', async () => {
    const input: UpdateCartItemInput = {
      cart_item_id: 999,
      quantity: 2
    };

    expect(updateCartItem(input)).rejects.toThrow(/cart item not found/i);
  });

  it('should throw error when quantity exceeds stock', async () => {
    // Create test product
    const product = await db.insert(productsTable)
      .values({
        name: 'Limited Stock Item',
        description: 'Item with limited stock',
        category: 'accessories',
        price: '19.99'
      })
      .returning()
      .execute();

    // Create test variant with limited stock
    const variant = await db.insert(productVariantsTable)
      .values({
        product_id: product[0].id,
        size: 'S',
        color: 'red',
        stock_quantity: 5,
        sku: 'LIMITED-STOCK-S-RED'
      })
      .returning()
      .execute();

    // Create test cart item
    const cartItem = await db.insert(cartItemsTable)
      .values({
        session_id: 'test-session-3',
        product_id: product[0].id,
        variant_id: variant[0].id,
        quantity: 2
      })
      .returning()
      .execute();

    const input: UpdateCartItemInput = {
      cart_item_id: cartItem[0].id,
      quantity: 10 // Exceeds stock of 5
    };

    expect(updateCartItem(input)).rejects.toThrow(/insufficient stock/i);
  });

  it('should allow quantity equal to stock', async () => {
    // Create test product
    const product = await db.insert(productsTable)
      .values({
        name: 'Exact Stock Item',
        description: 'Item with exact stock match',
        category: 'shoes',
        price: '89.99'
      })
      .returning()
      .execute();

    // Create test variant
    const variant = await db.insert(productVariantsTable)
      .values({
        product_id: product[0].id,
        size: 'XL',
        color: 'white',
        stock_quantity: 7,
        sku: 'EXACT-STOCK-XL-WHITE'
      })
      .returning()
      .execute();

    // Create test cart item
    const cartItem = await db.insert(cartItemsTable)
      .values({
        session_id: 'test-session-4',
        product_id: product[0].id,
        variant_id: variant[0].id,
        quantity: 1
      })
      .returning()
      .execute();

    const input: UpdateCartItemInput = {
      cart_item_id: cartItem[0].id,
      quantity: 7 // Exactly matches stock
    };

    const result = await updateCartItem(input);

    expect(result.quantity).toEqual(7);
    expect(result.id).toEqual(cartItem[0].id);
  });
});
