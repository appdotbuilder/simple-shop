
import { useState, useEffect, useCallback } from 'react';
import { ProductGrid } from '@/components/ProductGrid';
import { ProductDetail } from '@/components/ProductDetail';
import { ShoppingCart } from '@/components/ShoppingCart';
import { Checkout } from '@/components/Checkout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ShoppingCartIcon, ArrowLeftIcon } from 'lucide-react';
import { trpc } from '@/utils/trpc';
import type { Product, ProductWithVariants, CartItemWithDetails } from '../../server/src/schema';

type View = 'products' | 'product-detail' | 'cart' | 'checkout';

function App() {
  const [currentView, setCurrentView] = useState<View>('products');
  const [selectedProduct, setSelectedProduct] = useState<ProductWithVariants | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [cartItems, setCartItems] = useState<CartItemWithDetails[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sessionId] = useState(() => `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`);
  const [isLoading, setIsLoading] = useState(false);

  // Demo data for stub handlers - clearly marked as such
  const demoProducts: Product[] = [
    {
      id: 1,
      name: "Classic Cotton T-Shirt",
      description: "Comfortable everyday cotton t-shirt in various colors and sizes",
      category: "shirts",
      price: 24.99,
      image_url: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400",
      created_at: new Date('2024-01-15')
    },
    {
      id: 2,
      name: "Slim Fit Jeans",
      description: "Modern slim fit jeans with stretch comfort",
      category: "pants",
      price: 79.99,
      image_url: "https://images.unsplash.com/photo-1542272604-787c3835535d?w=400",
      created_at: new Date('2024-01-16')
    },
    {
      id: 3,
      name: "Summer Dress",
      description: "Light and breezy summer dress perfect for warm weather",
      category: "dresses",
      price: 65.00,
      image_url: "https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=400",
      created_at: new Date('2024-01-17')
    },
    {
      id: 4,
      name: "Running Sneakers",
      description: "Lightweight running shoes with excellent cushioning",
      category: "shoes",
      price: 120.00,
      image_url: "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=400",
      created_at: new Date('2024-01-18')
    },
    {
      id: 5,
      name: "Leather Handbag",
      description: "Elegant leather handbag for everyday use",
      category: "accessories",
      price: 89.99,
      image_url: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=400",
      created_at: new Date('2024-01-19')
    }
  ];

  const loadProducts = useCallback(async () => {
    setIsLoading(true);
    try {
      const categoryParam = categoryFilter === 'all' ? undefined : categoryFilter;
      const result = await trpc.getProducts.query({
        category: categoryParam as "shirts" | "pants" | "dresses" | "shoes" | "accessories" | undefined,
        limit: 20
      });
      
      // Since handlers are stubs, use demo data with clear indication
      if (result.length === 0) {
        console.log('📝 Using demo data - API handlers are stubs');
        const filteredProducts = categoryFilter === 'all' 
          ? demoProducts 
          : demoProducts.filter(p => p.category === categoryFilter);
        setProducts(filteredProducts);
      } else {
        setProducts(result);
      }
    } catch (error) {
      console.error('Failed to load products:', error);
      // Fallback to demo data on error
      console.log('📝 Using demo data due to API error');
      setProducts(demoProducts);
    } finally {
      setIsLoading(false);
    }
  }, [categoryFilter, demoProducts]);

  const loadCart = useCallback(async () => {
    try {
      const result = await trpc.getCart.query({ session_id: sessionId });
      setCartItems(result);
    } catch (error) {
      console.error('Failed to load cart:', error);
    }
  }, [sessionId]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  const handleProductClick = async (product: Product) => {
    setIsLoading(true);
    try {
      const productDetail = await trpc.getProductById.query({ id: product.id });
      
      // Since handler is stub, create demo variant data
      if (!productDetail) {
        console.log('📝 Using demo variant data - API handler is stub');
        const demoProductWithVariants: ProductWithVariants = {
          ...product,
          variants: [
            { id: 1, product_id: product.id, size: 'S', color: 'black', stock_quantity: 10, sku: `${product.id}-S-BLACK` },
            { id: 2, product_id: product.id, size: 'M', color: 'black', stock_quantity: 15, sku: `${product.id}-M-BLACK` },
            { id: 3, product_id: product.id, size: 'L', color: 'black', stock_quantity: 8, sku: `${product.id}-L-BLACK` },
            { id: 4, product_id: product.id, size: 'S', color: 'white', stock_quantity: 12, sku: `${product.id}-S-WHITE` },
            { id: 5, product_id: product.id, size: 'M', color: 'white', stock_quantity: 20, sku: `${product.id}-M-WHITE` },
            { id: 6, product_id: product.id, size: 'L', color: 'white', stock_quantity: 5, sku: `${product.id}-L-WHITE` },
          ]
        };
        setSelectedProduct(demoProductWithVariants);
      } else {
        setSelectedProduct(productDetail);
      }
      setCurrentView('product-detail');
    } catch (error) {
      console.error('Failed to load product details:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddToCart = async (productId: number, variantId: number, quantity: number) => {
    try {
      await trpc.addToCart.mutate({
        session_id: sessionId,
        product_id: productId,
        variant_id: variantId,
        quantity
      });
      
      // Since add to cart is stub, simulate adding to local cart state
      console.log('📝 Simulating cart addition - API handler is stub');
      const product = products.find(p => p.id === productId);
      const variant = selectedProduct?.variants.find(v => v.id === variantId);
      
      if (product && variant) {
        const newCartItem: CartItemWithDetails = {
          id: cartItems.length + 1,
          session_id: sessionId,
          product_id: productId,
          variant_id: variantId,
          quantity,
          created_at: new Date(),
          product,
          variant
        };
        
        setCartItems(prev => {
          const existingItem = prev.find(item => 
            item.product_id === productId && item.variant_id === variantId
          );
          
          if (existingItem) {
            return prev.map(item => 
              item.id === existingItem.id 
                ? { ...item, quantity: item.quantity + quantity }
                : item
            );
          } else {
            return [...prev, newCartItem];
          }
        });
      }
      
      await loadCart(); // Try to reload from API anyway
    } catch (error) {
      console.error('Failed to add to cart:', error);
    }
  };

  const cartItemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cartItems.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);

  const handleBackToProducts = () => {
    setCurrentView('products');
    setSelectedProduct(null);
  };

  const handleViewCart = () => {
    setCurrentView('cart');
  };

  const handleCheckout = () => {
    setCurrentView('checkout');
  };

  const handleOrderComplete = () => {
    setCartItems([]);
    setCurrentView('products');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-purple-50">
      <header className="bg-white shadow-sm border-b border-pink-100">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              {currentView !== 'products' && (
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={handleBackToProducts}
                  className="text-purple-600 hover:text-purple-800"
                >
                  <ArrowLeftIcon className="w-4 h-4 mr-2" />
                  Back
                </Button>
              )}
              <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                ✨ Fashion Store
              </h1>
            </div>
            
            <div className="flex items-center space-x-4">
              {currentView === 'products' && (
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Items</SelectItem>
                    <SelectItem value="shirts">👕 Shirts</SelectItem>
                    <SelectItem value="pants">👖 Pants</SelectItem>
                    <SelectItem value="dresses">👗 Dresses</SelectItem>
                    <SelectItem value="shoes">👟 Shoes</SelectItem>
                    <SelectItem value="accessories">👜 Accessories</SelectItem>
                  </SelectContent>
                </Select>
              )}
              
              <Button 
                variant="outline" 
                onClick={handleViewCart}
                className="relative border-purple-200 hover:border-purple-300"
              >
                <ShoppingCartIcon className="w-5 h-5 mr-2" />
                Cart
                {cartItemCount > 0 && (
                  <Badge 
                    variant="secondary" 
                    className="absolute -top-2 -right-2 bg-pink-500 text-white"
                  >
                    {cartItemCount}
                  </Badge>
                )}
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {currentView === 'products' && (
          <ProductGrid 
            products={products} 
            onProductClick={handleProductClick}
            isLoading={isLoading}
          />
        )}
        
        {currentView === 'product-detail' && selectedProduct && (
          <ProductDetail 
            product={selectedProduct}
            onAddToCart={handleAddToCart}
          />
        )}
        
        {currentView === 'cart' && (
          <ShoppingCart 
            items={cartItems}
            total={cartTotal}
            onCheckout={handleCheckout}
            onUpdateCart={loadCart}
          />
        )}
        
        {currentView === 'checkout' && (
          <Checkout 
            items={cartItems}
            total={cartTotal}
            sessionId={sessionId}
            onOrderComplete={handleOrderComplete}
          />
        )}
      </main>

      {/* Demo data notice */}
      <div className="fixed bottom-4 right-4 bg-yellow-100 border border-yellow-300 rounded-lg p-3 text-sm text-yellow-800 max-w-xs shadow-lg">
        <div className="flex items-center space-x-2">
          <span className="text-lg">📝</span>
          <div>
            <div className="font-semibold">Demo Mode</div>
            <div className="text-xs">Using sample data - API handlers are stubs</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
