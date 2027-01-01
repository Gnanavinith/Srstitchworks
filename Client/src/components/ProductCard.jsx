import { Link } from 'react-router-dom';
import { formatINR, getDiscountInfo } from '../config/business.js';
import { assetUrl, optimizeCloudinaryUrl } from '../config/cloudinaryAssets.js';
import { ImageWithSkeleton } from './Skeletons.jsx';

export function ProductCard({ product }) {
  const rawImage = product.images?.[0]?.url || assetUrl('/images/prod-saree-maroon.jpg');
  const mainImage = optimizeCloudinaryUrl(rawImage, 640);
  const isOutOfStock = product.stockStatus === 'out_of_stock';
  const discount = getDiscountInfo(product.price, product.originalPrice);

  return (
    <Link to={`/product/${product.slug}`} className="product-card group h-full">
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
        {isOutOfStock ? (
          <span className="absolute top-2.5 right-2.5 rounded-full bg-ink/85 px-2.5 py-0.5 text-xs font-medium text-cream">
            Out of Stock
          </span>
        ) : (
          discount.hasDiscount &&
          discount.percent > 0 && (
            <span className="font-body absolute top-2.5 right-2.5 rounded-full bg-whatsapp px-2.5 py-0.5 text-xs font-semibold text-white shadow-xs lining-nums tabular-nums">
              {discount.percent}% OFF
            </span>
          )
        )}
      </div>

      <div className="flex flex-1 min-w-0 flex-col gap-1.5 pt-1">
        <div className="flex min-h-6 flex-nowrap items-center justify-between gap-1.5">
          {product.category?.name && (
            <span className="truncate text-[11px] sm:text-xs font-medium text-muted">
              {product.category.name}
            </span>
          )}
          {product.stitchingAvailable && (
            <span className="inline-flex shrink-0 items-center rounded-full bg-blush px-2.5 py-0.5 text-[11px] font-medium text-wine">
              + Stitching
            </span>
          )}
        </div>

        <h3 className="product-title !text-lg sm:!text-xl min-h-[2.6em] line-clamp-2 break-words group-hover:text-wine transition-colors">
          {product.title}
        </h3>

        <div className="mt-auto flex items-baseline justify-between gap-2 border-t border-gold/20 pt-1.5">
          <div className="flex flex-wrap items-baseline gap-1.5 min-w-0">
            <span className="price text-base sm:text-lg tabular-nums">{formatINR(product.price)}</span>
            {discount.hasDiscount && (
              <span className="font-body text-xs text-muted line-through lining-nums tabular-nums">
                {formatINR(discount.originalPrice)}
              </span>
            )}
          </div>
          <span className="shrink-0 whitespace-nowrap font-mono text-[11px] tracking-wide text-muted">
            {product.productCode}
          </span>
        </div>
      </div>
    </Link>
  );
}
