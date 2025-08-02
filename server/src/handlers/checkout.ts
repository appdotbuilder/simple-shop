
import { db } from '../db';
import { cartItemsTable, ordersTable, orderItemsTable, productVariantsTable, productsTable } from '../db/schema';
import { type CheckoutInput, type Order } from '../schema';
import { eq } from 'drizzle-orm';

export async function checkout(input: CheckoutInput): Promise<Order> {
  try {
    // 1. Get cart items with product and variant details using joins
    const cartWithDetails = await db.select({
      cart_id: cartItemsTable.id,
      session_id: cartItemsTable.session_id,
      product_id: cartItemsTable.product_id,
      variant_id: cartItemsTable.variant_id,
      quantity: cartItemsTable.quantity,
      product_name: productsTable.name,
      product_price: productsTable.price,
      variant_size: productVariantsTable.size,
      variant_color: productVariantsTable.color,
      stock_quantity: productVariantsTable.stock_quantity
    })
    .from(cartItemsTable)
    .innerJoin(productsTable, eq(cartItemsTable.product_id, productsTable.id))
    .innerJoin(productVariantsTable, eq(cartItemsTable.variant_id, productVariantsTable.id))
    .where(eq(cartItemsTable.session_id, input.session_id))
    .execute();

    if (cartWithDetails.length === 0) {
      throw new Error('Cart is empty');
    }

    // 2. Validate stock availability
    for (const item of cartWithDetails) {
      if (item.stock_quantity < item.quantity) {
        throw new Error(`Insufficient stock for ${item.product_name} (${item.variant_size}, ${item.variant_color})`);
      }
    }

    // 3. Calculate total amount
    let totalAmount = 0;
    for (const item of cartWithDetails) {
      totalAmount += parseFloat(item.product_price) * item.quantity;
    }

    // 4. Create order
    const orderResult = await db.insert(ordersTable)
      .values({
        customer_name: input.customer_name,
        customer_email: input.customer_email,
        customer_phone: input.customer_phone,
        shipping_address: input.shipping_address,
        total_amount: totalAmount.toString(),
        status: 'pending'
      })
      .returning()
      .execute();

    const order = orderResult[0];

    // 5. Create order items
    const orderItemsData = cartWithDetails.map(item => ({
      order_id: order.id,
      product_id: item.product_id,
      variant_id: item.variant_id,
      quantity: item.quantity,
      price: item.product_price // Keep as string for numeric column
    }));

    await db.insert(orderItemsTable)
      .values(orderItemsData)
      .execute();

    // 6. Update stock quantities
    for (const item of cartWithDetails) {
      await db.update(productVariantsTable)
        .set({
          stock_quantity: item.stock_quantity - item.quantity
        })
        .where(eq(productVariantsTable.id, item.variant_id))
        .execute();
    }

    // 7. Clear the cart
    await db.delete(cartItemsTable)
      .where(eq(cartItemsTable.session_id, input.session_id))
      .execute();

    // 8. Return the created order with numeric conversion
    return {
      ...order,
      total_amount: parseFloat(order.total_amount)
    };
  } catch (error) {
    console.error('Checkout failed:', error);
    throw error;
  }
}
