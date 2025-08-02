
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { productsTable } from '../db/schema';
import { type GetProductsInput } from '../schema';
import { getProducts } from '../handlers/get_products';

describe('getProducts', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  // Helper to create test products
  const createTestProducts = async () => {
    await db.insert(productsTable).values([
      {
        name: 'Blue Shirt',
        description: 'A comfortable blue shirt',
        category: 'shirts',
        price: '29.99',
        image_url: 'https://example.com/blue-shirt.jpg'
      },
      {
        name: 'Black Pants',
        description: 'Stylish black pants',
        category: 'pants',
        price: '49.99',
        image_url: 'https://example.com/black-pants.jpg'
      },
      {
        name: 'Red Dress',
        description: 'Elegant red dress',
        category: 'dresses',
        price: '79.99',
        image_url: null
      },
      {
        name: 'White Sneakers',
        description: 'Comfortable white sneakers',
        category: 'shoes',
        price: '89.99',
        image_url: 'https://example.com/sneakers.jpg'
      }
    ]).execute();
  };

  it('should return all products when no filters applied', async () => {
    await createTestProducts();

    const result = await getProducts();

    expect(result).toHaveLength(4);
    expect(result[0].name).toEqual('Blue Shirt');
    expect(result[0].category).toEqual('shirts');
    expect(result[0].price).toEqual(29.99);
    expect(typeof result[0].price).toEqual('number');
    expect(result[0].id).toBeDefined();
    expect(result[0].created_at).toBeInstanceOf(Date);
  });

  it('should filter products by category', async () => {
    await createTestProducts();

    const input: GetProductsInput = {
      category: 'shirts'
    };

    const result = await getProducts(input);

    expect(result).toHaveLength(1);
    expect(result[0].name).toEqual('Blue Shirt');
    expect(result[0].category).toEqual('shirts');
    expect(result[0].price).toEqual(29.99);
  });

  it('should return empty array for non-existent category', async () => {
    await createTestProducts();

    const input: GetProductsInput = {
      category: 'accessories'
    };

    const result = await getProducts(input);

    expect(result).toHaveLength(0);
  });

  it('should apply pagination with limit', async () => {
    await createTestProducts();

    const input: GetProductsInput = {
      limit: 2
    };

    const result = await getProducts(input);

    expect(result).toHaveLength(2);
    expect(result[0].id).toBeDefined();
    expect(result[1].id).toBeDefined();
  });

  it('should apply pagination with offset', async () => {
    await createTestProducts();

    const input: GetProductsInput = {
      limit: 2,
      offset: 2
    };

    const result = await getProducts(input);

    expect(result).toHaveLength(2);
    // Should get the 3rd and 4th products
    expect(result[0].name).toEqual('Red Dress');
    expect(result[1].name).toEqual('White Sneakers');
  });

  it('should combine category filter with pagination', async () => {
    // Create more shirts to test pagination
    await db.insert(productsTable).values([
      {
        name: 'Blue Shirt',
        description: 'A comfortable blue shirt',
        category: 'shirts',
        price: '29.99',
        image_url: 'https://example.com/blue-shirt.jpg'
      },
      {
        name: 'Red Shirt',
        description: 'A vibrant red shirt',
        category: 'shirts',
        price: '34.99',
        image_url: 'https://example.com/red-shirt.jpg'
      },
      {
        name: 'Green Shirt',
        description: 'A fresh green shirt',
        category: 'shirts',
        price: '31.99',
        image_url: 'https://example.com/green-shirt.jpg'
      },
      {
        name: 'Black Pants',
        description: 'Stylish black pants',
        category: 'pants',
        price: '49.99',
        image_url: 'https://example.com/black-pants.jpg'
      }
    ]).execute();

    const input: GetProductsInput = {
      category: 'shirts',
      limit: 2,
      offset: 1
    };

    const result = await getProducts(input);

    expect(result).toHaveLength(2);
    result.forEach(product => {
      expect(product.category).toEqual('shirts');
      expect(typeof product.price).toEqual('number');
    });
  });

  it('should handle empty database', async () => {
    const result = await getProducts();

    expect(result).toHaveLength(0);
  });

  it('should handle null image_url correctly', async () => {
    await db.insert(productsTable).values({
      name: 'Test Product',
      description: 'A test product',
      category: 'shirts',
      price: '19.99',
      image_url: null
    }).execute();

    const result = await getProducts();

    expect(result).toHaveLength(1);
    expect(result[0].image_url).toBeNull();
    expect(result[0].price).toEqual(19.99);
  });
});
