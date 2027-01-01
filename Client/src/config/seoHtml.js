import {
  CATEGORY_SEO,
  SHOP_DETAILS,
  SITE_URL,
  STATIC_PAGE_SEO,
  buildProductAlt,
  buildProductSeoMeta,
  clampSeoDescription,
  clampSeoTitle,
  isNoIndexPath,
} from './seoConfig.js';
import {
  buildBreadcrumbJsonLd,
  buildClothingStoreJsonLd,
  buildProductJsonLd,
} from './seoSchemas.js';

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function serializeJsonLd(obj) {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function toAbsoluteUrl(urlOrPath, origin = SITE_URL) {
  const cleanOrigin = origin.replace(/\/$/, '');
  if (!urlOrPath) return `${cleanOrigin}${SHOP_DETAILS.defaultImage}`;
  if (/^https?:\/\//i.test(urlOrPath)) return urlOrPath;
  const cleanPath = urlOrPath.startsWith('/') ? urlOrPath : `/${urlOrPath}`;
  return `${cleanOrigin}${cleanPath}`;
}

export async function resolveSeoPayload(url, { apiBase, siteUrl = SITE_URL, fetchImpl = fetch } = {}) {
  const pathname = url.pathname || '/';
  const origin = siteUrl.replace(/\/$/, '');

  if (isNoIndexPath(pathname)) {
    return {
      title: `Account & Private Page | ${SHOP_DETAILS.name}`,
      description: STATIC_PAGE_SEO.home.description,
      canonicalUrl: `${origin}${pathname}`,
      ogImage: `${origin}${SHOP_DETAILS.defaultImage}`,
      ogImageAlt: `${SHOP_DETAILS.name} Coimbatore`,
      ogType: 'website',
      noIndex: true,
      jsonLd: [],
    };
  }

  if (pathname === '/') {
    return {
      title: STATIC_PAGE_SEO.home.title,
      description: STATIC_PAGE_SEO.home.description,
      canonicalUrl: `${origin}/`,
      ogImage: `${origin}${SHOP_DETAILS.defaultImage}`,
      ogImageAlt: `${SHOP_DETAILS.name} Coimbatore`,
      ogType: 'website',
      noIndex: false,
      jsonLd: [
        buildClothingStoreJsonLd(origin),
        buildBreadcrumbJsonLd([{ name: 'Home', path: '/' }], origin),
      ],
    };
  }

  if (pathname === '/tailoring' || pathname === '/contact' || pathname === '/terms') {
    const key = pathname.slice(1);
    const pageMeta = STATIC_PAGE_SEO[key];
    const label = key === 'tailoring' ? 'Tailoring' : key === 'contact' ? 'Contact' : 'Terms & Privacy Policy';
    const jsonLd = [
      ...(key === 'contact' ? [buildClothingStoreJsonLd(origin)] : []),
      buildBreadcrumbJsonLd(
        [
          { name: 'Home', path: '/' },
          { name: label, path: pathname },
        ],
        origin
      ),
    ];

    return {
      title: pageMeta.title,
      description: pageMeta.description,
      canonicalUrl: `${origin}${pathname}`,
      ogImage: `${origin}${SHOP_DETAILS.defaultImage}`,
      ogImageAlt: `${SHOP_DETAILS.name} Coimbatore`,
      ogType: 'website',
      noIndex: false,
      jsonLd,
    };
  }

  if (pathname === '/shop') {
    const categorySlug = url.searchParams.get('category') || 'all';
    const categoryMeta = categorySlug !== 'all' ? CATEGORY_SEO[categorySlug] : null;
    const canonicalPath = categoryMeta ? `/shop?category=${categorySlug}` : '/shop';

    return {
      title: categoryMeta?.title || STATIC_PAGE_SEO.shop.title,
      description: categoryMeta?.description || STATIC_PAGE_SEO.shop.description,
      canonicalUrl: `${origin}${canonicalPath}`,
      ogImage: `${origin}${SHOP_DETAILS.defaultImage}`,
      ogImageAlt: categoryMeta
        ? `${categoryMeta.name} at ${SHOP_DETAILS.name}, Coimbatore`
        : `${SHOP_DETAILS.name} Coimbatore`,
      ogType: 'website',
      noIndex: false,
      jsonLd: [
        buildBreadcrumbJsonLd(
          categoryMeta
            ? [
                { name: 'Home', path: '/' },
                { name: 'Shop', path: '/shop' },
                { name: categoryMeta.name, path: canonicalPath },
              ]
            : [
                { name: 'Home', path: '/' },
                { name: 'Shop', path: '/shop' },
              ],
          origin
        ),
      ],
    };
  }

  if (pathname.startsWith('/product/')) {
    const slug = pathname.slice('/product/'.length).split('/')[0];
    if (!slug || !apiBase) return null;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    try {
      const res = await fetchImpl(`${apiBase.replace(/\/$/, '')}/products/${encodeURIComponent(slug)}`, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) return null;
      const data = await res.json();
      const product = data?.product;
      if (!product || !product.title || !product.slug) return null;

      const productSeo = buildProductSeoMeta(product);
      const primaryImage = product.images?.[0]?.url || SHOP_DETAILS.defaultImage;
      const isOutOfStock = product.stockStatus === 'out_of_stock';

      return {
        title: productSeo.title,
        description: productSeo.description,
        canonicalUrl: `${origin}/product/${product.slug}`,
        ogImage: toAbsoluteUrl(primaryImage, origin),
        ogImageAlt: buildProductAlt(product),
        ogType: 'product',
        noIndex: productSeo.noIndex,
        productMeta: {
          price: Number(product.price || 0),
          currency: 'INR',
          availability: isOutOfStock ? 'out of stock' : 'in stock',
          sku: product.productCode,
        },
        jsonLd: [
          buildProductJsonLd(product, origin),
          buildBreadcrumbJsonLd(
            [
              { name: 'Home', path: '/' },
              { name: 'Shop', path: '/shop' },
              ...(product.category?.slug
                ? [{ name: product.category.name, path: `/shop?category=${product.category.slug}` }]
                : []),
              { name: product.title, path: `/product/${product.slug}` },
            ],
            origin
          ),
        ],
      };
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}

export function injectSeoIntoHtml(html, payload) {
  if (!payload || typeof html !== 'string' || !html.includes('</head>')) return html;

  const title = clampSeoTitle(payload.title, 59);
  const description = clampSeoDescription(payload.description, 154);
  const canonicalUrl = payload.canonicalUrl;
  const ogImage = payload.ogImage;
  const ogType = payload.ogType || 'website';

  const stripped = html
    .replace(/<title>[\s\S]*?<\/title>\s*/gi, '')
    .replace(/<meta\b[^>]*name=["']description["'][^>]*>\s*/gi, '')
    .replace(/<meta\b[^>]*name=["']robots["'][^>]*>\s*/gi, '')
    .replace(/<link\b[^>]*rel=["']canonical["'][^>]*>\s*/gi, '')
    .replace(/<meta\b[^>]*property=["'](?:og|product):[^"']+["'][^>]*>\s*/gi, '')
    .replace(/<meta\b[^>]*name=["']twitter:[^"']+["'][^>]*>\s*/gi, '')
    .replace(/<script\b[^>]*data-seo-jsonld=["']true["'][^>]*>[\s\S]*?<\/script>\s*/gi, '');

  const productMetaTags =
    payload.productMeta && !payload.noIndex
      ? [
          payload.productMeta.price !== undefined && payload.productMeta.price !== null
            ? `<meta property="product:price:amount" content="${escapeHtml(payload.productMeta.price)}" />`
            : null,
          `<meta property="product:price:currency" content="${escapeHtml(payload.productMeta.currency || 'INR')}" />`,
          payload.productMeta.availability
            ? `<meta property="product:availability" content="${escapeHtml(payload.productMeta.availability)}" />`
            : null,
          payload.productMeta.sku
            ? `<meta property="product:retailer_item_id" content="${escapeHtml(payload.productMeta.sku)}" />`
            : null,
        ]
      : [];

  const tags = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}" />`,
    payload.noIndex ? `<meta name="robots" data-seo-robots="true" content="noindex, nofollow" />` : null,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
    `<meta property="og:type" content="${escapeHtml(ogType)}" />`,
    `<meta property="og:site_name" content="${escapeHtml(SHOP_DETAILS.name)}" />`,
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
    `<meta property="og:image" content="${escapeHtml(ogImage)}" />`,
    payload.ogImageAlt ? `<meta property="og:image:alt" content="${escapeHtml(payload.ogImageAlt)}" />` : null,
    ...productMetaTags,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(ogImage)}" />`,
    ...(!payload.noIndex && Array.isArray(payload.jsonLd)
      ? payload.jsonLd
          .filter(Boolean)
          .map(
            (schema) =>
              `<script type="application/ld+json" data-seo-jsonld="true">${serializeJsonLd(schema)}</script>`
          )
      : []),
  ]
    .filter(Boolean)
    .join('\n    ');

  return stripped.replace('</head>', `    ${tags}\n  </head>`);
}

export function createVercelSeoHandler({ getTemplateHtml, fetchImpl = fetch } = {}) {
  return async function handler(req, res) {
    const rawUrl = req.url || '/';
    const proto = req.headers?.['x-forwarded-proto'] || 'https';
    const host = req.headers?.host || 'srstitchworks.in';
    const parsedUrl = new URL(rawUrl, `${proto}://${host}`);

    const rewrittenPath = parsedUrl.searchParams.get('__path');
    if (rewrittenPath) {
      parsedUrl.pathname = rewrittenPath.startsWith('/') ? rewrittenPath : `/${rewrittenPath}`;
      parsedUrl.searchParams.delete('__path');
    }

    const siteUrl =
      process.env.SITE_URL ||
      process.env.VITE_SITE_URL ||
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : SITE_URL);
    const apiBase = process.env.VITE_API_URL || 'https://srstitchworks.onrender.com/api';

    const templateHtml = await getTemplateHtml();
    if (!templateHtml) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end('Application template missing');
      return;
    }

    const payload = await resolveSeoPayload(parsedUrl, {
      apiBase,
      siteUrl,
      fetchImpl,
    });

    const finalHtml = payload ? injectSeoIntoHtml(templateHtml, payload) : templateHtml;

    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    if (payload?.noIndex) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      res.setHeader('Cache-Control', 'private, no-store');
    } else if (payload) {
      res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    } else {
      res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    }
    res.end(finalHtml);
  };
}
