import { useEffect, useState } from 'react';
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
import { ProductDetailSkeleton } from '../components/Skeletons.jsx';
import { SEO } from '../components/SEO.jsx';
import { buildProductJsonLd } from '../config/seoSchemas.js';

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

  useEffect(() => {
    setLoading(true);
    setError('');
    setActiveImageIdx(0);
    setAddedFeedback(false);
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
    const lines = [
      `Vanakkam ${BUSINESS_CONFIG.shopName}!`,
      `I am interested in: ${product.title} (${product.productCode})`,
      `Price: ${formatINR(product.price)}`,
      selectedSize ? `Size: ${selectedSize}` : '',
      selectedColour ? `Colour: ${selectedColour}` : '',
      `Quantity: ${effectiveQty}`,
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

  return (
    <div className="container-x py-8 md:py-12 space-y-8">
      <SEO
        title={`${product.title} | SR Stitch`}
        description={product.description || product.fabricDetails}
        canonicalPath={`/product/${product.slug}`}
        jsonLd={buildProductJsonLd(product)}
      />

      <Link
        to="/shop"
        className="inline-flex items-center gap-2 text-sm font-medium text-wine hover:underline"
      >
        <ArrowLeft size={16} />
        <span>Back to Shop</span>
      </Link>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-14 items-start">
        {/* Image Gallery */}
        <div className="space-y-3 min-w-0">
          <div className="product-media rounded-sm relative">
            <img
              src={currentImg.url}
              alt={`${currentImg.caption || product.title} — ${product.productCode}`}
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
                    alt={`${product.title} view ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details & Stitching Add-on */}
        <div className="space-y-6 min-w-0">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {product.category?.name && (
                <span className="tag inline-flex items-center">{product.category.name}</span>
              )}
              <span className="inline-flex items-center rounded-full border border-gold/30 bg-white px-2.5 py-0.5 font-mono text-xs font-medium text-muted">
                Code: {product.productCode}
              </span>
              <span
                className={`inline-flex items-center text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                  isOutOfStock ? 'bg-ink text-cream' : 'bg-white border border-gold/40 text-wine'
                }`}
              >
                {stockLabel}
              </span>
            </div>

            <h1 className="!text-3xl md:!text-5xl break-words">{product.title}</h1>

            <div className="flex flex-wrap items-baseline gap-3 pt-1">
              <span className="font-display text-3xl font-semibold text-wine tabular-nums">
                {formatINR(product.price)}
              </span>
              {(() => {
                const discount = getDiscountInfo(product.price, product.originalPrice);
                return discount.hasDiscount ? (
                  <>
                    <span className="text-lg text-muted line-through tabular-nums">
                      {formatINR(discount.originalPrice)}
                    </span>
                    <span className="rounded-full bg-blush px-3 py-0.5 text-xs font-semibold text-wine">
                      Save {formatINR(discount.savings)}
                      {discount.percent > 0 ? ` (${discount.percent}% OFF)` : ''}
                    </span>
                  </>
                ) : null;
              })()}
              {stitchFee > 0 && (
                <span className="text-sm text-gold-ink font-medium">
                  + {formatINR(stitchFee)} stitching = {formatINR(unitTotal)} each
                </span>
              )}
            </div>
          </div>

          {product.fabricDetails && (
            <p className="text-sm font-medium text-ink bg-white px-4 py-2.5 rounded border border-gold/30">
              {product.fabricDetails}
            </p>
          )}

          {product.description && <p className="text-muted">{product.description}</p>}

          {/* Sizes */}
          {product.sizes?.length > 0 && (
            <div className="space-y-2">
              <span className="text-sm font-medium block">Select Size</span>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    aria-pressed={selectedSize === sz}
                    onClick={() => setSelectedSize(sz)}
                    className="chip text-sm font-medium !min-h-10 !px-4"
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Colours */}
          {product.colours?.length > 0 && (
            <div className="space-y-2">
              <span className="text-sm font-medium block">Colour</span>
              <div className="flex flex-wrap gap-2">
                {product.colours.map((col) => (
                  <button
                    key={col}
                    type="button"
                    aria-pressed={selectedColour === col}
                    onClick={() => setSelectedColour(col)}
                    className="chip text-sm font-medium !min-h-10 !px-4"
                  >
                    {col}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium">Quantity</span>
              {!isOutOfStock && product.stockQty > 0 && product.stockQty <= 5 && (
                <span className="text-xs text-muted">
                  ({product.stockQty === 1 ? 'Only 1 available' : `Max ${product.stockQty} available`}
                  {inCartQty > 0 ? ` · ${inCartQty} already in cart` : ''})
                </span>
              )}
            </div>
            <div className="inline-flex items-center rounded-full border border-wine/30 bg-white">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={effectiveQty <= 1 || remainingAvailable === 0}
                onClick={() => setQuantity((q) => Math.max(1, Math.min(q, remainingAvailable) - 1))}
                className="size-11 grid place-items-center text-wine disabled:opacity-35 disabled:cursor-not-allowed"
              >
                <Minus size={16} />
              </button>
              <span className="w-10 text-center font-semibold">{effectiveQty}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={effectiveQty >= remainingAvailable || remainingAvailable === 0}
                onClick={() =>
                  setQuantity((q) => Math.min(remainingAvailable, Math.max(1, q) + 1))
                }
                className="size-11 grid place-items-center text-wine disabled:opacity-35 disabled:cursor-not-allowed"
              >
                <Plus size={16} />
              </button>
            </div>
            {!isOutOfStock && remainingAvailable === 0 && (
              <p className="text-xs font-medium text-wine">
                You already have the maximum available quantity ({maxStock}) in your cart.
              </p>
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

          {/* Action Buttons */}
          <div className="space-y-3 pt-2">
            <div className="cta-row">
              <button
                type="button"
                disabled={isOutOfStock || remainingAvailable === 0}
                onClick={handleAddToCart}
                className="btn btn-primary flex-1"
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

            <p className="text-xs text-muted">
              No online payment required. {BUSINESS_CONFIG.referenceImageNote}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
