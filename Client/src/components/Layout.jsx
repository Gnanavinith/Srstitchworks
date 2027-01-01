import { Link, Outlet, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { ShoppingBag, WhatsappLogo, MapPin, Phone } from '@phosphor-icons/react';
import { BUSINESS_CONFIG, buildWhatsAppUrl } from '../config/business.js';
import { useCart } from '../context/CartContext.jsx';
import Header from './Header.jsx';
import CartDrawer from './CartDrawer.jsx';
import { ScrollToTopButton } from './ScrollToTop.jsx';

const CURRENT_YEAR = new Date().getFullYear();

export function Layout() {
  const { itemCount } = useCart();
  const location = useLocation();
  const reduceMotion = useReducedMotion();
  const isCartPage = location.pathname === '/cart';
  const isProductPage = location.pathname.startsWith('/product/');

  const generalWhatsApp = buildWhatsAppUrl(
    `Vanakkam ${BUSINESS_CONFIG.shopName}! I would like to enquire about your boutique collection / tailoring services.`
  );

  return (
    <div className="min-h-screen w-full min-w-0 overflow-x-clip flex flex-col bg-cream text-ink">
      <Header />
      <CartDrawer />

      <main className={`${isCartPage ? 'flex-1' : 'flex-1 has-mobile-cta'} w-full min-w-0`}>
        <motion.div
          key={location.pathname}
          initial={reduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        >
          <Outlet />
        </motion.div>
      </main>

      <footer className="border-t border-gold/30 bg-wine text-cream">
        <div className="container-x py-12 grid gap-8 md:grid-cols-3">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <img
                src="/sr-brand-kit/logo.svg"
                alt=""
                className="size-12 shrink-0 rounded-full object-contain"
              />
              <div>
                <h2 className="font-display text-2xl font-semibold !text-cream leading-none">
                  {BUSINESS_CONFIG.shopName}
                </h2>
                <span className="text-[11px] uppercase tracking-[0.16em] text-gold block mt-1">
                  Custom Stitching &amp; Boutique
                </span>
              </div>
            </div>
            <p className="text-sm text-cream/85 leading-relaxed">
              Women’s curated fabrics, sarees, everyday comfort wear, and bespoke boutique
              tailoring in Coimbatore. Orders confirmed personally on WhatsApp.
            </p>
          </div>

          <div className="flex flex-col gap-2 text-sm">
            <h3 className="font-display text-lg !text-cream">Explore</h3>
            <Link to="/shop" className="text-cream/85 hover:text-cream w-fit">Shop Collection</Link>
            <Link to="/tailoring" className="text-cream/85 hover:text-cream w-fit">Custom Tailoring</Link>
            <Link to="/cart" className="text-cream/85 hover:text-cream w-fit">Your Cart</Link>
            <Link to="/contact" className="text-cream/85 hover:text-cream w-fit">Contact &amp; Map</Link>
            <Link to="/terms" className="text-cream/85 hover:text-cream w-fit">Terms &amp; Privacy Policy</Link>
          </div>

          <div className="flex flex-col gap-2.5 text-sm">
            <h3 className="font-display text-lg !text-cream">Visit &amp; WhatsApp</h3>
            <a
              href={generalWhatsApp}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 text-cream/90 hover:text-cream w-fit"
            >
              <Phone size={16} />
              <span>{BUSINESS_CONFIG.whatsappDisplay}</span>
            </a>
            <a
              href={BUSINESS_CONFIG.mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 text-cream/90 hover:text-cream w-fit"
            >
              <MapPin size={16} />
              <span>Open in Google Maps (Coimbatore)</span>
            </a>
          </div>
        </div>
        <div className="stitch opacity-40" />
        <div className="container-x py-4 flex flex-col sm:flex-row justify-between gap-2 text-xs text-cream/75">
          <span>© {CURRENT_YEAR} {BUSINESS_CONFIG.shopName}, Coimbatore.</span>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/terms" className="hover:text-cream underline underline-offset-4">
              Terms &amp; Policy
            </Link>
            <span>No online payment · Orders confirmed on WhatsApp.</span>
          </div>
        </div>
      </footer>

      {/* Floating Back to Top button (hidden on mobile product detail pages) */}
      <ScrollToTopButton hasBottomOffset={!isCartPage} hideOnMobile={isProductPage} />

      {/* Floating WhatsApp button on desktop (>= 768px), hidden on /cart */}
      {!isCartPage && (
        <a
          href={generalWhatsApp}
          target="_blank"
          rel="noreferrer"
          aria-label="Chat on WhatsApp"
          title="Chat with SR Stitch Works on WhatsApp"
          className="fab-whatsapp hidden md:grid hover:scale-105 transition-transform"
        >
          <WhatsappLogo size={28} weight="fill" />
        </a>
      )}

      {/* Sticky mobile CTA bar (< 768px), hidden on /cart and replaced by product sticky bar on /product/:slug */}
      {!isCartPage && !isProductPage && (
        <div className="mobile-cta" role="region" aria-label="Quick actions">
          <a
            href={generalWhatsApp}
            target="_blank"
            rel="noreferrer"
            className="btn btn-whatsapp !min-h-11 !px-4 text-sm"
          >
            <WhatsappLogo size={18} weight="fill" />
            <span>WhatsApp us</span>
          </a>
          <Link to="/cart" className="btn btn-primary !min-h-11 !px-4 text-sm">
            <ShoppingBag size={18} />
            <span>View cart{itemCount > 0 ? ` (${itemCount})` : ''}</span>
          </Link>
        </div>
      )}
    </div>
  );
}
