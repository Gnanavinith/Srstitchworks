import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { MapPin, Phone, WhatsappLogo, ArrowRight, Scissors } from '@phosphor-icons/react';
import { apiRequest } from '../lib/api.js';
import { BUSINESS_CONFIG, buildWhatsAppUrl, formatINR } from '../config/business.js';
import { assetUrl } from '../config/cloudinaryAssets.js';
import { buildClothingStoreJsonLd, buildFaqJsonLd } from '../config/seoSchemas.js';
import Hero from '../components/Hero.jsx';
import { FaqSection, HOME_FAQS } from '../components/FaqSection.jsx';
import { ProductCard } from '../components/ProductCard.jsx';
import {
  CategoryGridSkeleton,
  ImageWithSkeleton,
  ProductGridSkeleton,
  ServiceGridSkeleton,
} from '../components/Skeletons.jsx';
import { SEO } from '../components/SEO.jsx';

const CRAFT_STORY = [
  {
    step: '01 · Fabric',
    title: 'Handpicked Silks & Cottons',
    caption: 'We select breathable Coimbatore cottons, rich brocades, and zari-bordered silks suited to warm weather and festive drapes.',
    image: assetUrl('/images/story-fabric.jpg'),
    alt: 'Rich maroon silk fabric with antique gold zari border next to cream cotton dress material',
  },
  {
    step: '02 · Stitching',
    title: 'Measured, Chalked & Cut by Hand',
    caption: 'Every blouse and chudithar is drafted to your exact measurements or favourite sample garment for comfortable shoulder grip.',
    image: assetUrl('/images/story-stitching.jpg'),
    alt: 'Tailor marking a blouse pattern with chalk and antique gold measuring tape on maroon silk',
  },
  {
    step: '03 · Finished Outfit',
    title: 'Tailored Fit Ready to Wear',
    caption: 'Clean piping, soft cotton lining, and neat overlocking deliver a boutique finish you can rely on.',
    image: assetUrl('/images/story-outfit.jpg'),
    alt: 'Finished custom-tailored maroon silk chudithar outfit with gold piping on a linen dress form',
  },
];

