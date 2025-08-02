
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import type { Product } from '../../../server/src/schema';

interface ProductGridProps {
  products: Product[];
  onProductClick: (product: Product) => void;
  isLoading: boolean;
}

export function ProductGrid({ products, onProductClick, isLoading }: ProductGridProps) {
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

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      shirts: 'bg-blue-100 text-blue-800',
      pants: 'bg-indigo-100 text-indigo-800',
      dresses: 'bg-pink-100 text-pink-800',
      shoes: 'bg-green-100 text-green-800',
      accessories: 'bg-purple-100 text-purple-800'
    };
    return colors[category] || 'bg-gray-100 text-gray-800';
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {Array.from({ length: 8 }).map((_, index) => (
          <Card key={index} className="overflow-hidden">
            <Skeleton className="w-full h-64" />
            <CardContent className="p-4">
              <Skeleton className="h-4 w-3/4 mb-2" />
              <Skeleton className="h-3 w-full mb-2" />
              <Skeleton className="h-3 w-2/3" />
            </CardContent>
            <CardFooter className="p-4 pt-0">
              <Skeleton className="h-6 w-20" />
            </CardFooter>
          </Card>
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="text-6xl mb-4">🛍️</div>
        <h2 className="text-2xl font-semibold text-gray-600 mb-2">No products found</h2>
        <p className="text-gray-500">Try selecting a different category or check back later!</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {products.map((product: Product) => (
        <Card 
          key={product.id} 
          className="overflow-hidden cursor-pointer transition-all duration-200 hover:shadow-xl hover:scale-105 border-pink-100 hover:border-purple-200"
          onClick={() => onProductClick(product)}
        >
          <div className="relative">
            <img 
              src={product.image_url || '/placeholder-product.jpg'} 
              alt={product.name}
              className="w-full h-64 object-cover"
            />
            <Badge 
              className={`absolute top-3 left-3 ${getCategoryColor(product.category)}`}
            >
              {getCategoryEmoji(product.category)} {product.category}
            </Badge>
          </div>
          
          <CardContent className="p-4">
            <h3 className="font-semibold text-lg mb-2 text-gray-800">{product.name}</h3>
            <p className="text-gray-600 text-sm line-clamp-2">{product.description}</p>
          </CardContent>
          
          <CardFooter className="p-4 pt-0 flex justify-between items-center">
            <span className="text-2xl font-bold text-purple-600">
              ${product.price.toFixed(2)}
            </span>
            <span className="text-xs text-gray-500">
              Added {product.created_at.toLocaleDateString()}
            </span>
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}
