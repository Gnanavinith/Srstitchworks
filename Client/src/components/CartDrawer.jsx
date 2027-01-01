import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Minus, Plus, ShoppingBag, Trash, WhatsappLogo, X } from '@phosphor-icons/react';
import { useCart } from '../context/CartContext.jsx';
import { buildWhatsAppUrl, formatINR } from '../config/business.js';

export default function CartDrawer() {
  const {
    items,
    itemCount,
    estimatedTotal,
    drawerOpen,
    setDrawerOpen,
    updateQuantity,
    getLineMaxQuantity,
    removeItem,
    buildCartWhatsAppMessage,
  } = useCart();
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, setDrawerOpen]);

  const whatsAppUrl = buildWhatsAppUrl(buildCartWhatsAppMessage());

  return (
    <AnimatePresence>
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping bag">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-ink/45 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
          />

          <motion.aside
            initial={reduceMotion ? false : { x: '100%' }}
            animate={{ x: 0 }}
            exit={reduceMotion ? undefined : { x: '100%' }}
            transition={{ type: 'spring', stiffness: 340, damping: 34 }}
            className="relative z-10 flex h-full w-full max-w-md flex-col bg-cream shadow-2xl border-l border-gold/40"
          >
            <div className="flex items-center justify-between border-b border-gold/30 bg-white px-5 py-4">
              <div className="flex items-center gap-2">
                <ShoppingBag size={20} className="text-wine" />
                <h2 className="font-display text-2xl text-wine">Your Bag ({itemCount})</h2>
              </div>
              <button
                type="button"
                aria-label="Close bag"
                onClick={() => setDrawerOpen(false)}
                className="size-10 grid place-items-center rounded-full text-wine hover:bg-blush/60"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {items.length === 0 ? (
                <div className="py-12 text-center space-y-3">
                  <p className="text-muted">Your bag is empty.</p>
                  <Link
                    to="/shop"
                    onClick={() => setDrawerOpen(false)}
                    className="btn btn-primary !min-h-10 !px-5 text-sm"
                  >
                    Browse Shop
                  </Link>
                </div>
              ) : (
                items.map((item) => {
                  const stitch = item.stitchingAdded ? Number(item.stitchingCharge || 0) : 0;
                  const lineTotal = (Number(item.price || 0) + stitch) * item.quantity;

                  return (
                    <div
                      key={item.key}
                      className="flex gap-3 rounded-md bg-white p-3.5 border border-gold/25"
                    >
                      <img
                        src={item.image || '/images/prod-saree-maroon.jpg'}
                        alt={item.title}
                        className="h-24 w-18 shrink-0 rounded-sm object-cover bg-blush"
                      />
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={`/product/${item.slug || item.productId}`}
                            onClick={() => setDrawerOpen(false)}
                            className="font-display text-lg text-ink hover:text-wine leading-tight line-clamp-2"
                          >
                            {item.title}
                          </Link>
                          <button
                            type="button"
                            aria-label={`Remove ${item.title}`}
                            onClick={() => removeItem(item.key)}
                            className="text-muted hover:text-wine shrink-0 p-1"
                          >
                            <Trash size={15} />
                          </button>
                        </div>

                        <p className="text-xs text-muted">
                          {item.size ? `Size: ${item.size}` : ''}
                          {item.size && item.colour ? ' · ' : ''}
                          {item.colour ? item.colour : ''}
                        </p>

                        {item.stitchingAdded && (
                          <p className="text-xs font-medium text-wine">
                            + Stitching ({item.stitchingStyle || 'Custom'})
                          </p>
                        )}

                        <div className="flex items-center justify-between pt-1.5">
                          {(() => {
                            const maxQty = getLineMaxQuantity(item);
                            return (
                              <div className="inline-flex items-center rounded-full border border-wine/30">
                                <button
                                  type="button"
                                  aria-label="Decrease quantity"
                                  disabled={item.quantity <= 1}
                                  onClick={() => updateQuantity(item.key, item.quantity - 1)}
                                  className="size-7 grid place-items-center text-wine disabled:opacity-35 disabled:cursor-not-allowed"
                                >
                                  <Minus size={12} />
                                </button>
                                <span className="w-6 text-center text-xs font-semibold">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  aria-label="Increase quantity"
                                  disabled={item.quantity >= maxQty}
                                  onClick={() => updateQuantity(item.key, item.quantity + 1)}
                                  className="size-7 grid place-items-center text-wine disabled:opacity-35 disabled:cursor-not-allowed"
                                >
                                  <Plus size={12} />
                                </button>
                              </div>
                            );
                          })()}
                          <span className="font-body font-semibold text-wine text-sm lining-nums tabular-nums">
                            {formatINR(lineTotal)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {items.length > 0 && (
              <div className="border-t border-gold/30 bg-white p-5 space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-muted">Estimated Total</span>
                  <span className="font-body text-2xl font-semibold text-wine lining-nums tabular-nums">
                    {formatINR(estimatedTotal)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    to="/cart"
                    onClick={() => setDrawerOpen(false)}
                    className="btn btn-outline !min-h-11 !px-3 text-sm"
                  >
                    Full Cart
                  </Link>
                  <a
                    href={whatsAppUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-whatsapp !min-h-11 !px-3 text-sm"
                  >
                    <WhatsappLogo size={18} weight="fill" />
                    <span>Order</span>
                  </a>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
