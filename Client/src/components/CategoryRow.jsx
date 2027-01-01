import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from '@phosphor-icons/react';
import { apiRequest } from '../lib/api.js';
import { ProductCard } from './ProductCard.jsx';
import { ProductCardSkeleton } from './Skeletons.jsx';

/**
 * Lazy-loaded category showcase row for the landing page.
 * Fetches up to 8 in-stock, non-sample products only when scrolled near the viewport.
 */
export function CategoryRow({ slug, title, subtitle = '', tinted = false }) {
  const sectionRef = useRef(null);
  const [hasEntered, setHasEntered] = useState(false);
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      const raf = requestAnimationFrame(() => setHasEntered(true));
      return () => cancelAnimationFrame(raf);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setHasEntered(true);
          observer.disconnect();
        }
      },
      { rootMargin: '320px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!hasEntered) return undefined;
    let cancelled = false;

    apiRequest(
      `/products?category=${encodeURIComponent(slug)}&excludeSamples=true&inStockOnly=true&limit=8`
    )
      .then((res) => {
        if (cancelled) return;
        const list = res.products || [];
        setProducts(list);
        setTotal(res.total ?? list.length);
      })
      .catch(() => {
        if (!cancelled) {
          setProducts([]);
          setTotal(0);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [hasEntered, slug]);

  if (hasEntered && !loading && products.length === 0) {
    return null;
  }

  return (
    <section
      ref={sectionRef}
      className={`py-10 md:py-14 ${tinted ? 'bg-white/60 border-y border-gold/25' : ''}`}
    >
      <div className="container-x space-y-5 md:space-y-7">
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h2>{title}</h2>
              {!loading && total > 0 && (
                <span className="text-xs sm:text-sm font-medium text-muted lining-nums tabular-nums">
                  ({total} {total === 1 ? 'item' : 'items'})
                </span>
              )}
            </div>
            {subtitle && (
              <p className="text-sm text-muted mt-1 line-clamp-1">{subtitle}</p>
            )}
          </div>

          <Link
            to={`/shop?category=${encodeURIComponent(slug)}`}
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-wine hover:underline"
          >
            <span>View all</span>
            <ArrowRight size={15} />
          </Link>
        </div>

        {!hasEntered || loading ? (
          <>
            {/* Mobile skeleton strip */}
            <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1 lg:hidden" aria-busy="true">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="w-[46%] min-w-[162px] shrink-0">
                  <ProductCardSkeleton />
                </div>
              ))}
            </div>
            {/* Desktop 4-col skeleton */}
            <div className="hidden lg:grid lg:grid-cols-4 lg:gap-6" aria-busy="true">
              {Array.from({ length: 4 }).map((_, idx) => (
                <ProductCardSkeleton key={idx} />
              ))}
            </div>
          </>
        ) : (
          <>
            {/* Mobile (< lg): horizontal swipe up to 8 products */}
            <div className="no-scrollbar flex snap-x gap-3 overflow-x-auto pb-1 lg:hidden">
              {products.map((product) => (
                <div
                  key={product._id}
                  className="w-[46%] min-w-[162px] max-w-[210px] shrink-0 snap-start"
                >
                  <ProductCard product={product} />
                </div>
              ))}
            </div>

            {/* Desktop (>= lg): 4-column grid showing first 4 */}
            <div className="hidden lg:grid lg:grid-cols-4 lg:gap-6">
              {products.slice(0, 4).map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
