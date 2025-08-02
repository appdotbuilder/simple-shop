
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { productsTable, productVariantsTable, cartItemsTable } from '../db/schema';
import { type GetCartInput } from '../schema';
import { getCart } from '../handlers/get_cart';

describe('getCart', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array for session with no cart items', async () => {
    const input: GetCartInput = {
      session_id: 'empty-session-123'
    };

    const result = await getCart(input);

    expect(result).toEqual([]);
  });

  it('should return cart items with product and variant details', async () => {
    // Create test product
    const productResult = await db.insert(productsTable)
      .values({
        name: 'Test Shirt',
        description: 'A comfortable test shirt',
        category: 'shirts',
        price: '29.99',
        image_url: 'https://example.com/shirt.jpg'
      })
      .returning()
      .execute();

    const product = productResult[0];

    // Create test variant
    const variantResult = await db.insert(productVariantsTable)
      .values({
        product_id: product.id,
        size: 'M',
        color: 'blue',
        stock_quantity: 50,
        sku: 'SHIRT-M-BLUE-001'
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

    const input: GetCartInput = {
      session_id: 'test-session-123'
    };

    const result = await getCart(input);

    expect(result).toHaveLength(1);

    const item = result[0];
    expect(item.id).toEqual(cartItem.id);
    expect(item.session_id).toEqual('test-session-123');
    expect(item.product_id).toEqual(product.id);
    expect(item.variant_id).toEqual(variant.id);
    expect(item.quantity).toEqual(2);
    expect(item.created_at).toBeInstanceOf(Date);

    // Verify product details
    expect(item.product.id).toEqual(product.id);
    expect(item.product.name).toEqual('Test Shirt');
    expect(item.product.description).toEqual('A comfortable test shirt');
    expect(item.product.category).toEqual('shirts');
    expect(item.product.price).toEqual(29.99);
    expect(typeof item.product.price).toEqual('number');
    expect(item.product.image_url).toEqual('https://example.com/shirt.jpg');
    expect(item.product.created_at).toBeInstanceOf(Date);

    // Verify variant details
    expect(item.variant.id).toEqual(variant.id);
    expect(item.variant.product_id).toEqual(product.id);
    expect(item.variant.size).toEqual('M');
    expect(item.variant.color).toEqual('blue');
    expect(item.variant.stock_quantity).toEqual(50);
    expect(item.variant.sku).toEqual('SHIRT-M-BLUE-001');
  });

  it('should return multiple cart items for same session', async () => {
    // Create first product and variant
    const product1Result = await db.insert(productsTable)
      .values({
        name: 'Test Pants',
        description: 'Comfortable test pants',
        category: 'pants',
        price: '49.99',
        image_url: null
      })
      .returning()
      .execute();

    const variant1Result = await db.insert(productVariantsTable)
      .values({
        product_id: product1Result[0].id,
        size: 'L',
        color: 'black',
        stock_quantity: 25,
        sku: 'PANTS-L-BLACK-001'
      })
      .returning()
      .execute();

    // Create second product and variant
    const product2Result = await db.insert(productsTable)
      .values({
        name: 'Test Dress',
        description: 'Elegant test dress',
        category: 'dresses',
        price: '89.99',
        image_url: 'https://example.com/dress.jpg'
      })
      .returning()
      .execute();

    const variant2Result = await db.insert(productVariantsTable)
      .values({
        product_id: product2Result[0].id,
        size: 'S',
        color: 'red',
        stock_quantity: 15,
        sku: 'DRESS-S-RED-001'
      })
      .returning()
      .execute();

    // Create cart items for same session
    await db.insert(cartItemsTable)
      .values([
        {
          session_id: 'multi-item-session',
          product_id: product1Result[0].id,
          variant_id: variant1Result[0].id,
          quantity: 1
        },
        {
          session_id: 'multi-item-session',
          product_id: product2Result[0].id,
          variant_id: variant2Result[0].id,
          quantity: 3
        }
      ])
      .execute();

    const input: GetCartInput = {
      session_id: 'multi-item-session'
    };

    const result = await getCart(input);

    expect(result).toHaveLength(2);

    // Verify both items are returned with correct details
    const pantItem = result.find(item => item.product.category === 'pants');
    const dressItem = result.find(item => item.product.category === 'dresses');

    expect(pantItem).toBeDefined();
    expect(pantItem!.quantity).toEqual(1);
    expect(pantItem!.product.name).toEqual('Test Pants');
    expect(pantItem!.product.price).toEqual(49.99);
    expect(pantItem!.variant.size).toEqual('L');
    expect(pantItem!.variant.color).toEqual('black');

    expect(dressItem).toBeDefined();
    expect(dressItem!.quantity).toEqual(3);
    expect(dressItem!.product.name).toEqual('Test Dress');
    expect(dressItem!.product.price).toEqual(89.99);
    expect(dressItem!.variant.size).toEqual('S');
    expect(dressItem!.variant.color).toEqual('red');
  });

  it('should only return items for specified session', async () => {
    // Create test product and variant
    const productResult = await db.insert(productsTable)
      .values({
        name: 'Test Shoes',
        description: 'Comfortable test shoes',
        category: 'shoes',
        price: '79.99',
        image_url: null
      })
      .returning()
      .execute();

    const variantResult = await db.insert(productVariantsTable)
      .values({
        product_id: productResult[0].id,
        size: 'XL',
        color: 'white',
        stock_quantity: 30,
        sku: 'SHOES-XL-WHITE-001'
      })
      .returning()
      .execute();

    // Create cart items for different sessions
    await db.insert(cartItemsTable)
      .values([
        {
          session_id: 'session-1',
          product_id: productResult[0].id,
          variant_id: variantResult[0].id,
          quantity: 1
        },
        {
          session_id: 'session-2',
          product_id: productResult[0].id,
          variant_id: variantResult[0].id,
          quantity: 2
        }
      ])
      .execute();

    const input: GetCartInput = {
      session_id: 'session-1'
    };

    const result = await getCart(input);

    expect(result).toHaveLength(1);
    expect(result[0].session_id).toEqual('session-1');
    expect(result[0].quantity).toEqual(1);
  });
});
