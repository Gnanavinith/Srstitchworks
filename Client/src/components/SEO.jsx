import { useEffect } from 'react';
import { SHOP_DETAILS, SITE_URL, clampSeoDescription, clampSeoTitle } from '../config/seoConfig.js';

function toAbsoluteUrl(urlOrPath, origin = SITE_URL) {
  if (!urlOrPath) return `${origin}${SHOP_DETAILS.defaultImage}`;
  if (/^https?:\/\//i.test(urlOrPath)) return urlOrPath;
  const cleanOrigin = origin.replace(/\/$/, '');
  const cleanPath = urlOrPath.startsWith('/') ? urlOrPath : `/${urlOrPath}`;
  return `${cleanOrigin}${cleanPath}`;
}

function upsertMeta(selector, attrs) {
  let el = document.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    document.head.appendChild(el);
  }
  Object.entries(attrs).forEach(([key, val]) => {
    el.setAttribute(key, val);
  });
}

function removeMeta(selector) {
  const el = document.querySelector(selector);
  if (el) el.remove();
}

export function SEO({
  title,
  description,
  canonicalPath = '',
  jsonLd = null,
  noIndex = false,
  ogImage = '',
  ogImageAlt = '',
  ogType = 'website',
  productMeta = null,
}) {
  useEffect(() => {
    const canonicalOrigin = SITE_URL;
    const fullTitle = clampSeoTitle(title || `${SHOP_DETAILS.name} | Sarees & Custom Tailoring Coimbatore`, 59);
    document.title = fullTitle;

    const cleanDesc = clampSeoDescription(
      description ||
        'Shop sarees, chudithar & blouse materials, 3XL–5XL nighties, and custom ladies tailoring in Coimbatore, Tamil Nadu. Enquire on WhatsApp.',
      154
    );

    upsertMeta('meta[name="description"]', { name: 'description', content: cleanDesc });

    const normalizedPath = canonicalPath
      ? canonicalPath.startsWith('/')
        ? canonicalPath
        : `/${canonicalPath}`
      : typeof window !== 'undefined'
        ? `${window.location.pathname}${window.location.search}`
        : '/';

    const canonicalUrl = `${canonicalOrigin}${normalizedPath === '/' ? '/' : normalizedPath}`;
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);

    const resolvedOgImage = toAbsoluteUrl(ogImage || SHOP_DETAILS.defaultImage, canonicalOrigin);

    upsertMeta('meta[property="og:type"]', { property: 'og:type', content: ogType });
    upsertMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: SHOP_DETAILS.name });
    upsertMeta('meta[property="og:title"]', { property: 'og:title', content: fullTitle });
    upsertMeta('meta[property="og:description"]', { property: 'og:description', content: cleanDesc });
    upsertMeta('meta[property="og:url"]', { property: 'og:url', content: canonicalUrl });
    upsertMeta('meta[property="og:image"]', { property: 'og:image', content: resolvedOgImage });
    if (ogImageAlt) {
      upsertMeta('meta[property="og:image:alt"]', { property: 'og:image:alt', content: ogImageAlt });
    } else {
      removeMeta('meta[property="og:image:alt"]');
    }

    if (productMeta && !noIndex) {
      if (productMeta.price !== undefined && productMeta.price !== null) {
        upsertMeta('meta[property="product:price:amount"]', {
          property: 'product:price:amount',
          content: String(productMeta.price),
        });
        upsertMeta('meta[property="product:price:currency"]', {
          property: 'product:price:currency',
          content: productMeta.currency || 'INR',
        });
      }
      if (productMeta.availability) {
        upsertMeta('meta[property="product:availability"]', {
          property: 'product:availability',
          content: productMeta.availability,
        });
      }
      if (productMeta.sku) {
        upsertMeta('meta[property="product:retailer_item_id"]', {
          property: 'product:retailer_item_id',
          content: String(productMeta.sku),
        });
      }
    } else {
      removeMeta('meta[property="product:price:amount"]');
      removeMeta('meta[property="product:price:currency"]');
      removeMeta('meta[property="product:availability"]');
      removeMeta('meta[property="product:retailer_item_id"]');
    }

    upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' });
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: fullTitle });
    upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: cleanDesc });
    upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: resolvedOgImage });

    // Maintain robots tag for noindex pages
    const existingRobots = document.querySelector('meta[name="robots"][data-seo-robots="true"]');
    if (noIndex) {
      if (!existingRobots) {
        const robots = document.createElement('meta');
        robots.setAttribute('name', 'robots');
        robots.setAttribute('data-seo-robots', 'true');
        robots.setAttribute('content', 'noindex, nofollow');
        document.head.appendChild(robots);
      } else {
        existingRobots.setAttribute('content', 'noindex, nofollow');
      }
    } else if (existingRobots) {
      existingRobots.remove();
    }

    // Structured data JSON-LD
    document.querySelectorAll('script[data-seo-jsonld="true"]').forEach((el) => el.remove());

    if (jsonLd && !noIndex) {
      const schemas = Array.isArray(jsonLd) ? jsonLd.filter(Boolean) : [jsonLd];
      schemas.forEach((schema) => {
        const script = document.createElement('script');
        script.setAttribute('type', 'application/ld+json');
        script.setAttribute('data-seo-jsonld', 'true');
        script.textContent = JSON.stringify(schema).replace(/</g, '\\u003c');
        document.head.appendChild(script);
      });
    }
  }, [title, description, canonicalPath, jsonLd, noIndex, ogImage, ogImageAlt, ogType, productMeta]);

  return null;
}
