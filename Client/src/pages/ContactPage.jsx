import { Phone, WhatsappLogo, MapPin, Clock } from '@phosphor-icons/react';
import { BUSINESS_CONFIG, buildWhatsAppUrl } from '../config/business.js';
import { assetUrl } from '../config/cloudinaryAssets.js';
import { STATIC_PAGE_SEO } from '../config/seoConfig.js';
import { buildBreadcrumbJsonLd, buildClothingStoreJsonLd } from '../config/seoSchemas.js';
import { SEO } from '../components/SEO.jsx';

export function ContactPage() {
  const whatsAppUrl = buildWhatsAppUrl(
    `Vanakkam ${BUSINESS_CONFIG.shopName}! I would like to visit your Coimbatore shop or enquire about an order.`
  );

  return (
    <div className="container-x section space-y-10">
      <SEO
        title={STATIC_PAGE_SEO.contact.title}
        description={STATIC_PAGE_SEO.contact.description}
        canonicalPath="/contact"
        jsonLd={[
          buildClothingStoreJsonLd(),
          buildBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Contact', path: '/contact' },
          ]),
        ]}
      />

      <div className="max-w-2xl space-y-3">
        <h1>{STATIC_PAGE_SEO.contact.h1}</h1>
        <p className="text-muted">
          Drop by our Coimbatore boutique to feel fabrics in person, hand over sample garments for
          stitching, or confirm orders directly on WhatsApp.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="stitch-frame rounded-md bg-white p-7 space-y-6">
          <div className="space-y-2">
            <h2 className="font-display text-3xl text-wine">{BUSINESS_CONFIG.shopName}</h2>
            <p className="text-sm text-muted">{BUSINESS_CONFIG.city}</p>
          </div>

          <div className="space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <Phone size={20} className="text-wine shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold block text-ink">Phone &amp; WhatsApp</span>
                <a href={`tel:${BUSINESS_CONFIG.whatsappDisplay}`} className="text-wine hover:underline">
                  {BUSINESS_CONFIG.whatsappDisplay}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin size={20} className="text-wine shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold block text-ink">Location</span>
                <a
                  href={BUSINESS_CONFIG.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-wine hover:underline break-all"
                >
                  Open SR Stitch Works on Google Maps
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock size={20} className="text-wine shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold block text-ink">Opening Hours</span>
                <ul className="space-y-1 text-muted mt-1">
                  {BUSINESS_CONFIG.hoursPlaceholder.map((row) => (
                    <li key={row.days}>
                      <strong className="text-ink">{row.days}:</strong> {row.time}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="cta-row pt-2">
            <a href={whatsAppUrl} target="_blank" rel="noreferrer" className="btn btn-whatsapp">
              <WhatsappLogo size={20} weight="fill" />
              <span>Message on WhatsApp</span>
            </a>
            <a
              href={BUSINESS_CONFIG.mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-outline"
            >
              <MapPin size={20} />
              <span>Get Directions</span>
            </a>
          </div>
        </div>

        <div className="rounded-md bg-white border border-gold/30 p-7 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <h2 className="font-display text-3xl text-wine">Sending Design Reference Photos?</h2>
            <p className="text-muted text-sm leading-relaxed">
              {BUSINESS_CONFIG.referenceImageNote}
            </p>
            <p className="text-muted text-sm leading-relaxed">
              For custom tailoring, you can either bring a well-fitting sample chudithar/blouse to
              our Coimbatore studio or share your measurements in our tailoring enquiry form.
            </p>
          </div>

          <div className="overflow-hidden rounded-sm border border-gold/30 bg-blush/40">
            <img
              src={assetUrl('/images/hero-boutique.jpg')}
              alt="SR Stitch Works women’s boutique and tailoring table in Coimbatore with silk sarees and chudithar fabrics"
              className="w-full h-56 object-cover"
              loading="lazy"
            />
          </div>
        </div>
      </div>

      {/* Areas we serve */}
      <section
        id="areas-served"
        className="rounded-md bg-white border border-gold/30 p-6 md:p-8 space-y-3"
      >
        <h2 className="font-display text-3xl text-wine">Areas we serve</h2>
        <p className="text-sm md:text-base text-muted leading-relaxed !max-w-none">
          Our clothing and tailoring shop is located in <strong>Coimbatore</strong>, where walk-in
          customers visit for saree shopping, chudithar material, designer blouse stitching, pattu
          pavadai stitching, and 3XL–5XL cotton nighties. We also welcome WhatsApp enquiries from
          customers in <strong>Salem</strong>, <strong>Tiruppur</strong>, and{' '}
          <strong>Sathyamangalam (Sathy)</strong> — stock availability and tailoring details are
          confirmed personally in chat.
        </p>
        <p className="text-xs text-gold-ink font-medium !max-w-none">
          கோயம்புத்தூர் சேலை கடை · பிளவுஸ் தையல் · சுடிதார் துணி · பெரிய அளவு நைட்டி
        </p>
      </section>
    </div>
  );
}
