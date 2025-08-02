
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { PlusIcon, MinusIcon, TrashIcon } from 'lucide-react';
import type { CartItemWithDetails } from '../../../server/src/schema';

interface ShoppingCartProps {
  items: CartItemWithDetails[];
  total: number;
  onCheckout: () => void;
  onUpdateCart: () => void;
}

export function ShoppingCart({ items, total, onCheckout, onUpdateCart }: ShoppingCartProps) {
  const getColorEmoji = (color: string) => {
    const colorEmojis: Record<string, string> = {
      black: '⚫',
      white: '⚪',
      red: '🔴',
      blue: '🔵',
      green: '🟢',
      yellow: '🟡',
      purple: '🟣',
      pink: '🩷',
      gray: '⚫',
      brown: '🤎'
    };
    return colorEmojis[color] || '🔘';
  };

  // Stub functions for cart operations - these would normally call tRPC mutations
  const handleUpdateQuantity = async (itemId: number, newQuantity: number) => {
    console.log('📝 Stub: Update cart item quantity', { itemId, newQuantity });
    // In real implementation, this would call trpc.updateCartItem.mutate()
    onUpdateCart();
  };

  const handleRemoveItem = async (itemId: number) => {
    console.log('📝 Stub: Remove cart item', { itemId });
    // In real implementation, this would call trpc.removeFromCart.mutate()
    onUpdateCart();
  };

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto">
        <Card className="text-center py-16">
          <CardContent>
            <div className="text-6xl mb-4">🛒</div>
            <h2 className="text-2xl font-semibold text-gray-600 mb-2">Your cart is empty</h2>
            <p className="text-gray-500 mb-6">Add some beautiful items to get started!</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl flex items-center space-x-2">
            <span>🛒</span>
            <span>Shopping Cart</span>
            <Badge variant="secondary">{items.length} items</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {items.map((item: CartItemWithDetails) => (
            <div key={item.id} className="border rounded-lg p-4 bg-gray-50">
              <div className="flex items-start space-x-4">
                <img 
                  src={item.product.image_url || '/placeholder-product.jpg'}
                  alt={item.product.name}
                  className="w-20 h-20 object-cover rounded-md"
                />
                
                <div className="flex-1 space-y-2">
                  <div>
                    <h3 className="font-semibold text-lg">{item.product.name}</h3>
                    <p className="text-sm text-gray-600">{item.product.description}</p>
                  </div>
                  
                  <div className="flex items-center space-x-4">
                    <Badge variant="outline">
                      Size: {item.variant.size}
                    </Badge>
                    <Badge variant="outline">
                      {getColorEmoji(item.variant.color)} {item.variant.color}
                    </Badge>
                    <span className="text-sm text-gray-500">
                      SKU: {item.variant.sku}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="text-sm font-medium">Quantity:</span>
                      <div className="flex items-center space-x-1">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleUpdateQuantity(item.id, item.quantity - 1)}
                          disabled={item.quantity <= 1}
                        >
                          <MinusIcon className="w-3 h-3" />
                        </Button>
                        <span className="w-8 text-center font-medium">{item.quantity}</span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)}
                          disabled={item.quantity >= item.variant.stock_quantity}
                        >
                          <PlusIcon className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                    
                    
                    <div className="flex items-center space-x-4">
                      <span className="text-lg font-bold text-purple-600">
                        ${(item.product.price * item.quantity).toFixed(2)}
                      </span>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleRemoveItem(item.id)}
                      >
                        <TrashIcon className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
          
          <Separator className="my-6" />
          
          <div className="space-y-4">
            <div className="flex justify-between items-center text-xl font-bold">
              <span>Total:</span>
              <span className="text-purple-600">${total.toFixed(2)}</span>
            </div>
            
            <Button 
              onClick={onCheckout}
              className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white py-6 text-lg font-semibold"
              size="lg"
            >
              🎉 Proceed to Checkout
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
