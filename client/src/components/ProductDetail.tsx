
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { PlusIcon, MinusIcon } from 'lucide-react';
import type { ProductWithVariants } from '../../../server/src/schema';

interface ProductDetailProps {
  product: ProductWithVariants;
  onAddToCart: (productId: number, variantId: number, quantity: number) => Promise<void>;
}

export function ProductDetail({ product, onAddToCart }: ProductDetailProps) {
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);

  const availableSizes = [...new Set(product.variants.map(v => v.size))];
  const availableColors = [...new Set(product.variants.map(v => v.color))];
  
  const selectedVariant = product.variants.find(
    v => v.size === selectedSize && v.color === selectedColor
  );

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

  const getCategoryEmoji = (category: string) => {
    const emojis: Record<string, string> = {
      shirts: '👕',
      pants: '👖', 
      dresses: '👗',
      shoes: '👟',
      accessories: '👜'
    };
    return emojis[category] || '🛍️';
  };

  const handleAddToCart = async () => {
    if (!selectedVariant) return;
    
    setIsAdding(true);
    try {
      await onAddToCart(product.id, selectedVariant.id, quantity);
      // Reset selections after successful add
      setSelectedSize('');
      setSelectedColor('');
      setQuantity(1);
    } catch (error) {
      console.error('Failed to add to cart:', error);
    } finally {
      setIsAdding(false);
    }
  };

  const canAddToCart = selectedSize && selectedColor && selectedVariant && selectedVariant.stock_quantity >= quantity;

  return (
    <div className="max-w-6xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Product Image */}
        <div className="relative">
          <img 
            src={product.image_url || '/placeholder-product.jpg'} 
            alt={product.name}
            className="w-full h-96 lg:h-[600px] object-cover rounded-lg shadow-xl"
          />
          <Badge className="absolute top-4 left-4 bg-purple-100 text-purple-800">
            {getCategoryEmoji(product.category)} {product.category}
          </Badge>
        </div>

        {/* Product Info */}
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{product.name}</h1>
            <p className="text-4xl font-bold text-purple-600 mb-4">
              ${product.price.toFixed(2)}
            </p>
            <p className="text-gray-600 leading-relaxed">{product.description}</p>
          </div>

          {/* Size Selection */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Size</label>
            <Select value={selectedSize} onValueChange={setSelectedSize}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a size" />
              </SelectTrigger>
              <SelectContent>
                {availableSizes.map((size: string) => (
                  <SelectItem key={size} value={size}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Color Selection */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Color</label>
            <Select value={selectedColor} onValueChange={setSelectedColor}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a color" />
              </SelectTrigger>
              <SelectContent>
                {availableColors.map((color: string) => (
                  <SelectItem key={color} value={color}>
                    <div className="flex items-center space-x-2">
                      <span>{getColorEmoji(color)}</span>
                      <span className="capitalize">{color}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Stock Info */}
          {selectedVariant && (
            <Card className="bg-green-50 border-green-200">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-green-800">
                    ✅ In Stock
                  </span>
                  <span className="text-sm text-green-600">
                    {selectedVariant.stock_quantity} available
                  </span>
                </div>
                <p className="text-xs text-green-600 mt-1">
                  SKU: {selectedVariant.sku}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Quantity Selection */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Quantity</label>
            <div className="flex items-center space-x-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                disabled={quantity <= 1}
              >
                <MinusIcon className="w-4 h-4" />
              </Button>
              <span className="text-lg font-medium w-12 text-center">{quantity}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setQuantity(quantity + 1)}
                disabled={selectedVariant ? quantity >= selectedVariant.stock_quantity : true}
              >
                <PlusIcon className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Add to Cart Button */}
          <Button
            onClick={handleAddToCart}
            disabled={!canAddToCart || isAdding}
            className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white py-6 text-lg font-semibold"
            size="lg"
          >
            {isAdding ? 'Adding to Cart...' : '🛒 Add to Cart'}
          </Button>

          {!canAddToCart && (selectedSize || selectedColor) && (
            <p className="text-sm text-amber-600 text-center">
              ⚠️ Please select both size and color to add to cart
            </p>
          )}

          <div className="text-xs text-gray-500 text-center">
            Added to store on {product.created_at.toLocaleDateString()}
          </div>
        </div>
      </div>
    </div>
  );
}
