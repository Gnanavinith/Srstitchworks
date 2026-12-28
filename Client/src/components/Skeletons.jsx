import { useState } from 'react';

export function ImageWithSkeleton({
  src,
  alt,
  className = '',
  containerClassName = '',
  loading = 'lazy',
}) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div className={`relative overflow-hidden bg-blush/75 ${containerClassName}`}>
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-pulse bg-gradient-to-br from-blush via-cream/70 to-blush"
        />
      )}
      <img
        src={src}
        alt={alt}
        loading={loading}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        className={`transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0'} ${className}`}
      />
    </div>
  );
}

export function CategoryGridSkeleton({ count = 5 }) {
  return (
    <div
      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4"
      aria-busy="true"
      aria-label="Loading categories"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="flex flex-col gap-2.5 animate-pulse">
          <div className="product-media rounded-sm bg-blush/80" />
          <div className="h-5 w-3/4 rounded bg-blush" />
        </div>
      ))}
    </div>
  );
}

export function ProductGridSkeleton({ count = 4 }) {
  return (
    <div className="product-grid" aria-busy="true" aria-label="Loading products">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="product-card animate-pulse">
          <div className="product-media bg-blush/80" />
          <div className="mt-1 h-4 w-20 rounded-full bg-blush" />
          <div className="h-5 w-4/5 rounded bg-blush" />
          <div className="h-4 w-1/3 rounded bg-blush" />
        </div>
      ))}
    </div>
  );
}

export function ServiceGridSkeleton({ count = 6, onDark = false }) {
  const lineTone = onDark ? 'bg-blush/90' : 'bg-blush';
  return (
    <div
      className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
      aria-busy="true"
      aria-label="Loading tailoring services"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="service-card animate-pulse">
          <div className="flex items-baseline justify-between gap-3">
            <div className={`h-7 w-1/2 rounded ${lineTone}`} />
            <div className={`h-5 w-20 rounded-full ${lineTone}`} />
          </div>
          <div className="space-y-2 py-1">
            <div className={`h-4 w-full rounded ${lineTone}`} />
            <div className={`h-4 w-5/6 rounded ${lineTone}`} />
          </div>
          <div className="flex items-center justify-between pt-2">
            <div className={`h-3.5 w-24 rounded ${lineTone}`} />
            <div className={`h-3.5 w-16 rounded ${lineTone}`} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function HeroSkeleton() {
  return (
    <section className="pt-6 pb-8 lg:py-0" aria-busy="true" aria-label="Loading hero">
      <div className="container-x hero animate-pulse">
        <div className="stitch-frame rounded-md bg-white/80 p-6 md:p-9 flex flex-col gap-4">
          <div className="h-3.5 w-48 rounded-full bg-blush" />
          <div className="space-y-2.5">
            <div className="h-10 w-5/6 rounded bg-blush" />
            <div className="h-10 w-2/3 rounded bg-blush" />
          </div>
          <div className="space-y-2 pt-1">
            <div className="h-4 w-full rounded bg-blush/80" />
            <div className="h-4 w-4/5 rounded bg-blush/80" />
          </div>
          <div className="cta-row pt-2">
            <div className="h-12 w-36 rounded-full bg-blush" />
            <div className="h-12 w-44 rounded-full bg-blush/70" />
          </div>
        </div>

        <div className="grid grid-cols-[7fr_5fr] gap-3 lg:gap-4 h-full min-h-0 items-stretch">
          <div className="hero-image bg-blush/85" />
          <div className="grid grid-rows-2 gap-3 lg:gap-4 min-h-0">
            <div className="rounded-sm bg-blush/80" />
            <div className="rounded-sm bg-blush/75" />
          </div>
        </div>
      </div>
    </section>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div className="container-x section animate-pulse" aria-busy="true">
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        <div className="aspect-[3/4] rounded-sm bg-blush" />
        <div className="flex flex-col gap-4">
          <div className="h-5 w-32 rounded-full bg-blush" />
          <div className="h-10 w-3/4 rounded bg-blush" />
          <div className="h-7 w-28 rounded bg-blush" />
          <div className="h-24 w-full rounded bg-blush" />
          <div className="h-12 w-full rounded-full bg-blush" />
        </div>
      </div>
    </div>
  );
}
