
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { trpc } from '@/utils/trpc';
import type { CartItemWithDetails, CheckoutInput } from '../../../server/src/schema';

interface CheckoutProps {
  items: CartItemWithDetails[];
  total: number;
  sessionId: string;
  onOrderComplete: () => void;
}

export function Checkout({ items, total, sessionId, onOrderComplete }: CheckoutProps) {
  const [formData, setFormData] = useState<CheckoutInput>({
    session_id: sessionId,
    customer_name: '',
    customer_email: '',
    customer_phone: '',
    shipping_address: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderComplete, setOrderComplete] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      const order = await trpc.checkout.mutate(formData);
      console.log('📝 Checkout completed (stub):', order);
      setOrderComplete(true);
      
      // Simulate successful order completion
      setTimeout(() => {
        onOrderComplete();
      }, 3000);
    } catch (error) {
      console.error('Checkout failed:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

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

  if (orderComplete) {
    return (
      <div className="max-w-2xl mx-auto text-center">
        <Card className="bg-green-50 border-green-200">
          <CardContent className="py-16">
            <div className="text-6xl mb-4">🎉</div>
            <h2 className="text-3xl font-bold text-green-800 mb-4">Order Complete!</h2>
            <p className="text-green-600 mb-4">
              Thank you for your purchase! Your order has been successfully placed.
            </p>
            <p className="text-sm text-green-500">
              Redirecting to store in a few seconds...
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Order Summary */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <span>📋</span>
              <span>Order Summary</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {items.map((item: CartItemWithDetails) => (
              <div key={item.id} className="flex items-center space-x-4 py-2">
                <img 
                  src={item.product.image_url || '/placeholder-product.jpg'}
                  alt={item.product.name}
                  className="w-16 h-16 object-cover rounded-md"
                />
                
                <div className="flex-1">
                  <h3 className="font-medium">{item.product.name}</h3>
                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                    <Badge variant="outline" className="text-xs">
                      {item.variant.size}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {getColorEmoji(item.variant.color)} {item.variant.color}
                    </Badge>
                    <span>Qty: {item.quantity}</span>
                  </div>
                </div>
                
                <span className="font-medium">
                  ${(item.product.price * item.quantity).toFixed(2)}
                </span>
              </div>
            ))}
            
            <Separator />
            <div className="flex justify-between items-center text-xl font-bold">
              <span>Total:</span>
              <span className="text-purple-600">${total.toFixed(2)}</span>
            </div>
          </CardContent>
        </Card>

        {/* Checkout Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <span>🚚</span>
              <span>Shipping Information</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="customer_name">Full Name</Label>
                <Input
                  id="customer_name"
                  value={formData.customer_name}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setFormData((prev: CheckoutInput) => ({ ...prev, customer_name: e.target.value }))
                  }
                  placeholder="Enter your full name"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="customer_email">Email Address</Label>
                <Input
                  id="customer_email"
                  type="email"
                  value={formData.customer_email}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setFormData((prev: CheckoutInput) => ({ ...prev, customer_email: e.target.value }))
                  }
                  placeholder="Enter your email"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="customer_phone">Phone Number</Label>
                <Input
                  id="customer_phone"
                  type="tel"
                  value={formData.customer_phone}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setFormData((prev: CheckoutInput) => ({ ...prev, customer_phone: e.target.value }))
                  }
                  placeholder="Enter your phone number"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="shipping_address">Shipping Address</Label>
                <Input
                  id="shipping_address"
                  value={formData.shipping_address}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setFormData((prev: CheckoutInput) => ({ ...prev, shipping_address: e.target.value }))
                  }
                  placeholder="Enter your full address"
                  required
                />
              </div>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white py-6 text-lg font-semibold"
                size="lg"
              >
                {isSubmitting ? 'Processing Order...' : '💳 Complete Order'}
              </Button>

              <p className="text-xs text-gray-500 text-center">
                🔒 Your information is secure and will be processed safely
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
