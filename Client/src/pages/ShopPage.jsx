import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MagnifyingGlass, FunnelSimple, X } from '@phosphor-icons/react';
import { apiRequest } from '../lib/api.js';
import { ProductCard } from '../components/ProductCard.jsx';
import { ProductCardSkeleton, ProductGridSkeleton } from '../components/Skeletons.jsx';
import { ChipScrollRow } from '../components/ChipScrollRow.jsx';
import { SEO } from '../components/SEO.jsx';

const SIZE_OPTIONS = ['all', 'Free Size', 'Unstitched', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'];

const PRICE_RANGES = [
  { id: 'all', label: 'All prices', min: '', max: '' },
  { id: 'under-750', label: 'Under ₹750', min: '', max: '750' },
  { id: '750-2000', label: '₹750 – ₹2,000', min: '750', max: '2000' },
  { id: 'above-2000', label: '₹2,000+', min: '2000', max: '' },
];

const DEFAULT_SHOP_TITLE = 'Boutique Shop';
const DEFAULT_SHOP_SEO_TITLE = 'Boutique Shop | Sarees, Chudithar & Nighties | SR';
const DEFAULT_SHOP_DESC =
  'Explore sarees, unstitched chudithar & blouse materials (with optional custom stitching), comfortable frog-model & 3XL–5XL nighties, and everyday cotton innerwear.';
const DEFAULT_SHOP_META_DESC =
  'Shop sarees, chudithar material, blouse pieces, frog-model & 3XL–5XL nighties at SR Stitch Works Coimbatore. Order via WhatsApp.';

const CATEGORY_FALLBACKS = {
  sarees: {
    name: 'Sarees',
    seoTitle: 'Saree Shop in Coimbatore | SR Stitch Works',
    seoDescription:
      'Shop silk & silk-cotton sarees in Coimbatore with optional blouse stitching. Enquiries welcome from Salem & Sathyamangalam via WhatsApp.',
    description:
      'Handpicked silk, soft silk-cotton, and festive drapes curated in Coimbatore with optional blouse stitching.',
  },
  'chudithar-material': {
    name: 'Chudithar Material',
    seoTitle: 'Chudithar Material Coimbatore | SR Stitch Works',
    seoDescription:
      'Unstitched chudithar material in Coimbatore with custom stitching option. Enquiries welcome from Salem, Tiruppur & Sathyamangalam.',
    description:
      'Breathable cotton, silk-cotton, and embroidered unstitched sets with dupatta — ready to tailor to your fit.',
  },
  'designer-blouse-material': {
    name: 'Designer Blouse Material',
    seoTitle: 'Designer Blouse Material Coimbatore | SR Stitch',
    seoDescription:
      'Zari & brocade blouse material in Coimbatore with custom stitching. Enquiries welcome from Salem & Sathyamangalam on WhatsApp.',
    description:
      'Rich brocade, zari woven, and patterned blouse fabrics paired with custom boutique tailoring.',
  },
  nighties: {
    name: 'Nighties',
    seoTitle: '3XL 4XL 5XL & Frog Nighties Coimbatore | SR Stitch',
    seoDescription:
      'Pure cotton frog-model and 3XL, 4XL, 5XL plus-size nighties in Coimbatore. Enquire from Tiruppur, Salem & Sathyamangalam on WhatsApp.',
    description:
      'Pure cotton everyday comfort including frog-model pleated nighties and extended 3XL, 4XL & 5XL sizes.',
  },
  panties: {
    name: 'Panties',
    seoTitle: 'Cotton Women’s Panties Coimbatore | SR Stitch',
    seoDescription:
      'Soft combed cotton everyday women’s panties at SR Stitch Works in Coimbatore. Confirm sizes and colours directly on WhatsApp.',
    description: 'Soft combed cotton everyday innerwear multipacks in gentle breathable fabrics.',
  },
};

export function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const activeCategory = searchParams.get('category') || 'all';
  const activeSize = searchParams.get('size') || 'all';
  const activePriceId = searchParams.get('price') || 'all';
  const initialQuery = searchParams.get('q') || '';

  const [searchInput, setSearchInput] = useState(initialQuery);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const loadMoreRef = useRef(null);

  useEffect(() => {
    apiRequest('/categories')
      .then((res) => setCategories(res.categories || []))
      .catch(() => {});
  }, []);

  const buildProductsQuery = useCallback(
    (pageNum) => {
      const params = new URLSearchParams();
      if (activeCategory !== 'all') params.set('category', activeCategory);
      if (activeSize !== 'all') params.set('size', activeSize);
      if (initialQuery.trim()) params.set('search', initialQuery.trim());

      const priceCfg = PRICE_RANGES.find((p) => p.id === activePriceId);
      if (priceCfg?.min) params.set('minPrice', priceCfg.min);
      if (priceCfg?.max) params.set('maxPrice', priceCfg.max);

      params.set('page', String(pageNum));
      params.set('limit', '24');
      return params.toString();
    },
    [activeCategory, activeSize, activePriceId, initialQuery]
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    apiRequest(`/products?${buildProductsQuery(1)}`)
      .then((res) => {
        if (cancelled) return;
        setProducts(res.products || []);
        setPage(res.page || 1);
        setTotal(res.total ?? (res.products?.length || 0));
        setTotalPages(res.totalPages || 1);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [buildProductsQuery]);

  const handleLoadMore = useCallback(async () => {
    if (loadingMore || page >= totalPages) return;
    const nextPage = page + 1;
    setLoadingMore(true);
    try {
      const res = await apiRequest(`/products?${buildProductsQuery(nextPage)}`);
      setProducts((prev) => {
        const seen = new Set(prev.map((item) => item._id));
        const incoming = (res.products || []).filter((item) => !seen.has(item._id));
        return [...prev, ...incoming];
      });
      setPage(res.page || nextPage);
      setTotal(res.total ?? total);
      setTotalPages(res.totalPages || totalPages);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, page, totalPages, total, buildProductsQuery]);

  useEffect(() => {
    if (loading || loadingMore || products.length >= total) return undefined;
    const target = loadMoreRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          handleLoadMore();
        }
      },
      { rootMargin: '400px 0px' }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [loading, loadingMore, products.length, total, handleLoadMore]);

  function updateFilter(key, value) {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next);
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    updateFilter('q', searchInput.trim());
  }

  function clearAllFilters() {
    setSearchInput('');
    setSearchParams({});
  }

  const hasFilters =
    activeCategory !== 'all' || activeSize !== 'all' || activePriceId !== 'all' || Boolean(initialQuery);

  const categoryFallback =
    activeCategory !== 'all' ? CATEGORY_FALLBACKS[activeCategory] : null;
  const activeCategoryDoc =
    activeCategory !== 'all'
      ? categories.find((cat) => cat.slug === activeCategory) || categoryFallback
      : null;

  const pageTitle = activeCategoryDoc?.name || DEFAULT_SHOP_TITLE;
  const pageDescription = activeCategoryDoc?.description || DEFAULT_SHOP_DESC;
  const seoTitle =
    activeCategoryDoc
      ? categoryFallback?.seoTitle || `${activeCategoryDoc.name} in Coimbatore | SR Stitch Works`
      : DEFAULT_SHOP_SEO_TITLE;
  const seoDescription =
    activeCategoryDoc
      ? categoryFallback?.seoDescription || activeCategoryDoc.description || DEFAULT_SHOP_META_DESC
      : DEFAULT_SHOP_META_DESC;
  const canonicalPath =
    activeCategory !== 'all' ? `/shop?category=${activeCategory}` : '/shop';

  return (
    <div className="container-x pb-10">
      <SEO title={seoTitle} description={seoDescription} canonicalPath={canonicalPath} />

      <div className="pt-6 pb-4">
        <h1 className="!text-[clamp(2rem,3.5vw,3rem)] leading-tight lg:whitespace-nowrap">
          {pageTitle}
        </h1>
        <p className="mt-2 !max-w-[90ch] text-sm md:text-base text-muted line-clamp-2">
          {pageDescription}
        </p>
      </div>

      {/* Filters */}
      <div className="mb-5 space-y-3 rounded-md bg-white p-4 border border-gold/30">
        <div className="flex flex-col md:flex-row gap-3">
          <form onSubmit={handleSearchSubmit} className="flex flex-1 gap-2">
            <div className="relative flex-1">
              <MagnifyingGlass
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
              />
              <input
                type="search"
                aria-label="Search products"
                className="input !pl-10 !min-h-11"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search sarees, frog nighty, product code..."
              />
            </div>
            <button type="submit" className="btn btn-primary !min-h-11 !px-5 text-sm shrink-0">
              Search
            </button>
          </form>

          <div className="grid grid-cols-2 gap-2 md:flex md:shrink-0">
            <label className="sr-only" htmlFor="filter-size">Size</label>
            <select
              id="filter-size"
              className="input !min-h-11 !w-full md:!w-auto text-sm"
              value={activeSize}
              onChange={(e) => updateFilter('size', e.target.value)}
            >
              {SIZE_OPTIONS.map((sz) => (
                <option key={sz} value={sz}>
                  {sz === 'all' ? 'All sizes' : `Size: ${sz}`}
                </option>
              ))}
            </select>

            <label className="sr-only" htmlFor="filter-price">Price range</label>
            <select
              id="filter-price"
              className="input !min-h-11 !w-full md:!w-auto text-sm"
              value={activePriceId}
              onChange={(e) => updateFilter('price', e.target.value)}
            >
              {PRICE_RANGES.map((pr) => (
                <option key={pr.id} value={pr.id}>
                  {pr.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Category Chips */}
        <ChipScrollRow
          activeKey={activeCategory}
          role="group"
          aria-label="Filter by category"
        >
          <button
            type="button"
            aria-pressed={activeCategory === 'all'}
            onClick={() => updateFilter('category', 'all')}
            className="chip !min-h-9 !px-4 text-sm font-medium"
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat._id}
              type="button"
              aria-pressed={activeCategory === cat.slug}
              onClick={() => updateFilter('category', cat.slug)}
              className="chip !min-h-9 !px-4 text-sm font-medium"
            >
              {cat.name}
            </button>
          ))}
        </ChipScrollRow>

        {hasFilters && (
          <div className="flex items-center justify-between text-xs text-muted pt-2 border-t border-gold/20">
            <span className="inline-flex items-center gap-1.5">
              <FunnelSimple size={14} />
              Showing {products.length} of {total} matching item(s)
            </span>
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1 text-wine font-medium hover:underline"
            >
              <X size={14} />
              Reset all filters
            </button>
          </div>
        )}
      </div>

      {error && (
        <div role="alert" className="mb-5 rounded-md bg-blush p-4 text-sm text-wine-dark">
          {error}
        </div>
      )}

      {loading ? (
        <ProductGridSkeleton count={8} />
      ) : products.length === 0 ? (
        <div className="stitch-frame rounded-md bg-white p-10 text-center space-y-4">
          <h2 className="font-display text-3xl text-wine">No matching items found</h2>
          <p className="text-muted mx-auto">
            Try clearing a filter, searching a broader term, or ask us directly on WhatsApp if you
            are looking for a specific colour or size.
          </p>
          <button type="button" onClick={clearAllFilters} className="btn btn-primary">
            Show all products
          </button>
        </div>
      ) : (
        <>
          <div className="product-grid">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
            {loadingMore &&
              Array.from({ length: 4 }).map((_, idx) => (
                <ProductCardSkeleton key={`more-skeleton-${idx}`} />
              ))}
          </div>

          {products.length < total && (
            <div ref={loadMoreRef} className="mt-8 flex flex-col items-center gap-2 text-center">
              <p className="text-xs text-muted">
                Showing {products.length} of {total} products
              </p>
              <button
                type="button"
                onClick={handleLoadMore}
                disabled={loadingMore}
                className="btn btn-outline"
              >
                {loadingMore
                  ? 'Loading more...'
                  : `Load more products (${total - products.length} more)`}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
