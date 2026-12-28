import { BUSINESS_CONFIG } from './business.js';

export function getSiteUrl() {
  const envUrl = import.meta.env.VITE_SITE_URL;
  if (envUrl) return envUrl.replace(/\/+$/, '');
  if (typeof window !== 'undefined') return window.location.origin;
  return 'https://srstitchworks.in';
}

export function buildClothingStoreJsonLd() {
  const siteUrl = getSiteUrl();

  // TODO: Add verified streetAddress and postalCode once finalized.
  // TODO: Add verified openingHoursSpecification once shop hours are finalized.
  return {
    '@context': 'https://schema.org',
    '@type': 'ClothingStore',
    name: BUSINESS_CONFIG.shopName,
    url: siteUrl,
    telephone: BUSINESS_CONFIG.whatsappDisplay,
    hasMap: BUSINESS_CONFIG.mapsUrl,
    image: `${siteUrl}/sr-brand-kit/logo-1024.png`,
    priceRange: '₹₹',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Coimbatore',
      addressRegion: 'TN',
      addressCountry: 'IN',
    },
    areaServed: [
      { '@type': 'City', name: 'Coimbatore' },
      { '@type': 'City', name: 'Salem' },
      { '@type': 'City', name: 'Tiruppur' },
      { '@type': 'City', name: 'Sathyamangalam' },
    ],
    sameAs: [BUSINESS_CONFIG.mapsUrl],
  };
}

export function buildProductJsonLd(product) {
  if (!product) return null;
  const siteUrl = getSiteUrl();

  const images = (product.images || [])
    .map((img) => {
      if (!img?.url) return '';
      return img.url.startsWith('http') ? img.url : `${siteUrl}${img.url}`;
    })
    .filter(Boolean);

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    sku: product.productCode,
    url: `${siteUrl}/product/${product.slug}`,
    offers: {
      '@type': 'Offer',
      priceCurrency: 'INR',
      price: Number(product.price),
      availability:
        product.stockStatus === 'out_of_stock'
          ? 'https://schema.org/OutOfStock'
          : 'https://schema.org/InStock',
      url: `${siteUrl}/product/${product.slug}`,
    },
  };

  if (images.length > 0) schema.image = images;
  if (product.description || product.fabricDetails) {
    schema.description = product.description || product.fabricDetails;
  }
  if (product.category?.name) {
    schema.category = product.category.name;
  }
  if (product.colours?.length) {
    schema.color = product.colours.join(', ');
  }

  return schema;
}

export function buildFaqJsonLd(faqs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}
