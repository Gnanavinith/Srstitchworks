import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useParams } from 'react-router-dom';
import {
  ShoppingBag,
  WhatsappLogo,
  Scissors,
  CheckCircle,
  Minus,
  Plus,
  ArrowLeft,
} from '@phosphor-icons/react';
import { apiRequest } from '../lib/api.js';
import { BUSINESS_CONFIG, buildWhatsAppUrl, formatINR, getDiscountInfo } from '../config/business.js';
import { assetUrl } from '../config/cloudinaryAssets.js';
import { useCart } from '../context/CartContext.jsx';
import { ProductCard } from '../components/ProductCard.jsx';
import { ProductDetailSkeleton, ProductGridSkeleton } from '../components/Skeletons.jsx';
import { SEO } from '../components/SEO.jsx';
import { buildProductAlt, buildProductSeoMeta } from '../config/seoConfig.js';
import { buildBreadcrumbJsonLd, buildProductJsonLd } from '../config/seoSchemas.js';

export function ProductPage() {
  const { idOrSlug } = useParams();
  const { addItem, getProductCartQuantity } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColour, setSelectedColour] = useState('');
  const [quantity, setQuantity] = useState(1);

  // Stitching add-on state
  const [stitchingAdded, setStitchingAdded] = useState(false);
  const [stitchingStyle, setStitchingStyle] = useState('');
  const [measurementMode, setMeasurementMode] = useState('measurements');
  const [measurements, setMeasurements] = useState('');
  const [stitchingNotes, setStitchingNotes] = useState('');

  const [addedFeedback, setAddedFeedback] = useState(false);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [relatedLoading, setRelatedLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError('');
    setActiveImageIdx(0);
    setAddedFeedback(false);
    setRelatedProducts([]);
    apiRequest(`/products/${idOrSlug}`)
      .then((res) => {
        const p = res.product;
        setProduct(p);
        setSelectedSize(p.sizes?.[0] || 'Free Size');
        setSelectedColour(p.colours?.[0] || '');
        setStitchingAdded(false);
        setStitchingStyle(p.stitchingStyles?.[0] || 'Standard Boutique Fit');
        setMeasurementMode('measurements');
        setMeasurements('');
        setStitchingNotes('');
        setQuantity(1);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [idOrSlug]);

  useEffect(() => {
    if (!product?._id) return undefined;
    let cancelled = false;
    setRelatedLoading(true);

    const catSlug = product.category?.slug;
    const catRequest = catSlug
      ? apiRequest(`/products?category=${encodeURIComponent(catSlug)}&limit=6`)
      : Promise.resolve({ products: [] });

    catRequest
      .then(async (catRes) => {
        const seen = new Set([String(product._id)]);
        const combined = [];

        for (const item of catRes.products || []) {
          if (seen.has(String(item._id))) continue;
          seen.add(String(item._id));
          combined.push(item);
          if (combined.length >= 4) break;
        }

        if (combined.length < 4) {
          const fallbackRes = await apiRequest('/products?limit=8').catch(() => ({ products: [] }));
          for (const item of fallbackRes.products || []) {
            if (seen.has(String(item._id))) continue;
            seen.add(String(item._id));
            combined.push(item);
            if (combined.length >= 4) break;
          }
        }

        if (!cancelled) {
          setRelatedProducts(combined);
        }
      })
      .catch(() => {
        if (!cancelled) setRelatedProducts([]);
      })
      .finally(() => {
        if (!cancelled) setRelatedLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [product?._id, product?.category?.slug]);

  if (loading) return <ProductDetailSkeleton />;

  if (error || !product) {
    return (
      <div className="container-x section text-center space-y-4">
        <h1>Product Not Found</h1>
        <p className="text-muted mx-auto">{error || 'This item may no longer be available.'}</p>
        <Link to="/shop" className="btn btn-primary">
          Back to Shop
        </Link>
      </div>
    );
  }

  const images =
    product.images?.length > 0
      ? product.images
      : [{ url: assetUrl('/images/prod-saree-maroon.jpg'), caption: product.title }];
  const currentImg = images[activeImageIdx] || images[0];
  const isOutOfStock = product.stockStatus === 'out_of_stock' || Number(product.stockQty) <= 0;
  const maxStock = isOutOfStock ? 0 : Math.min(20, Math.max(1, Number(product.stockQty ?? 20)));
  const inCartQty = getProductCartQuantity(product._id);
  const remainingAvailable = Math.max(0, maxStock - inCartQty);
  const effectiveQty = remainingAvailable > 0 ? Math.min(quantity, remainingAvailable) : 1;

  const stitchFee = stitchingAdded && product.stitchingAvailable ? Number(product.stitchingCharge || 0) : 0;
  const unitTotal = Number(product.price || 0) + stitchFee;
  const totalEstimate = unitTotal * effectiveQty;

  const stockLabel =
    isOutOfStock
      ? 'Out of Stock'
      : product.stockStatus === 'low_stock' || product.stockQty <= 3
      ? `Only ${product.stockQty} left`
      : 'In Stock';

  function handleAddToCart() {
    if (isOutOfStock || remainingAvailable <= 0) return;
    addItem({
      productId: product._id,
      slug: product.slug,
      productCode: product.productCode,
      title: product.title,
      image: images[0]?.url || '',
      price: product.price,
      stockQty: product.stockQty,
      size: selectedSize,
      colour: selectedColour,
      quantity: effectiveQty,
      stitchingAdded: Boolean(stitchingAdded && product.stitchingAvailable),
      stitchingCharge: product.stitchingAvailable ? Number(product.stitchingCharge || 0) : 0,
      stitchingStyle: stitchingAdded ? stitchingStyle : '',
      measurementMode: stitchingAdded ? measurementMode : 'none',
      measurements: stitchingAdded && measurementMode === 'measurements' ? measurements.trim() : '',
      stitchingNotes: stitchingAdded ? stitchingNotes.trim() : '',
    });
    setQuantity(1);
    setAddedFeedback(true);
  }

  function buildProductWhatsAppUrl() {
    const productLink =
      typeof window !== 'undefined'
        ? `${window.location.origin}/product/${product.slug}`
        : `/product/${product.slug}`;
    const lines = [
      `Vanakkam ${BUSINESS_CONFIG.shopName}!`,
      `I am interested in: ${product.title} (${product.productCode})`,
      `Price: ${formatINR(product.price)}`,
      selectedSize ? `Size: ${selectedSize}` : '',
      selectedColour ? `Colour: ${selectedColour}` : '',
      `Quantity: ${effectiveQty}`,
      `Link: ${productLink}`,
    ].filter(Boolean);

    if (stitchingAdded && product.stitchingAvailable) {
      lines.push(`+ Add Stitching: Yes (${formatINR(stitchFee)})`);
      if (stitchingStyle) lines.push(`Style: ${stitchingStyle}`);
      lines.push(
        `Sizing: ${
          measurementMode === 'sample'
            ? 'I will give a sample garment'
            : measurements.trim() || 'Will share measurements'
        }`
      );
      if (stitchingNotes.trim()) lines.push(`Stitching Notes: ${stitchingNotes.trim()}`);
      lines.push(`Estimated Total: ${formatINR(totalEstimate)}`);
    }

    lines.push('');
    lines.push('(If I have a reference design photo, I will attach it in this chat.)');
    return buildWhatsAppUrl(lines.join('\n'));
  }

  const productSeo = buildProductSeoMeta(product);
  const ogAvailability = isOutOfStock ? 'out of stock' : 'in stock';

  return (
    <div className="container-x py-3 pb-6 md:py-12 space-y-4 md:space-y-8">
      <SEO
        title={productSeo.title}
        description={productSeo.description}
        canonicalPath={`/product/${product.slug}`}
        noIndex={productSeo.noIndex}
        ogImage={currentImg.url}
        ogImageAlt={buildProductAlt(product)}
        ogType="product"
        productMeta={{
          price: Number(product.price || 0),
          currency: 'INR',
          availability: ogAvailability,
          sku: product.productCode,
        }}
        jsonLd={[
          buildProductJsonLd(product),
          buildBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Shop', path: '/shop' },
            ...(product.category?.slug
              ? [{ name: product.category.name, path: `/shop?category=${product.category.slug}` }]
              : []),
            { name: product.title, path: `/product/${product.slug}` },
          ]),
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/shop"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-wine hover:underline"
        >
          <ArrowLeft size={16} />
          <span>Back to Shop</span>
        </Link>

        <nav aria-label="Breadcrumb" className="hidden md:flex items-center gap-1.5 text-xs text-muted">
          <Link to="/" className="hover:text-wine hover:underline">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <Link to="/shop" className="hover:text-wine hover:underline">
            Shop
          </Link>
          {product.category?.slug && (
            <>
              <span aria-hidden="true">/</span>
              <Link
                to={`/shop?category=${product.category.slug}`}
                className="hover:text-wine hover:underline"
              >
                {product.category.name}
              </Link>
            </>
          )}
          <span aria-hidden="true">/</span>
          <span className="text-ink font-medium truncate max-w-[26ch]">{product.title}</span>
        </nav>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 lg:gap-14 items-start">
        {/* Image Gallery */}
        <div className="space-y-2 md:space-y-3 min-w-0">
          <div className="product-media rounded-sm relative">
            <img
              src={currentImg.url}
              alt={buildProductAlt(product, currentImg.caption || '')}
            />
            {product.isSample && (
              <span className="absolute top-3 left-3 rounded-full bg-cream/95 px-3 py-1 text-xs font-medium text-wine shadow">
                Sample Product
              </span>
            )}
          </div>
          {currentImg.caption && (
            <p className="text-xs text-muted italic">{currentImg.caption}</p>
          )}

          {images.length > 1 && (
            <div className="no-scrollbar flex w-full max-w-full min-w-0 snap-x gap-3 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  aria-label={`View photo ${idx + 1}`}
                  className={`size-20 shrink-0 snap-start overflow-hidden rounded-sm border-2 transition-colors ${
                    idx === activeImageIdx ? 'border-wine' : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img.url}
                    alt={buildProductAlt(product, `View ${idx + 1}`)}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details & Stitching Add-on */}
        <div className="space-y-3.5 md:space-y-6 min-w-0">
          <div className="space-y-1.5 md:space-y-2">
            <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 min-w-0 overflow-x-auto md:flex-wrap md:gap-2">
              {product.category?.name && (
                <span className="tag inline-flex shrink-0 max-w-[44%] truncate items-center !py-0.5 !px-2.5 !text-[11px] md:!py-1 md:!px-3 md:!text-sm">
                  {product.category.name}
                </span>
              )}
              <span className="inline-flex shrink-0 items-center rounded-full border border-gold/30 bg-white px-2 py-0.5 md:px-2.5 font-mono text-[11px] md:text-xs font-medium text-muted">
                <span className="hidden md:inline">Code:&nbsp;</span>
                {product.productCode}
              </span>
              <span
                className={`inline-flex shrink-0 whitespace-nowrap items-center text-[11px] md:text-xs font-semibold px-2 py-0.5 md:px-2.5 rounded-full ${
                  isOutOfStock ? 'bg-ink text-cream' : 'bg-white border border-gold/40 text-wine'
                }`}
              >
                {stockLabel}
              </span>
            </div>

            <h1 className="!text-2xl md:!text-5xl leading-snug line-clamp-3 md:line-clamp-none break-words">
              {product.title}
            </h1>

            <div className="flex flex-wrap items-baseline gap-2.5 pt-0.5">
              <span className="font-body text-2xl sm:text-3xl font-semibold text-wine lining-nums tabular-nums">
                {formatINR(product.price)}
              </span>
              {(() => {
                const discount = getDiscountInfo(product.price, product.originalPrice);
                return discount.hasDiscount ? (
                  <>
                    <span className="font-body text-base sm:text-lg text-muted line-through lining-nums tabular-nums">
                      {formatINR(discount.originalPrice)}
                    </span>
                    <span className="rounded-full bg-whatsapp/12 px-2.5 py-0.5 font-body text-xs font-semibold text-whatsapp lining-nums tabular-nums">
                      {discount.percent > 0 ? `${discount.percent}% OFF` : `Save ${formatINR(discount.savings)}`}
                    </span>
                  </>
                ) : null;
              })()}
              {stitchFee > 0 && (
                <span className="font-body text-xs sm:text-sm text-gold-ink font-medium lining-nums tabular-nums">
                  + {formatINR(stitchFee)} stitching = {formatINR(unitTotal)} each
                </span>
              )}
            </div>
          </div>

          {product.fabricDetails && (
            <p className="text-xs sm:text-sm font-medium text-ink bg-white px-3.5 py-2 rounded border border-gold/30">
              {product.fabricDetails}
            </p>
          )}

          {product.description && <p className="text-sm md:text-base text-muted">{product.description}</p>}

          {/* Sizes */}
          {product.sizes?.length > 0 && (
            <div className="space-y-1.5 md:space-y-2">
              <span className="text-sm font-medium block">Select Size</span>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    aria-pressed={selectedSize === sz}
                    onClick={() => {
                      setSelectedSize(sz);
                      setAddedFeedback(false);
                    }}
                    className="chip text-sm font-medium !min-h-9 md:!min-h-10 !px-3.5 md:!px-4"
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Colours */}
          {product.colours?.length > 0 && (
            <div className="space-y-1.5 md:space-y-2">
              <span className="text-sm font-medium block">Colour</span>
              <div className="flex flex-wrap gap-2">
                {product.colours.map((col) => (
                  <button
                    key={col}
                    type="button"
                    aria-pressed={selectedColour === col}
                    onClick={() => {
                      setSelectedColour(col);
                      setAddedFeedback(false);
                    }}
                    className="chip text-sm font-medium !min-h-9 md:!min-h-10 !px-3.5 md:!px-4"
                  >
                    {col}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity */}
          <div className="space-y-1.5">
            {isOutOfStock ? (
              <p className="text-sm font-semibold text-wine-dark">Currently out of stock</p>
            ) : maxStock === 1 ? (
              <p className="text-sm font-medium text-wine">
                {remainingAvailable === 0 ? 'Only 1 left · already in your cart' : 'Only 1 left'}
              </p>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium">Quantity</span>
                  {product.stockQty > 0 && product.stockQty <= 5 && (
                    <span className="text-xs text-muted">
                      (Max {product.stockQty} available
                      {inCartQty > 0 ? ` · ${inCartQty} already in cart` : ''})
                    </span>
                  )}
                </div>
                <div className="inline-flex items-center rounded-full border border-wine/30 bg-white">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={effectiveQty <= 1 || remainingAvailable === 0}
                    onClick={() => {
                      setQuantity((q) => Math.max(1, Math.min(q, remainingAvailable) - 1));
                      setAddedFeedback(false);
                    }}
                    className="size-10 md:size-11 grid place-items-center text-wine disabled:opacity-35 disabled:cursor-not-allowed"
                  >
                    <Minus size={16} />
                  </button>
                  <span className="w-10 text-center font-body font-semibold lining-nums tabular-nums">
                    {effectiveQty}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={effectiveQty >= remainingAvailable || remainingAvailable === 0}
                    onClick={() => {
                      setQuantity((q) => Math.min(remainingAvailable, Math.max(1, q) + 1));
                      setAddedFeedback(false);
                    }}
                    className="size-10 md:size-11 grid place-items-center text-wine disabled:opacity-35 disabled:cursor-not-allowed"
                  >
                    <Plus size={16} />
                  </button>
                </div>
                {remainingAvailable === 0 && (
                  <p className="text-xs font-medium text-wine">
                    You already have the maximum available quantity ({maxStock}) in your cart.
                  </p>
                )}
              </>
            )}
          </div>

          {/* Stitching Add-on for Chudithar, Sarees (blouse stitching), Designer Blouse Material */}
          {product.stitchingAvailable && (
            <div className="stitch-frame rounded-md bg-white p-5 space-y-4">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={stitchingAdded}
                  onChange={(e) => setStitchingAdded(e.target.checked)}
                  className="mt-1 size-5 accent-wine"
                />
                <div className="flex-1">
                  <span className="flex items-center gap-2 font-semibold text-wine">
                    <Scissors size={18} />
                    Add custom stitching (+{formatINR(product.stitchingCharge)})
                  </span>
                  <span className="text-xs text-muted block mt-0.5">
                    Tailored at our Coimbatore workshop — enter measurements or drop off a sample garment.
                  </span>
                </div>
              </label>

              {stitchingAdded && (
                <div className="space-y-4 pt-2 border-t border-gold/25">
                  {product.stitchingStyles?.length > 0 && (
                    <label className="field">
                      <span>Stitching Style</span>
                      <select
                        className="input"
                        value={stitchingStyle}
                        onChange={(e) => setStitchingStyle(e.target.value)}
                      >
                        {product.stitchingStyles.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  <div className="space-y-2">
                    <span className="text-sm font-medium block">How would you like to share sizing?</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        aria-pressed={measurementMode === 'measurements'}
                        onClick={() => setMeasurementMode('measurements')}
                        className="chip text-sm font-medium"
                      >
                        Enter measurements
                      </button>
                      <button
                        type="button"
                        aria-pressed={measurementMode === 'sample'}
                        onClick={() => setMeasurementMode('sample')}
                        className="chip text-sm font-medium"
                      >
                        I will give a sample
                      </button>
                    </div>
                  </div>

                  {measurementMode === 'measurements' ? (
                    <label className="field">
                      <span>Measurements (Bust, Waist, Hip, Length, Sleeve)</span>
                      <textarea
                        rows={2}
                        className="input"
                        value={measurements}
                        onChange={(e) => setMeasurements(e.target.value)}
                        placeholder="e.g. Chest 36, Waist 30, Top length 41, Sleeve 10"
                      />
                    </label>
                  ) : (
                    <p className="text-xs text-wine bg-blush/50 rounded p-3">
                      You can hand over a well-fitting sample garment at our Coimbatore shop or coordinate pickup on WhatsApp.
                    </p>
                  )}

                  <label className="field">
                    <span>Neck / Sleeve / Lining Notes (optional)</span>
                    <textarea
                      rows={2}
                      className="input"
                      value={stitchingNotes}
                      onChange={(e) => setStitchingNotes(e.target.value)}
                      placeholder="e.g. Boat neck front, back tie with tassels, cotton lining"
                    />
                  </label>
                </div>
              )}
            </div>
          )}

          {/* Desktop Action Buttons (on mobile replaced by sticky bar below) */}
          <div className="space-y-3 pt-1 md:pt-2">
            <div className="hidden md:flex cta-row">
              <button
                type="button"
                disabled={isOutOfStock || remainingAvailable === 0}
                onClick={handleAddToCart}
                className="btn btn-primary flex-1 font-body lining-nums tabular-nums"
              >
                <ShoppingBag size={20} />
                <span>
                  {isOutOfStock
                    ? 'Currently Out of Stock'
                    : remainingAvailable === 0
                    ? `Max ${maxStock} Already in Cart`
                    : `Add to Cart · ${formatINR(totalEstimate)}`}
                </span>
              </button>

              <a
                href={buildProductWhatsAppUrl()}
                target="_blank"
                rel="noreferrer"
                className="btn btn-whatsapp flex-1"
              >
                <WhatsappLogo size={20} weight="fill" />
                <span>Enquire on WhatsApp</span>
              </a>
            </div>

            {addedFeedback && (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-white border border-gold/40 px-4 py-3 text-sm text-wine"
              >
                <span className="inline-flex items-center gap-2 font-medium">
                  <CheckCircle size={18} weight="fill" />
                  Added to your cart!
                </span>
                <Link to="/cart" className="font-semibold underline underline-offset-4">
                  View Cart &amp; Order on WhatsApp →
                </Link>
              </div>
            )}

            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-md border border-gold/25 bg-white/80 p-3.5 text-xs">
              {product.category?.name && (
                <div>
                  <dt className="text-muted">Category</dt>
                  <dd className="font-medium text-ink">
                    {product.category?.slug ? (
                      <Link
                        to={`/shop?category=${product.category.slug}`}
                        className="text-wine hover:underline"
                      >
                        {product.category.name}
                      </Link>
                    ) : (
                      product.category.name
                    )}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-muted">Product Code</dt>
                <dd className="font-mono font-medium text-ink">{product.productCode}</dd>
              </div>
              {product.fabricDetails && (
                <div className="col-span-2">
                  <dt className="text-muted">Fabric Details</dt>
                  <dd className="font-medium text-ink">{product.fabricDetails}</dd>
                </div>
              )}
              {product.sizes?.length > 0 && (
                <div>
                  <dt className="text-muted">Sizes Listed</dt>
                  <dd className="font-medium text-ink">{product.sizes.join(', ')}</dd>
                </div>
              )}
              {product.colours?.length > 0 && (
                <div>
                  <dt className="text-muted">Colours Listed</dt>
                  <dd className="font-medium text-ink">{product.colours.join(', ')}</dd>
                </div>
              )}
              <div className="col-span-2 pt-1 border-t border-gold/20">
                <dt className="text-muted">Store &amp; Enquiries</dt>
                <dd className="font-medium text-ink">
                  SR Stitch Works, Coimbatore · Enquire on WhatsApp (Coimbatore, Salem, Tiruppur &amp; Sathyamangalam)
                </dd>
              </div>
            </dl>

            <p className="text-xs text-muted">
              No online payment required. {BUSINESS_CONFIG.referenceImageNote}
            </p>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {(relatedLoading || relatedProducts.length > 0) && (
        <section aria-labelledby="related-heading" className="pt-6 space-y-6">
          <div className="stitch opacity-40" />
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="related-heading" className="font-display text-3xl text-wine">
                Related Products
              </h2>
              <p className="text-sm text-muted mt-1">
                {product.category?.name
                  ? `More from ${product.category.name} and our boutique collection.`
                  : 'More handpicked pieces from SR Stitch Works.'}
              </p>
            </div>
            <Link
              to={product.category?.slug ? `/shop?category=${product.category.slug}` : '/shop'}
              className="text-sm font-semibold text-wine hover:underline"
            >
              View all →
            </Link>
          </div>

          {relatedLoading ? (
            <ProductGridSkeleton count={4} />
          ) : (
            <div className="product-grid">
              {relatedProducts.map((item) => (
                <ProductCard key={item._id} product={item} />
              ))}
            </div>
          )}
        </section>
      )}
      {/* Mobile Sticky Bottom Bar (< md): WhatsApp icon button + wide Add to Cart / View cart */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-2.5 border-t border-gold/40 bg-cream px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
            role="region"
            aria-label="Product actions"
          >
            <a
              href={buildProductWhatsAppUrl()}
              target="_blank"
              rel="noreferrer"
              aria-label="Enquire on WhatsApp"
              title="Enquire on WhatsApp"
              className="grid size-12 shrink-0 place-items-center rounded-full bg-whatsapp text-white shadow-sm hover:brightness-90"
            >
              <WhatsappLogo size={22} weight="fill" />
            </a>

            {addedFeedback ? (
              <Link
                to="/cart"
                className="btn btn-primary flex-1 !min-h-12 !px-5 text-sm font-semibold"
              >
                <ShoppingBag size={18} />
                <span>View cart</span>
              </Link>
            ) : (
              <button
                type="button"
                disabled={isOutOfStock || remainingAvailable === 0}
                onClick={handleAddToCart}
                className="btn btn-primary flex-1 !min-h-12 !px-5 font-body text-sm font-semibold lining-nums tabular-nums"
              >
                <ShoppingBag size={18} />
                <span>
                  {isOutOfStock
                    ? 'Out of Stock'
                    : remainingAvailable === 0
                    ? 'View cart limit reached'
                    : `Add to Cart · ${formatINR(totalEstimate)}`}
                </span>
              </button>
            )}
          </div>,
          document.body
        )}
    </div>
  );
}
