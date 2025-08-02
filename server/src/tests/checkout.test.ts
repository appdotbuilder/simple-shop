
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { productsTable, productVariantsTable, cartItemsTable, ordersTable, orderItemsTable } from '../db/schema';
import { type CheckoutInput } from '../schema';
import { checkout } from '../handlers/checkout';
import { eq } from 'drizzle-orm';

const testSessionId = 'test-session-123';

const testCheckoutInput: CheckoutInput = {
  session_id: testSessionId,
  customer_name: 'John Doe',
  customer_email: 'john@example.com',
  customer_phone: '+1234567890',
  shipping_address: '123 Main St, City, State 12345'
};

describe('checkout', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should process checkout successfully', async () => {
    // Create test product
    const productResult = await db.insert(productsTable)
      .values({
        name: 'Test Shirt',
        description: 'A test shirt',
        category: 'shirts',
        price: '29.99',
        image_url: 'test.jpg'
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
        stock_quantity: 10,
        sku: 'TEST-SHIRT-M-BLUE'
      })
      .returning()
      .execute();

    const variant = variantResult[0];

    // Add item to cart
    await db.insert(cartItemsTable)
      .values({
        session_id: testSessionId,
        product_id: product.id,
        variant_id: variant.id,
        quantity: 2
      })
      .execute();

    // Process checkout
    const result = await checkout(testCheckoutInput);

    // Verify order creation
    expect(result.customer_name).toEqual('John Doe');
    expect(result.customer_email).toEqual('john@example.com');
    expect(result.customer_phone).toEqual('+1234567890');
    expect(result.shipping_address).toEqual('123 Main St, City, State 12345');
    expect(result.total_amount).toEqual(59.98); // 29.99 * 2
    expect(result.status).toEqual('pending');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(typeof result.total_amount).toBe('number');
  });

  it('should create order items correctly', async () => {
    // Create test product
    const productResult = await db.insert(productsTable)
      .values({
        name: 'Test Pants',
        description: 'Test pants',
        category: 'pants',
        price: '49.99',
        image_url: 'pants.jpg'
      })
      .returning()
      .execute();

    const product = productResult[0];

    // Create test variant
    const variantResult = await db.insert(productVariantsTable)
      .values({
        product_id: product.id,
        size: 'L',
        color: 'black',
        stock_quantity: 5,
        sku: 'TEST-PANTS-L-BLACK'
      })
      .returning()
      .execute();

    const variant = variantResult[0];

    // Add item to cart
    await db.insert(cartItemsTable)
      .values({
        session_id: testSessionId,
        product_id: product.id,
        variant_id: variant.id,
        quantity: 1
      })
      .execute();

    // Process checkout
    const order = await checkout(testCheckoutInput);

    // Verify order items
    const orderItems = await db.select()
      .from(orderItemsTable)
      .where(eq(orderItemsTable.order_id, order.id))
      .execute();

    expect(orderItems).toHaveLength(1);
    expect(orderItems[0].product_id).toEqual(product.id);
    expect(orderItems[0].variant_id).toEqual(variant.id);
    expect(orderItems[0].quantity).toEqual(1);
    expect(parseFloat(orderItems[0].price)).toEqual(49.99);
  });

  it('should update stock quantities', async () => {
    // Create test product
    const productResult = await db.insert(productsTable)
      .values({
        name: 'Test Dress',
        description: 'Test dress',
        category: 'dresses',
        price: '79.99',
        image_url: 'dress.jpg'
      })
      .returning()
      .execute();

    const product = productResult[0];

    // Create test variant with initial stock
    const initialStock = 8;
    const variantResult = await db.insert(productVariantsTable)
      .values({
        product_id: product.id,
        size: 'S',
        color: 'red',
        stock_quantity: initialStock,
        sku: 'TEST-DRESS-S-RED'
      })
      .returning()
      .execute();

    const variant = variantResult[0];

    // Add item to cart
    const orderQuantity = 3;
    await db.insert(cartItemsTable)
      .values({
        session_id: testSessionId,
        product_id: product.id,
        variant_id: variant.id,
        quantity: orderQuantity
      })
      .execute();

    // Process checkout
    await checkout(testCheckoutInput);

    // Verify stock was updated
    const updatedVariant = await db.select()
      .from(productVariantsTable)
      .where(eq(productVariantsTable.id, variant.id))
      .execute();

    expect(updatedVariant[0].stock_quantity).toEqual(initialStock - orderQuantity);
  });

  it('should clear cart after checkout', async () => {
    // Create test product and variant
    const productResult = await db.insert(productsTable)
      .values({
        name: 'Test Shoes',
        description: 'Test shoes',
        category: 'shoes',
        price: '99.99',
        image_url: 'shoes.jpg'
      })
      .returning()
      .execute();

    const product = productResult[0];

    const variantResult = await db.insert(productVariantsTable)
      .values({
        product_id: product.id,
        size: 'XL',
        color: 'white',
        stock_quantity: 15,
        sku: 'TEST-SHOES-XL-WHITE'
      })
      .returning()
      .execute();

    const variant = variantResult[0];

    // Add item to cart
    await db.insert(cartItemsTable)
      .values({
        session_id: testSessionId,
        product_id: product.id,
        variant_id: variant.id,
        quantity: 1
      })
      .execute();

    // Verify cart has items before checkout
    const cartBefore = await db.select()
      .from(cartItemsTable)
      .where(eq(cartItemsTable.session_id, testSessionId))
      .execute();

    expect(cartBefore).toHaveLength(1);

    // Process checkout
    await checkout(testCheckoutInput);

    // Verify cart is empty after checkout
    const cartAfter = await db.select()
      .from(cartItemsTable)
      .where(eq(cartItemsTable.session_id, testSessionId))
      .execute();

    expect(cartAfter).toHaveLength(0);
  });

  it('should throw error for empty cart', async () => {
    await expect(checkout(testCheckoutInput)).rejects.toThrow(/cart is empty/i);
  });

  it('should throw error for insufficient stock', async () => {
    // Create test product
    const productResult = await db.insert(productsTable)
      .values({
        name: 'Limited Stock Item',
        description: 'Item with limited stock',
        category: 'accessories',
        price: '19.99',
        image_url: 'limited.jpg'
      })
      .returning()
      .execute();

    const product = productResult[0];

    // Create variant with low stock
    const variantResult = await db.insert(productVariantsTable)
      .values({
        product_id: product.id,
        size: 'M',
        color: 'green',
        stock_quantity: 1, // Only 1 in stock
        sku: 'LIMITED-M-GREEN'
      })
      .returning()
      .execute();

    const variant = variantResult[0];

    // Try to add more than available stock to cart
    await db.insert(cartItemsTable)
      .values({
        session_id: testSessionId,
        product_id: product.id,
        variant_id: variant.id,
        quantity: 3 // Want 3 but only 1 available
      })
      .execute();

    // Should throw insufficient stock error
    await expect(checkout(testCheckoutInput)).rejects.toThrow(/insufficient stock/i);
  });

  it('should handle multiple items in cart', async () => {
    // Create first product
    const product1Result = await db.insert(productsTable)
      .values({
        name: 'Item 1',
        description: 'First item',
        category: 'shirts',
        price: '25.00',
        image_url: 'item1.jpg'
      })
      .returning()
      .execute();

    const product1 = product1Result[0];

    const variant1Result = await db.insert(productVariantsTable)
      .values({
        product_id: product1.id,
        size: 'M',
        color: 'blue',
        stock_quantity: 10,
        sku: 'ITEM1-M-BLUE'
      })
      .returning()
      .execute();

    const variant1 = variant1Result[0];

    // Create second product
    const product2Result = await db.insert(productsTable)
      .values({
        name: 'Item 2',
        description: 'Second item',
        category: 'pants',
        price: '35.00',
        image_url: 'item2.jpg'
      })
      .returning()
      .execute();

    const product2 = product2Result[0];

    const variant2Result = await db.insert(productVariantsTable)
      .values({
        product_id: product2.id,
        size: 'L',
        color: 'black',
        stock_quantity: 5,
        sku: 'ITEM2-L-BLACK'
      })
      .returning()
      .execute();

    const variant2 = variant2Result[0];

    // Add both items to cart
    await db.insert(cartItemsTable)
      .values([
        {
          session_id: testSessionId,
          product_id: product1.id,
          variant_id: variant1.id,
          quantity: 2
        },
        {
          session_id: testSessionId,
          product_id: product2.id,
          variant_id: variant2.id,
          quantity: 1
        }
      ])
      .execute();

    // Process checkout
    const result = await checkout(testCheckoutInput);

    // Verify total amount (25.00 * 2 + 35.00 * 1 = 85.00)
    expect(result.total_amount).toEqual(85.00);

    // Verify order items were created
    const orderItems = await db.select()
      .from(orderItemsTable)
      .where(eq(orderItemsTable.order_id, result.id))
      .execute();

    expect(orderItems).toHaveLength(2);
  });
});
