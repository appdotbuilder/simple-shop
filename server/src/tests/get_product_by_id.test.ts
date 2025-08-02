
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { productsTable, productVariantsTable } from '../db/schema';
import { type GetProductByIdInput } from '../schema';
import { getProductById } from '../handlers/get_product_by_id';

describe('getProductById', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return product with variants when product exists', async () => {
    // Create test product
    const productResult = await db.insert(productsTable)
      .values({
        name: 'Test Shirt',
        description: 'A comfortable test shirt',
        category: 'shirts',
        price: '29.99',
        image_url: 'test-shirt.jpg'
      })
      .returning()
      .execute();

    const productId = productResult[0].id;

    // Create test variants
    await db.insert(productVariantsTable)
      .values([
        {
          product_id: productId,
          size: 'M',
          color: 'blue',
          stock_quantity: 10,
          sku: 'SHIRT-M-BLUE'
        },
        {
          product_id: productId,
          size: 'L',
          color: 'red',
          stock_quantity: 5,
          sku: 'SHIRT-L-RED'
        }
      ])
      .execute();

    const input: GetProductByIdInput = { id: productId };
    const result = await getProductById(input);

    // Validate product data
    expect(result).not.toBeNull();
    expect(result!.id).toBe(productId);
    expect(result!.name).toBe('Test Shirt');
    expect(result!.description).toBe('A comfortable test shirt');
    expect(result!.category).toBe('shirts');
    expect(result!.price).toBe(29.99);
    expect(typeof result!.price).toBe('number');
    expect(result!.image_url).toBe('test-shirt.jpg');
    expect(result!.created_at).toBeInstanceOf(Date);

    // Validate variants
    expect(result!.variants).toHaveLength(2);
    
    const blueVariant = result!.variants.find(v => v.color === 'blue');
    expect(blueVariant).toBeDefined();
    expect(blueVariant!.size).toBe('M');
    expect(blueVariant!.stock_quantity).toBe(10);
    expect(blueVariant!.sku).toBe('SHIRT-M-BLUE');

    const redVariant = result!.variants.find(v => v.color === 'red');
    expect(redVariant).toBeDefined();
    expect(redVariant!.size).toBe('L');
    expect(redVariant!.stock_quantity).toBe(5);
    expect(redVariant!.sku).toBe('SHIRT-L-RED');
  });

  it('should return product with empty variants array when no variants exist', async () => {
    // Create product without variants
    const productResult = await db.insert(productsTable)
      .values({
        name: 'Test Product',
        description: 'Product without variants',
        category: 'accessories',
        price: '15.00',
        image_url: null
      })
      .returning()
      .execute();

    const productId = productResult[0].id;
    const input: GetProductByIdInput = { id: productId };
    const result = await getProductById(input);

    expect(result).not.toBeNull();
    expect(result!.id).toBe(productId);
    expect(result!.name).toBe('Test Product');
    expect(result!.price).toBe(15.00);
    expect(result!.image_url).toBeNull();
    expect(result!.variants).toHaveLength(0);
  });

  it('should return null when product does not exist', async () => {
    const input: GetProductByIdInput = { id: 999 };
    const result = await getProductById(input);

    expect(result).toBeNull();
  });

  it('should handle multiple variants with same size but different colors', async () => {
    // Create test product
    const productResult = await db.insert(productsTable)
      .values({
        name: 'Multi-Color Dress',
        description: 'Available in multiple colors',
        category: 'dresses',
        price: '89.99',
        image_url: 'dress.jpg'
      })
      .returning()
      .execute();

    const productId = productResult[0].id;

    // Create variants with same size, different colors
    await db.insert(productVariantsTable)
      .values([
        {
          product_id: productId,
          size: 'M',
          color: 'black',
          stock_quantity: 3,
          sku: 'DRESS-M-BLACK'
        },
        {
          product_id: productId,
          size: 'M',
          color: 'white',
          stock_quantity: 7,
          sku: 'DRESS-M-WHITE'
        },
        {
          product_id: productId,
          size: 'M',
          color: 'red',
          stock_quantity: 2,
          sku: 'DRESS-M-RED'
        }
      ])
      .execute();

    const input: GetProductByIdInput = { id: productId };
    const result = await getProductById(input);

    expect(result).not.toBeNull();
    expect(result!.variants).toHaveLength(3);
    
    // All variants should be size M
    result!.variants.forEach(variant => {
      expect(variant.size).toBe('M');
      expect(variant.product_id).toBe(productId);
    });

    // Check each color exists
    const colors = result!.variants.map(v => v.color).sort();
    expect(colors).toEqual(['black', 'red', 'white']);
  });
});
