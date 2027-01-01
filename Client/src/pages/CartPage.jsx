import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Minus,
  Plus,
  Trash,
  WhatsappLogo,
  ShoppingBag,
  Scissors,
  CheckCircle,
  FloppyDisk,
} from '@phosphor-icons/react';
import { useCart } from '../context/CartContext.jsx';
import { useCustomerAuth } from '../context/CustomerAuthContext.jsx';
import { apiRequest } from '../lib/api.js';
import { BUSINESS_CONFIG, buildWhatsAppUrl, formatINR } from '../config/business.js';
import { SEO } from '../components/SEO.jsx';

export function CartPage() {
  const {
    items,
    itemCount,
    estimatedTotal,
    updateQuantity,
    getLineMaxQuantity,
    removeItem,
    clearCart,
    buildCartWhatsAppMessage,
  } = useCart();
  const { customer } = useCustomerAuth();

  const [customerName, setCustomerName] = useState(customer?.name || '');
  const [phone, setPhone] = useState(customer?.phone || '');
  const [notes, setNotes] = useState('');
  const [savingEnquiry, setSavingEnquiry] = useState(false);
  const [savedEnquiry, setSavedEnquiry] = useState(null);
  const [saveError, setSaveError] = useState('');

  const whatsAppOrderUrl = buildWhatsAppUrl(buildCartWhatsAppMessage());

  async function handleSaveCartEnquiry(e) {
    e.preventDefault();
    setSaveError('');
    setSavingEnquiry(true);
    try {
      const res = await apiRequest('/enquiries', {
        method: 'POST',
        auth: 'optional-customer',
        body: {
          type: 'cart',
          customerName: (customerName || customer?.name || '').trim(),
          phone: (phone || customer?.phone || '').trim(),
          notes: notes.trim(),
          items: items.map((item) => ({
            productId: item.productId,
            size: item.size || '',
            colour: item.colour || '',
            quantity: item.quantity,
            stitchingAdded: Boolean(item.stitchingAdded),
            stitchingStyle: item.stitchingStyle || '',
            measurementMode: item.measurementMode || 'none',
            measurements: item.measurements || '',
            stitchingNotes: item.stitchingNotes || '',
          })),
        },
      });
      setSavedEnquiry(res.enquiry);
    } catch (err) {
      setSaveError(err.message || 'Could not save cart enquiry');
    } finally {
      setSavingEnquiry(false);
    }
  }

  return (
    <div className="container-x section space-y-8">
      <SEO
        title="Your Cart | SR Stitch Works"
        description="Review your selected sarees, chudithar materials, nighties, and stitching details, then order directly via WhatsApp."
        noIndex
      />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1>Your Cart</h1>
          <p className="text-muted mt-1">
            {itemCount > 0
              ? `${itemCount} item(s) saved locally. Confirm availability and order on WhatsApp.`
              : 'Your cart is currently empty.'}
          </p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="text-sm font-medium text-muted hover:text-wine underline underline-offset-4"
          >
            Clear cart
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="stitch-frame rounded-md bg-white p-10 text-center space-y-4">
          <ShoppingBag size={40} className="mx-auto text-wine/70" />
          <h2 className="font-display text-3xl text-wine">Nothing in your bag yet</h2>
          <p className="text-muted mx-auto">
            Browse our sarees, chudithar materials, designer blouse fabrics, and comfortable cotton
            nighties, or submit a custom tailoring enquiry.
          </p>
          <div className="cta-row justify-center pt-2">
            <Link to="/shop" className="btn btn-primary">
              Browse Shop
            </Link>
            <Link to="/tailoring" className="btn btn-outline">
              Tailoring Enquiry
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[7fr_5fr] items-start">
          {/* Cart Items */}
          <div className="space-y-4">
            {items.map((item) => {
              const stitch = item.stitchingAdded ? Number(item.stitchingCharge || 0) : 0;
              const lineTotal = (Number(item.price || 0) + stitch) * item.quantity;

              return (
                <article
                  key={item.key}
                  className="rounded-md bg-white p-4 sm:p-5 border border-gold/30 flex gap-4"
                >
                  <Link to={`/product/${item.slug || item.productId}`} className="shrink-0">
                    <img
                      src={item.image || '/images/prod-saree-maroon.jpg'}
                      alt={item.title}
                      className="w-24 h-32 rounded-sm object-cover bg-blush"
                    />
                  </Link>

                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          to={`/product/${item.slug || item.productId}`}
                          className="font-display text-xl text-ink hover:text-wine leading-tight block"
                        >
                          {item.title}
                        </Link>
                        <span className="text-xs text-muted">Code: {item.productCode}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.key)}
                        aria-label={`Remove ${item.title}`}
                        className="size-9 grid place-items-center rounded-full text-muted hover:text-wine hover:bg-blush/50 shrink-0"
                      >
                        <Trash size={17} />
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                      {item.size && <span>Size: <strong className="text-ink">{item.size}</strong></span>}
                      {item.colour && <span>Colour: <strong className="text-ink">{item.colour}</strong></span>}
                      <span>Unit: <strong className="font-body text-ink lining-nums tabular-nums">{formatINR(item.price)}</strong></span>
                    </div>

                    {item.stitchingAdded && (
                      <div className="rounded bg-cream p-3 text-xs space-y-1 border border-gold/25">
                        <p className="font-semibold text-wine flex items-center gap-1.5">
                          <Scissors size={14} />
                          Stitching Added (+{formatINR(stitch)} / piece)
                        </p>
                        {item.stitchingStyle && <p>Style: {item.stitchingStyle}</p>}
                        <p>
                          Sizing:{' '}
                          {item.measurementMode === 'sample'
                            ? 'I will give a sample garment'
                            : item.measurements || 'Measurements to be shared'}
                        </p>
                        {item.stitchingNotes && <p>Notes: {item.stitchingNotes}</p>}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      {(() => {
                        const maxQty = getLineMaxQuantity(item);
                        return (
                          <div className="flex items-center gap-2">
                            <div className="inline-flex items-center rounded-full border border-wine/30">
                              <button
                                type="button"
                                aria-label="Decrease quantity"
                                disabled={item.quantity <= 1}
                                onClick={() => updateQuantity(item.key, item.quantity - 1)}
                                className="size-9 grid place-items-center text-wine disabled:opacity-35 disabled:cursor-not-allowed"
                              >
                                <Minus size={14} />
                              </button>
                              <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                              <button
                                type="button"
                                aria-label="Increase quantity"
                                disabled={item.quantity >= maxQty}
                                onClick={() => updateQuantity(item.key, item.quantity + 1)}
                                className="size-9 grid place-items-center text-wine disabled:opacity-35 disabled:cursor-not-allowed"
                              >
                                <Plus size={14} />
                              </button>
                            </div>
                            {item.stockQty > 0 && item.quantity >= maxQty && (
                              <span className="text-[11px] text-muted">
                                Max {item.stockQty} in stock
                              </span>
                            )}
                          </div>
                        );
                      })()}

                      <span className="font-body font-semibold text-wine text-lg lining-nums tabular-nums">
                        {formatINR(lineTotal)}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Summary */}
          <aside className="stitch-frame rounded-md bg-white p-6 space-y-5 lg:sticky lg:top-24">
            <h2 className="font-display text-3xl text-wine">Order Summary</h2>

            <div className="space-y-2 text-sm border-b border-gold/25 pb-4">
              <div className="flex justify-between">
                <span className="text-muted">Items ({itemCount})</span>
                <span className="font-body font-medium lining-nums tabular-nums">{formatINR(estimatedTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Online Payment</span>
                <span className="font-medium text-wine">Not required</span>
              </div>
            </div>

            <div className="flex items-baseline justify-between">
              <span className="font-medium text-ink">Estimated Total</span>
              <span className="font-body text-2xl sm:text-3xl font-semibold text-wine lining-nums tabular-nums">
                {formatINR(estimatedTotal)}
              </span>
            </div>

            <a
              href={whatsAppOrderUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-whatsapp w-full"
            >
              <WhatsappLogo size={20} weight="fill" />
              <span>Order on WhatsApp</span>
            </a>

            <div className="border-t border-gold/25 pt-4 space-y-3">
              <p className="text-sm font-semibold text-wine">
                Save Enquiry to Store {customer ? '(Linked to your account)' : ''}
              </p>

              {saveError && (
                <p role="alert" className="text-xs text-wine-dark bg-blush/80 p-2.5 rounded">
                  {saveError}
                </p>
              )}

              {savedEnquiry ? (
                <div role="status" className="rounded bg-cream border border-gold/40 p-3.5 text-xs space-y-2">
                  <p className="font-semibold text-wine flex items-center gap-1.5">
                    <CheckCircle size={16} weight="fill" />
                    Order enquiry saved (Est. {formatINR(savedEnquiry.estimatedTotal)})
                  </p>
                  {customer ? (
                    <Link to="/account" className="font-semibold text-wine underline block">
                      View &amp; message store in My Account →
                    </Link>
                  ) : (
                    <Link to="/login" className="font-semibold text-wine underline block">
                      Sign in next time to track enquiry messages →
                    </Link>
                  )}
                </div>
              ) : (
                <form onSubmit={handleSaveCartEnquiry} className="space-y-2.5">
                  <input
                    type="text"
                    required
                    minLength={2}
                    className="input !min-h-10 text-sm"
                    value={customerName || customer?.name || ''}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your Name *"
                  />
                  <input
                    type="tel"
                    required
                    className="input !min-h-10 text-sm"
                    value={phone || customer?.phone || ''}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Phone / WhatsApp *"
                  />
                  <textarea
                    rows={2}
                    className="input text-sm"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Message or stitching note for the store (optional)"
                  />
                  <button
                    type="submit"
                    disabled={savingEnquiry}
                    className="btn btn-outline !min-h-10 w-full text-sm"
                  >
                    <FloppyDisk size={17} />
                    <span>{savingEnquiry ? 'Saving...' : 'Save Order Enquiry'}</span>
                  </button>
                </form>
              )}
            </div>

            <div className="rounded bg-cream p-3.5 text-xs text-muted space-y-1.5 border border-gold/25">
              <p className="font-medium text-ink">How confirmation works</p>
              <p>
                Clicking &ldquo;Order on WhatsApp&rdquo; opens a prefilled chat with{' '}
                {BUSINESS_CONFIG.whatsappDisplay} listing every item, product code, size, colour,
                stitching preference, and total.
              </p>
              <p>{BUSINESS_CONFIG.referenceImageNote}</p>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
