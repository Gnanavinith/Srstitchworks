import { Link } from 'react-router-dom';
import { formatINR } from '../config/business.js';
import { assetUrl } from '../config/cloudinaryAssets.js';
import { ImageWithSkeleton } from './Skeletons.jsx';

export function ProductCard({ product }) {
  const mainImage = product.images?.[0]?.url || assetUrl('/images/prod-saree-maroon.jpg');
  const isOutOfStock = product.stockStatus === 'out_of_stock';

  return (
    <Link to={`/product/${product.slug}`} className="product-card group">
      <div className="product-media relative">
        <ImageWithSkeleton
          src={mainImage}
          alt={`${product.title} — ${product.category?.name || 'SR Stitch Works'} (${product.productCode})`}
          containerClassName="h-full w-full"
          className="h-full w-full object-cover"
        />
        {product.isSample && (
          <span className="absolute top-2.5 left-2.5 rounded-full bg-cream/95 px-2.5 py-0.5 text-xs font-medium text-wine shadow-xs">
            Sample
          </span>
        )}
        {isOutOfStock && (
          <span className="absolute top-2.5 right-2.5 rounded-full bg-ink/85 px-2.5 py-0.5 text-xs font-medium text-cream">
            Out of Stock
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5 pt-1">
        {product.category?.name && (
          <span className="text-xs font-medium text-muted">{product.category.name}</span>
        )}
        {product.stitchingAvailable && (
          <span className="tag text-xs py-0.5 px-2.5">+ Stitching</span>
        )}
      </div>

      <h3 className="product-title group-hover:text-wine transition-colors">
        {product.title}
      </h3>

      <div className="flex items-baseline justify-between gap-2">
        <span className="price">{formatINR(product.price)}</span>
        <span className="text-xs text-muted">{product.productCode}</span>
      </div>
    </Link>
  );
}
