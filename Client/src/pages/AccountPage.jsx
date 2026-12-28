import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  SignOut,
  Sparkle,
  ChatCircleText,
  PaperPlaneTilt,
  WhatsappLogo,
  Check,
} from '@phosphor-icons/react';
import { apiRequest } from '../lib/api.js';
import { useCustomerAuth } from '../context/CustomerAuthContext.jsx';
import { BUSINESS_CONFIG, buildWhatsAppUrl, formatINR } from '../config/business.js';
import { ProductCard } from '../components/ProductCard.jsx';
import { ProductGridSkeleton } from '../components/Skeletons.jsx';
import { SEO } from '../components/SEO.jsx';

export function AccountPage() {
  const { customer, loading: authLoading, unseenCount, logout, markRecentProductsSeen } =
    useCustomerAuth();

  const [recentProducts, setRecentProducts] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [error, setError] = useState('');
  const [replyTexts, setReplyTexts] = useState({});
  const [sendingId, setSendingId] = useState('');

  useEffect(() => {
    if (!customer) return;
    let active = true;
    Promise.all([
      apiRequest('/customer/recent-products', { auth: 'customer' }),
      apiRequest('/customer/enquiries', { auth: 'customer' }),
    ])
      .then(([prodRes, enqRes]) => {
        if (!active) return;
        setRecentProducts(prodRes.products || []);
        setEnquiries(enqRes.enquiries || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoadingData(false);
      });

    return () => {
      active = false;
    };
  }, [customer]);

  if (!authLoading && !customer) {
    return <Navigate to="/login" state={{ from: '/account' }} replace />;
  }

  async function handleSendMessage(e, enquiryId) {
    e.preventDefault();
    const text = (replyTexts[enquiryId] || '').trim();
    if (!text) return;

    setSendingId(enquiryId);
    setError('');
    try {
      const res = await apiRequest(`/customer/enquiries/${enquiryId}/messages`, {
        method: 'POST',
        body: { text },
        auth: 'customer',
      });
      setEnquiries((prev) => prev.map((item) => (item._id === enquiryId ? res.enquiry : item)));
      setReplyTexts((prev) => ({ ...prev, [enquiryId]: '' }));
    } catch (err) {
      setError(err.message);
    } finally {
      setSendingId('');
    }
  }

  async function handleMarkSeen() {
    try {
      await markRecentProductsSeen();
      setRecentProducts((prev) => prev.map((p) => ({ ...p, isNewForCustomer: false })));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="container-x section space-y-12">
      <SEO
        title="My Account | SR Stitch Works"
        description="View recently added SR Stitch Works products, stored tailoring and cart enquiries, and messages with our studio."
        noIndex
      />

      {/* Profile Header */}
      <div className="stitch-frame rounded-md bg-white p-6 md:p-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-gold-ink">
            Signed In Customer
          </span>
          <h1 className="!text-3xl md:!text-4xl mt-1">{customer?.name || 'My Account'}</h1>
          <p className="text-sm text-muted mt-1">
            {customer?.email} · {customer?.phone}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link to="/tailoring" className="btn btn-outline !min-h-10 !px-5 text-sm">
            New Tailoring Enquiry
          </Link>
          <button
            type="button"
            onClick={logout}
            className="btn btn-primary !min-h-10 !px-5 text-sm"
          >
            <SignOut size={16} />
            <span>Sign out</span>
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-md bg-blush p-4 text-sm text-wine-dark">
          {error}
        </div>
      )}

      {/* Recently Added Products */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2">
              <Sparkle size={26} className="text-gold-ink" />
              <span>Recently Added Products</span>
            </h2>
            <p className="text-muted mt-1 text-sm">
              Latest sarees, chudithar sets, designer blouse pieces, and cotton nighties added by
              our Coimbatore studio.
            </p>
          </div>

          {unseenCount > 0 && (
            <button
              type="button"
              onClick={handleMarkSeen}
              className="btn btn-outline !min-h-10 !px-4 text-xs"
            >
              <Check size={15} />
              <span>Mark {unseenCount} new update(s) as read</span>
            </button>
          )}
        </div>

        {loadingData ? (
          <ProductGridSkeleton count={4} />
        ) : recentProducts.length === 0 ? (
          <p className="text-muted text-sm">No products added yet.</p>
        ) : (
          <div className="product-grid">
            {recentProducts.slice(0, 8).map((product) => (
              <div key={product._id} className="relative">
                {product.isNewForCustomer && (
                  <span className="absolute -top-2 right-2 z-10 rounded-full bg-wine px-2.5 py-0.5 text-[11px] font-semibold text-cream shadow">
                    New Arrival
                  </span>
                )}
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="stitch" />

      {/* Stored Enquiries & Messages */}
      <section className="space-y-6">
        <div>
          <h2 className="flex items-center gap-2">
            <ChatCircleText size={26} className="text-wine" />
            <span>Your Stored Enquiries &amp; Messages</span>
          </h2>
          <p className="text-muted mt-1 text-sm">
            Track tailoring or cart enquiries saved under your account and message our store team
            anytime.
          </p>
        </div>

        {loadingData ? (
          <div className="space-y-3 animate-pulse">
            {[1, 2].map((i) => (
              <div key={i} className="h-32 rounded-md bg-white border border-gold/25" />
            ))}
          </div>
        ) : enquiries.length === 0 ? (
          <div className="rounded-md bg-white border border-gold/30 p-8 text-center space-y-4">
            <p className="text-muted">You have not saved any enquiries under your account yet.</p>
            <div className="cta-row justify-center">
              <Link to="/shop" className="btn btn-primary !min-h-10 !px-5 text-sm">
                Browse Shop
              </Link>
              <Link to="/tailoring" className="btn btn-outline !min-h-10 !px-5 text-sm">
                Tailoring Enquiry
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {enquiries.map((enq) => (
              <article
                key={enq._id}
                className="rounded-md bg-white border border-gold/30 p-5 md:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-2xl text-wine">
                        {enq.serviceName || `${enq.type.toUpperCase()} Enquiry`}
                      </h3>
                      <span className="tag text-xs py-0.5 px-2.5">{enq.status}</span>
                    </div>
                    <p className="text-xs text-muted mt-1">
                      Submitted {new Date(enq.createdAt).toLocaleString('en-IN')} · Qty:{' '}
                      {enq.quantity || 1}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-wine text-lg">
                      Est. {formatINR(enq.estimatedTotal)}
                    </span>
                    <a
                      href={buildWhatsAppUrl(
                        `Vanakkam ${BUSINESS_CONFIG.shopName}! Following up on my ${
                          enq.serviceName || enq.type
                        } enquiry (${enq._id.slice(-6)}).`
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-whatsapp !min-h-9 !px-3.5 text-xs"
                    >
                      <WhatsappLogo size={15} weight="fill" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>

                {Array.isArray(enq.items) && enq.items.length > 0 && (
                  <ul className="text-sm bg-cream/70 rounded p-3 space-y-1">
                    {enq.items.map((item, idx) => (
                      <li key={idx} className="flex justify-between gap-2">
                        <span>
                          {item.title} ({item.productCode}) × {item.quantity}
                          {item.stitchingAdded ? ` + Stitching (${item.stitchingStyle})` : ''}
                        </span>
                        <span className="font-medium text-wine">{formatINR(item.lineTotal)}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {enq.notes && (
                  <p className="text-sm text-ink">
                    <span className="font-medium text-muted">Initial notes: </span>
                    {enq.notes}
                  </p>
                )}

                {/* Messages Thread */}
                <div className="border-t border-gold/25 pt-4 space-y-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted block">
                    Messages with Store ({enq.messages?.length || 0})
                  </span>

                  {enq.messages?.length > 0 && (
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {enq.messages.map((msg, idx) => {
                        const isStore = msg.sender === 'admin';
                        return (
                          <div
                            key={msg._id || idx}
                            className={`rounded-md p-3 text-sm ${
                              isStore
                                ? 'bg-blush/60 border border-wine/20'
                                : 'bg-cream border border-gold/25'
                            }`}
                          >
                            <div className="flex justify-between text-xs text-muted mb-1">
                              <strong className={isStore ? 'text-wine' : 'text-ink'}>
                                {isStore ? 'SR Stitch Works' : msg.senderName || 'You'}
                              </strong>
                              <span>{new Date(msg.createdAt).toLocaleString('en-IN')}</span>
                            </div>
                            <p className="text-ink">{msg.text}</p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <form onSubmit={(e) => handleSendMessage(e, enq._id)} className="flex gap-2">
                    <input
                      type="text"
                      className="input !min-h-10 text-sm flex-1"
                      value={replyTexts[enq._id] || ''}
                      onChange={(e) =>
                        setReplyTexts((prev) => ({ ...prev, [enq._id]: e.target.value }))
                      }
                      placeholder="Write a message or update to SR Stitch Works..."
                    />
                    <button
                      type="submit"
                      disabled={sendingId === enq._id}
                      className="btn btn-primary !min-h-10 !px-4 text-xs shrink-0"
                    >
                      <PaperPlaneTilt size={15} />
                      <span>{sendingId === enq._id ? 'Sending...' : 'Send'}</span>
                    </button>
                  </form>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
