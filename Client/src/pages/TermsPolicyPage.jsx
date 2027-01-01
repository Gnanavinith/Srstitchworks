import { Link } from 'react-router-dom';
import { WhatsappLogo, ShieldCheck, FileText } from '@phosphor-icons/react';
import { BUSINESS_CONFIG, buildWhatsAppUrl } from '../config/business.js';
import { STATIC_PAGE_SEO } from '../config/seoConfig.js';
import { buildBreadcrumbJsonLd } from '../config/seoSchemas.js';
import { SEO } from '../components/SEO.jsx';

export function TermsPolicyPage() {
  return (
    <div className="container-x section space-y-10 max-w-4xl">
      <SEO
        title={STATIC_PAGE_SEO.terms.title}
        description={STATIC_PAGE_SEO.terms.description}
        canonicalPath="/terms"
        jsonLd={buildBreadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Terms & Privacy Policy', path: '/terms' },
        ])}
      />

      <div className="space-y-3">
        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-ink">
          SR Stitch Works · Coimbatore
        </span>
        <h1>Terms &amp; Privacy Policy</h1>
        <p className="text-muted">
          Clear guidelines on boutique orders, custom tailoring enquiries, and how we look after
          your measurements and contact details.
        </p>
      </div>

      <div className="grid gap-8">
        <section id="terms" className="stitch-frame rounded-md bg-white p-6 md:p-8 space-y-4">
          <div className="flex items-center gap-2.5 text-wine">
            <FileText size={24} />
            <h2 className="font-display text-3xl text-wine">Terms of Service</h2>
          </div>

          <div className="space-y-3 text-sm text-ink leading-relaxed">
            <p>
              <strong>1. Orders &amp; WhatsApp Confirmation:</strong> SR Stitch Works does not
              process online card or UPI payments through this website. Submitting a cart order or
              tailoring enquiry sends your item summary or saves your request for personal
              confirmation with our Coimbatore team on WhatsApp ({BUSINESS_CONFIG.whatsappDisplay}).
            </p>
            <p>
              <strong>2. Pricing &amp; Stitching Estimates:</strong> Product prices and base
              tailoring rates shown on the website are estimates in Indian Rupees (INR). Final
              custom stitching charges depend on lining, piping, embroidery, or pattern details and
              are confirmed on WhatsApp before work begins.
            </p>
            <p>
              <strong>3. Measurements &amp; Sample Garments:</strong> When choosing custom
              stitching, you may submit your own measurements or provide a well-fitting sample
              garment. While we take every care to tailor accurately, fits based on customer-typed
              measurements depend on the accuracy of those numbers.
            </p>
            <p>
              <strong>4. Turnaround &amp; Alterations:</strong> Standard stitching turnaround is
              typically 4–10 days depending on garment type and seasonal volume. Minor fit
              adjustments for custom-stitched garments are supported at our Coimbatore studio.
              Unstitched dress materials, sarees, and nighties are eligible for exchange only if
              unused, unwashed, and with original tags intact.
            </p>
          </div>
        </section>

        <section id="privacy" className="stitch-frame rounded-md bg-white p-6 md:p-8 space-y-4">
          <div className="flex items-center gap-2.5 text-wine">
            <ShieldCheck size={24} />
            <h2 className="font-display text-3xl text-wine">Privacy Policy</h2>
          </div>

          <div className="space-y-3 text-sm text-ink leading-relaxed">
            <p>
              <strong>1. Information We Collect:</strong> When you create a customer account or
              submit a tailoring/cart enquiry, we collect your name, phone/WhatsApp number, email
              address (for registered accounts), garment measurements, needed-by date, and design
              notes.
            </p>
            <p>
              <strong>2. How We Use Your Information:</strong> Your details are used strictly to
              confirm stock availability, stitch garments to your fit, track enquiry status, exchange
              messages with our boutique team, and highlight newly added products when signed in.
            </p>
            <p>
              <strong>3. Storage &amp; Security:</strong> Account passwords are encrypted using
              bcrypt hashing, and shopping cart items are stored locally in your browser
              (<code className="text-xs bg-cream px-1.5 py-0.5 rounded">localStorage</code>). Product
              and studio images are hosted securely via Cloudinary. We never sell or rent your
              personal information to third parties.
            </p>
            <p>
              <strong>4. Questions or Data Removal:</strong> You may ask us to update or remove
              your stored account or enquiry details anytime by contacting us on WhatsApp or
              visiting our Coimbatore shop.
            </p>
          </div>
        </section>
      </div>

      <div className="rounded-md bg-white border border-gold/30 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-2xl text-wine">Need clarification?</h3>
          <p className="text-sm text-muted">Reach our Coimbatore boutique directly on WhatsApp.</p>
        </div>
        <div className="cta-row">
          <a
            href={buildWhatsAppUrl(
              `Vanakkam ${BUSINESS_CONFIG.shopName}! I have a question about your terms or policy.`
            )}
            target="_blank"
            rel="noreferrer"
            className="btn btn-whatsapp !min-h-11 text-sm"
          >
            <WhatsappLogo size={18} weight="fill" />
            <span>Chat on WhatsApp</span>
          </a>
          <Link to="/shop" className="btn btn-outline !min-h-11 text-sm">
            Back to Shop
          </Link>
        </div>
      </div>
    </div>
  );
}
