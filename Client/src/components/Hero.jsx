import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CaretLeft, CaretRight } from '@phosphor-icons/react';
import { assetUrl } from '../config/cloudinaryAssets.js';
import { formatINR } from '../config/business.js';

const slides = [
  {
    priceKey: 'sarees',
    image: '/images/hero-sarees.jpg',
    alt: 'Deep maroon Kanchipuram silk saree with antique gold zari border and folded emerald silk-cotton saree',
    tag: 'New arrivals · Coimbatore',
    title: 'Saree Collection',
    description: 'Handpicked silk and silk-cotton drapes with optional custom blouse stitching.',
    price: '₹300',
    cta: 'Shop sarees',
    to: '/shop?category=sarees',
  },
  {
    priceKey: 'chudithar-material',
    image: '/images/hero-chudithar.jpg',
    alt: 'Unstitched wine floral cotton-silk and mustard embroidered chudithar dress material sets with dupattas',
    tag: 'Ready to stitch',
    title: 'Chudithar Material',
    description: 'Breathable cotton and cotton-silk 3-piece sets — order unstitched or tailored to your fit.',
    price: null,
    priceFallbackCopy: 'Custom chudithar stitching available',
    cta: 'Shop chudithar',
    to: '/shop?category=chudithar-material',
  },
  {
    priceKey: 'designer-blouse-material',
    image: '/images/hero-blouse.jpg',
    alt: 'Maroon brocade and antique gold zari designer blouse fabric with tailor chalk and brass shears',
    tag: 'Designer picks',
    title: 'Designer Blouse Material',
    description: 'Rich brocade and zari weaves paired with boat-neck, princess, and bridal pattern cuts.',
    price: null,
    priceFallbackCopy: 'Brocade & bridal blouse tailoring',
    cta: 'Shop blouses',
    to: '/shop?category=designer-blouse-material',
  },
  {
    priceKey: 'nighties',
    image: '/images/hero-nighties.jpg',
    alt: 'Pure cotton maroon block-print frog-model nighty and dusty-rose floral relaxed-fit nighty',
    tag: 'Cotton · XL to 5XL',
    title: 'Pure Cotton Nighties',
    description: 'Roomy pleated nighties and extended plus-size comfort in breathable combed cotton.',
    price: '₹310',
    cta: 'Shop nighties',
    to: '/shop?category=nighties',
  },
  {
    priceKey: 'panties',
    image: '/images/prod-panties-cotton.jpg',
    alt: 'Folded trio of soft combed cotton everyday panties in dusty rose, cream, and deep wine',
    tag: 'Soft combed cotton',
    title: 'Everyday Cotton Panties',
    description: 'Gentle, breathable everyday cotton panties in comfortable fits for daily wear.',
    price: '₹40',
    cta: 'Shop panties',
    to: '/shop?category=panties',
  },
  {
    priceKey: 'tailoring',
    image: '/images/hero-boutique.jpg',
    alt: 'SR Stitch Works Coimbatore tailoring table with draped sarees, fabrics, and measuring tape',
    tag: 'Ladies tailor in Coimbatore',
    title: 'Custom Tailoring',
    description: 'Chudithar, pattern blouse, school uniforms, and pattu pavadai — share measurements or a sample.',
    price: '₹450',
    cta: 'Enquire stitching',
    to: '/tailoring',
  },
];

export default function Hero({ startingPrices = {} }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = setTimeout(() => setIndex((prev) => (prev + 1) % slides.length), 5000);
    return () => clearTimeout(timer);
  }, [index, paused]);

  const prevSlide = () => setIndex((prev) => (prev - 1 + slides.length) % slides.length);
  const nextSlide = () => setIndex((prev) => (prev + 1) % slides.length);

  return (
    <section
      aria-label="Featured collections"
      className="relative h-[72svh] min-h-[460px] overflow-hidden bg-wine-dark lg:h-[calc(100svh-4.5rem)]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {slides.map((s, i) => (
        <div
          key={s.title}
          aria-hidden={i !== index}
          className={`absolute inset-0 transition-[opacity,visibility] duration-1000 ${
            i === index ? 'visible opacity-100' : 'invisible opacity-0'
          }`}
        >
          <img
            src={assetUrl(s.image)}
            alt={s.alt}
            className={`h-full w-full object-cover object-center lg:object-right transition-transform duration-[6000ms] ${
              i === index ? 'scale-105' : 'scale-100'
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-wine-dark/95 via-wine-dark/60 to-wine-dark/20 lg:bg-gradient-to-r lg:from-wine-dark/95 lg:via-wine-dark/70 lg:to-transparent" />
          <div className="absolute inset-0 flex items-end pb-14 lg:items-center lg:pb-0">
            <div className="container-x text-center text-cream lg:text-left">
              <p className="!max-w-none font-display text-2xl italic text-gold">{s.tag}</p>
              <h1 className="!text-cream !text-4xl sm:!text-5xl lg:!text-7xl mt-1">
                {s.title}
              </h1>
              <p className="!max-w-xl mx-auto lg:mx-0 mt-3 text-base sm:text-lg text-cream/90">
                {s.description}
              </p>
              {Number.isFinite(startingPrices?.[s.priceKey]) || s.price ? (
                <p className="!max-w-none mt-3 text-lg sm:text-xl">
                  Starting at{' '}
                  <strong className="font-body text-3xl sm:text-4xl font-semibold lining-nums tabular-nums">
                    {Number.isFinite(startingPrices?.[s.priceKey])
                      ? formatINR(startingPrices[s.priceKey])
                      : s.price}
                  </strong>
                </p>
              ) : s.priceFallbackCopy ? (
                <p className="!max-w-none mt-3 text-base sm:text-lg font-medium text-gold">
                  {s.priceFallbackCopy}
                </p>
              ) : null}
              <Link
                to={s.to}
                tabIndex={i === index ? 0 : -1}
                className="btn mt-5 !min-h-12 sm:!min-h-14 bg-cream px-8 sm:px-10 text-base sm:text-lg text-wine hover:bg-blush"
              >
                {s.cta} →
              </Link>
            </div>
          </div>
        </div>
      ))}

      {/* Slide Controls */}
      <button
        type="button"
        onClick={prevSlide}
        aria-label="Previous slide"
        className="hidden sm:grid absolute left-3 top-1/2 -translate-y-1/2 size-11 place-items-center rounded-full bg-ink/35 text-cream backdrop-blur-xs hover:bg-ink/60 transition-colors"
      >
        <CaretLeft size={20} weight="bold" />
      </button>
      <button
        type="button"
        onClick={nextSlide}
        aria-label="Next slide"
        className="hidden sm:grid absolute right-3 top-1/2 -translate-y-1/2 size-11 place-items-center rounded-full bg-ink/35 text-cream backdrop-blur-xs hover:bg-ink/60 transition-colors"
      >
        <CaretRight size={20} weight="bold" />
      </button>

      <div className="absolute inset-x-0 bottom-3 flex justify-center">
        {slides.map((s, i) => (
          <button
            key={s.title}
            type="button"
            aria-label={`Show ${s.title}`}
            aria-current={i === index}
            onClick={() => setIndex(i)}
            className="grid h-8 w-10 place-items-center"
          >
            <span
              className={`h-1.5 rounded-full bg-cream transition-all ${
                i === index ? 'w-8' : 'w-3 opacity-50'
              }`}
            />
          </button>
        ))}
      </div>
    </section>
  );
}