export function HomePage() {
  const [categories, setCategories] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const [services, setServices] = useState([]);
  const [startingPrices, setStartingPrices] = useState({});
  const [loading, setLoading] = useState(true);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    Promise.all([
      apiRequest('/categories'),
      apiRequest('/products?limit=100'),
      apiRequest('/services'),
    ])
      .then(([catRes, prodRes, svcRes]) => {
        const allProducts = prodRes.products || [];
        const svcList = svcRes.services || [];

        const pricesByKey = {};
        for (const p of allProducts) {
          const slug = p.category?.slug;
          const price = Number(p.price);
          if (!slug || !Number.isFinite(price)) continue;
          if (pricesByKey[slug] === undefined || price < pricesByKey[slug]) {
            pricesByKey[slug] = price;
          }
        }
        const minServicePrice = svcList.reduce((min, s) => {
          const base = Number(s.basePrice);
          if (!Number.isFinite(base) || base <= 0) return min;
          return min === null || base < min ? base : min;
        }, null);
        if (minServicePrice !== null) {
          pricesByKey.tailoring = minServicePrice;
        }

        setCategories(catRes.categories || []);
        setNewArrivals(allProducts.filter((p) => p.isNewArrival).slice(0, 4));
        setServices(svcList);
        setStartingPrices(pricesByKey);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <SEO
        title="SR Stitch Works | Saree & Ladies Tailor in Coimbatore"
        description="Saree shop & ladies tailor in Coimbatore for chudithar material, designer blouse stitching & 3XL–5XL nighties. Enquiries welcome from Salem & nearby."
        canonicalPath="/"
        jsonLd={[buildClothingStoreJsonLd(), buildFaqJsonLd(HOME_FAQS)]}
      />

      {/* Boutique Hero */}
      <Hero startingPrices={startingPrices} />

      {/* Categories Showcase */}
      <section className="section">
        <div className="container-x space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2>Shop by Category</h2>
              <p className="text-muted mt-2">
                Browse ready fabrics, festive drapes, and comfortable everyday essentials.
              </p>
            </div>
            <Link to="/shop" className="inline-flex items-center gap-1.5 text-sm font-semibold text-wine hover:underline">
              <span>View all products</span>
              <ArrowRight size={16} />
            </Link>
          </div>

          {loading ? (
            <CategoryGridSkeleton count={5} />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {categories.map((cat, idx) => (
                <motion.div
                  key={cat._id}
                  initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                >
                  <Link
                    to={`/shop?category=${cat.slug}`}
                    className="group flex flex-col gap-2.5"
                  >
                    <div className="product-media rounded-sm">
                      <ImageWithSkeleton
                        src={cat.image || assetUrl('/images/prod-saree-maroon.jpg')}
                        alt={`${cat.name} collection at SR Stitch Works Coimbatore`}
                        containerClassName="h-full w-full"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <h3 className="font-display text-xl text-ink group-hover:text-wine transition-colors">
                      {cat.name}
                    </h3>
                  </Link>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* New Arrivals */}
      <section className="section bg-white/60 border-y border-gold/25">
        <div className="container-x space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2>New Arrivals</h2>
              <p className="text-muted mt-2">
                Sample collection pieces — add optional stitching on sarees, chudithars, and blouses.
              </p>
            </div>
            <Link to="/shop" className="btn btn-outline !min-h-10 !px-5 text-sm">
              Explore full shop
            </Link>
          </div>

          {loading ? (
            <ProductGridSkeleton count={4} />
          ) : newArrivals.length === 0 ? (
            <p className="text-muted">New arrivals are being refreshed. Check back shortly.</p>
          ) : (
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="product-grid"
            >
              {newArrivals.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </motion.div>
          )}
        </div>
      </section>

      {/* Visual Craft Story: Fabric -> Stitching -> Finished Outfit */}
      <section className="section">
        <div className="container-x space-y-8">
          <div className="max-w-2xl">
            <h2>From Fabric to Finished Fit</h2>
            <p className="text-muted mt-2">
              Choose your material online or bring your own fabric — our Coimbatore tailoring bench
              handles everything from daily cotton chudithars to bridal designer blouses.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {CRAFT_STORY.map((item, idx) => (
              <motion.figure
                key={item.step}
                initial={reduceMotion ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.5, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col gap-3"
              >
                <div className="product-media rounded-sm">
                  <ImageWithSkeleton
                    src={item.image}
                    alt={item.alt}
                    containerClassName="h-full w-full"
                    className="h-full w-full object-cover"
                  />
                </div>
                <figcaption className="space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-gold-ink">
                    {item.step}
                  </span>
                  <h3 className="font-display text-2xl text-wine">{item.title}</h3>
                  <p className="text-sm text-muted">{item.caption}</p>
                </figcaption>
              </motion.figure>
            ))}
          </div>
        </div>
      </section>

      {/* Stitching Services */}
      <section className="section band-wine">
        <div className="container-x space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2>Boutique Tailoring Services</h2>
              <p className="text-cream/85 mt-2">
                Share your measurements or drop off a well-fitting sample garment.
              </p>
            </div>
            <Link
              to="/tailoring"
              className="btn !bg-cream !text-wine hover:!bg-blush !min-h-11 !px-6 text-sm"
            >
              <Scissors size={18} />
              <span>Book tailoring enquiry</span>
            </Link>
          </div>

          {loading ? (
            <ServiceGridSkeleton count={6} onDark />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {services.slice(0, 6).map((svc, idx) => (
                <motion.div
                  key={svc._id}
                  initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                >
                  <Link
                    to={`/tailoring?service=${svc.slug}`}
                    className="service-card h-full text-ink hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="!text-wine font-display text-2xl">{svc.name}</h3>
                      <span className="font-semibold text-wine text-sm">
                        From {formatINR(svc.basePrice)}
                      </span>
                    </div>
                    <p className="text-sm text-muted flex-1">{svc.description}</p>
                    <div className="flex items-center justify-between pt-2 text-xs font-medium text-gold-ink">
                      <span>Turnaround: {svc.estimatedDays}</span>
                      <span className="text-wine">Enquire →</span>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SEO FAQ Section */}
      <FaqSection faqs={HOME_FAQS} />

      {/* Contact / Visit Coimbatore Studio */}
      <section className="section pt-0">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="container-x stitch-frame rounded-md bg-white p-8 md:p-12 grid gap-8 md:grid-cols-2 items-center"
        >
          <div className="space-y-3">
            <h2>Visit SR Stitch Works in Coimbatore</h2>
            <p className="text-muted">
              Have a saree blouse to match, a chudithar sample to copy, or questions about 3XL–5XL
              cotton nighties? Message us on WhatsApp or visit our Coimbatore shop — enquiries from
              Salem, Tiruppur, and Sathyamangalam are always welcome.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:items-end">
            <div className="flex flex-col gap-2 text-sm text-ink sm:text-right">
              <span className="inline-flex items-center gap-2 sm:justify-end font-medium">
                <Phone size={18} className="text-wine" />
                {BUSINESS_CONFIG.whatsappDisplay}
              </span>
              <a
                href={BUSINESS_CONFIG.mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 sm:justify-end text-wine hover:underline"
              >
                <MapPin size={18} />
                <span>Directions on Google Maps</span>
              </a>
            </div>

            <div className="cta-row pt-2">
              <a
                href={buildWhatsAppUrl(`Vanakkam ${BUSINESS_CONFIG.shopName}! I would like to visit or enquire.`)}
                target="_blank"
                rel="noreferrer"
                className="btn btn-whatsapp"
              >
                <WhatsappLogo size={20} weight="fill" />
                <span>Chat on WhatsApp</span>
              </a>
              <Link to="/contact" className="btn btn-outline">
                Shop hours &amp; map
              </Link>
            </div>
          </div>
        </motion.div>
      </section>
    </>
  );
}
