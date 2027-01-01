import { AREA_SERVED, SHOP_DETAILS, SITE_URL } from './seoConfig.js';

export function buildClothingStoreJsonLd(siteUrl = SITE_URL) {
  const origin = siteUrl.replace(/\/$/, '');
  return {
    '@context': 'https://schema.org',
    '@type': 'ClothingStore',
    name: SHOP_DETAILS.name,
    url: origin,
    telephone: SHOP_DETAILS.telephone,
    hasMap: SHOP_DETAILS.hasMap,
    image: `${origin}${SHOP_DETAILS.defaultImage}`,
    priceRange: SHOP_DETAILS.priceRange,
    areaServed: AREA_SERVED.map((city) => ({ '@type': 'City', name: city })),
    sameAs: [`https://wa.me/${SHOP_DETAILS.whatsappNumber}`],
  };
}

export function buildBreadcrumbJsonLd(items = [], siteUrl = SITE_URL) {
  const origin = siteUrl.replace(/\/$/, '');
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => {
      const path = item.path ? (item.path.startsWith('/') ? item.path : `/${item.path}`) : '/';
      return {
        '@type': 'ListItem',
        position: idx + 1,
        name: item.name,
        item: `${origin}${path === '/' ? '/' : path}`,
      };
    }),
  };
}

export function buildProductJsonLd(product, siteUrl = SITE_URL) {
  if (!product) return null;
  const origin = siteUrl.replace(/\/$/, '');
  const images = (product.images || [])
    .map((img) => img.url)
    .filter(Boolean)
    .map((url) => (url.startsWith('http') ? url : `${origin}${url.startsWith('/') ? url : `/${url}`}`));

  const availabilityMap = {
    in_stock: 'https://schema.org/InStock',
    low_stock: 'https://schema.org/LimitedAvailability',
    out_of_stock: 'https://schema.org/OutOfStock',
  };

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    sku: product.productCode,
    mpn: product.productCode,
    description:
      product.description ||
      product.fabricDetails ||
      `${product.title}${product.category?.name ? ` (${product.category.name})` : ''} at ${SHOP_DETAILS.name}, Coimbatore.`,
    category: product.category?.name || undefined,
    image: images.length > 0 ? images : undefined,
    brand: {
      '@type': 'Brand',
      name: SHOP_DETAILS.name,
    },
    offers: {
      '@type': 'Offer',
      url: `${origin}/product/${product.slug}`,
      priceCurrency: 'INR',
      price: Number(product.price || 0),
      availability: availabilityMap[product.stockStatus] || 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: {
        '@type': 'Organization',
        name: SHOP_DETAILS.name,
      },
    },
  };

  if (product.fabricDetails) {
    schema.material = product.fabricDetails;
  }
  if (Array.isArray(product.colours) && product.colours.length > 0) {
    schema.color = product.colours.join(', ');
  }
  if (Array.isArray(product.sizes) && product.sizes.length > 0) {
    schema.size = product.sizes.join(', ');
  }

  return schema;
}

export function buildFaqJsonLd(faqs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };
}
