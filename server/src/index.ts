
import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';

// Import schemas
import {
  getProductsInputSchema,
  getProductByIdInputSchema,
  addToCartInputSchema,
  updateCartItemInputSchema,
  removeFromCartInputSchema,
  getCartInputSchema,
  checkoutInputSchema
} from './schema';

// Import handlers
import { getProducts } from './handlers/get_products';
import { getProductById } from './handlers/get_product_by_id';
import { addToCart } from './handlers/add_to_cart';
import { updateCartItem } from './handlers/update_cart_item';
import { removeFromCart } from './handlers/remove_from_cart';
import { getCart } from './handlers/get_cart';
import { checkout } from './handlers/checkout';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),
  
  // Product routes
  getProducts: publicProcedure
    .input(getProductsInputSchema)
    .query(({ input }) => getProducts(input)),
    
  getProductById: publicProcedure
    .input(getProductByIdInputSchema)
    .query(({ input }) => getProductById(input)),
  
  // Cart routes
  addToCart: publicProcedure
    .input(addToCartInputSchema)
    .mutation(({ input }) => addToCart(input)),
    
  updateCartItem: publicProcedure
    .input(updateCartItemInputSchema)
    .mutation(({ input }) => updateCartItem(input)),
    
  removeFromCart: publicProcedure
    .input(removeFromCartInputSchema)
    .mutation(({ input }) => removeFromCart(input)),
    
  getCart: publicProcedure
    .input(getCartInputSchema)
    .query(({ input }) => getCart(input)),
  
  // Checkout route
  checkout: publicProcedure
    .input(checkoutInputSchema)
    .mutation(({ input }) => checkout(input)),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`TRPC server listening at port: ${port}`);
}

start();
