
import { z } from 'zod';

// Enums
export const productCategorySchema = z.enum(['shirts', 'pants', 'dresses', 'shoes', 'accessories']);
export const sizeSchema = z.enum(['XS', 'S', 'M', 'L', 'XL', 'XXL']);
export const colorSchema = z.enum(['black', 'white', 'red', 'blue', 'green', 'yellow', 'purple', 'pink', 'gray', 'brown']);
export const orderStatusSchema = z.enum(['pending', 'confirmed', 'shipped', 'delivered', 'cancelled']);

// Product schemas
export const productSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string(),
  category: productCategorySchema,
  price: z.number(),
  image_url: z.string().nullable(),
  created_at: z.coerce.date()
});

export type Product = z.infer<typeof productSchema>;

// Product variant schemas (for sizes and colors)
export const productVariantSchema = z.object({
  id: z.number(),
  product_id: z.number(),
  size: sizeSchema,
  color: colorSchema,
  stock_quantity: z.number().int(),
  sku: z.string()
});

export type ProductVariant = z.infer<typeof productVariantSchema>;

// Product with variants for detailed view
export const productWithVariantsSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string(),
  category: productCategorySchema,
  price: z.number(),
  image_url: z.string().nullable(),
  created_at: z.coerce.date(),
  variants: z.array(productVariantSchema)
});

export type ProductWithVariants = z.infer<typeof productWithVariantsSchema>;

// Cart schemas
export const cartItemSchema = z.object({
  id: z.number(),
  session_id: z.string(),
  product_id: z.number(),
  variant_id: z.number(),
  quantity: z.number().int(),
  created_at: z.coerce.date()
});

export type CartItem = z.infer<typeof cartItemSchema>;

// Cart item with product details
export const cartItemWithDetailsSchema = z.object({
  id: z.number(),
  session_id: z.string(),
  product_id: z.number(),
  variant_id: z.number(),
  quantity: z.number().int(),
  created_at: z.coerce.date(),
  product: productSchema,
  variant: productVariantSchema
});

export type CartItemWithDetails = z.infer<typeof cartItemWithDetailsSchema>;

// Order schemas
export const orderSchema = z.object({
  id: z.number(),
  customer_name: z.string(),
  customer_email: z.string(),
  customer_phone: z.string(),
  shipping_address: z.string(),
  total_amount: z.number(),
  status: orderStatusSchema,
  created_at: z.coerce.date()
});

export type Order = z.infer<typeof orderSchema>;

export const orderItemSchema = z.object({
  id: z.number(),
  order_id: z.number(),
  product_id: z.number(),
  variant_id: z.number(),
  quantity: z.number().int(),
  price: z.number(),
  created_at: z.coerce.date()
});

export type OrderItem = z.infer<typeof orderItemSchema>;

// Input schemas for API operations
export const getProductsInputSchema = z.object({
  category: productCategorySchema.optional(),
  limit: z.number().int().positive().optional(),
  offset: z.number().int().nonnegative().optional()
});

export type GetProductsInput = z.infer<typeof getProductsInputSchema>;

export const getProductByIdInputSchema = z.object({
  id: z.number().int().positive()
});

export type GetProductByIdInput = z.infer<typeof getProductByIdInputSchema>;

export const addToCartInputSchema = z.object({
  session_id: z.string(),
  product_id: z.number().int().positive(),
  variant_id: z.number().int().positive(),
  quantity: z.number().int().positive()
});

export type AddToCartInput = z.infer<typeof addToCartInputSchema>;

export const updateCartItemInputSchema = z.object({
  cart_item_id: z.number().int().positive(),
  quantity: z.number().int().positive()
});

export type UpdateCartItemInput = z.infer<typeof updateCartItemInputSchema>;

export const removeFromCartInputSchema = z.object({
  cart_item_id: z.number().int().positive()
});

export type RemoveFromCartInput = z.infer<typeof removeFromCartInputSchema>;

export const getCartInputSchema = z.object({
  session_id: z.string()
});

export type GetCartInput = z.infer<typeof getCartInputSchema>;

export const checkoutInputSchema = z.object({
  session_id: z.string(),
  customer_name: z.string().min(1),
  customer_email: z.string().email(),
  customer_phone: z.string().min(1),
  shipping_address: z.string().min(1)
});

export type CheckoutInput = z.infer<typeof checkoutInputSchema>;
