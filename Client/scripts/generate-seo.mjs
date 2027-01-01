import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATEGORY_SEO, NOINDEX_PATHS, SITE_URL } from '../src/config/seoConfig.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.resolve(__dirname, '../public');

const rawSiteUrl =
  process.env.SITE_URL ||
  process.env.VITE_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : SITE_URL);
const siteUrl = rawSiteUrl.replace(/\/$/, '');

const rawApiUrl = process.env.VITE_API_URL || 'https://srstitchworks.onrender.com/api';
const apiBase = rawApiUrl.replace(/\/$/, '');

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildUrlEntry(locPath, { changefreq = 'weekly', priority = '0.7', lastmod, images = [] } = {}) {
  const fullLoc = `${siteUrl}${locPath === '/' ? '/' : locPath}`;
  const imageXml = images
    .filter((img) => img?.url)
    .slice(0, 5)
    .flatMap((img) => {
      const absImg = /^https?:\/\//i.test(img.url)
        ? img.url
        : `${siteUrl}${img.url.startsWith('/') ? img.url : `/${img.url}`}`;
      return [
        '    <image:image>',
        `      <image:loc>${escapeXml(absImg)}</image:loc>`,
        img.title ? `      <image:title>${escapeXml(img.title)}</image:title>` : null,
        '    </image:image>',
      ].filter(Boolean);
    });

  const lines = [
    '  <url>',
    `    <loc>${escapeXml(fullLoc)}</loc>`,
    lastmod ? `    <lastmod>${escapeXml(lastmod)}</lastmod>` : null,
    `    <changefreq>${changefreq}</changefreq>`,
    `    <priority>${priority}</priority>`,
    ...imageXml,
    '  </url>',
  ].filter(Boolean);
  return lines.join('\n');
}

async function fetchAllPublicProducts() {
  const allProducts = [];
  let page = 1;
  let totalPages = 1;

  try {
    do {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const url = `${apiBase}/products?excludeSamples=true&page=${page}&limit=100`;
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      clearTimeout(timeout);
      if (!res.ok) break;
      const data = await res.json();
      const items = Array.isArray(data?.products) ? data.products : [];
      allProducts.push(...items);
      totalPages = Number(data?.totalPages || 1);
      page += 1;
    } while (page <= totalPages && page <= 50);

    return allProducts;
  } catch (err) {
    console.warn(`SEO prebuild: could not fetch products from ${apiBase}: ${err.message}`);
    return allProducts;
  }
}

async function generate() {
  const categoryPaths = Object.keys(CATEGORY_SEO).map((slug) => ({
    path: `/shop?category=${slug}`,
    changefreq: 'daily',
    priority: '0.8',
  }));

  const staticPublicPaths = [
    { path: '/', changefreq: 'weekly', priority: '1.0' },
    { path: '/shop', changefreq: 'daily', priority: '0.9' },
    ...categoryPaths,
    { path: '/tailoring', changefreq: 'monthly', priority: '0.9' },
    { path: '/contact', changefreq: 'monthly', priority: '0.8' },
    { path: '/terms', changefreq: 'yearly', priority: '0.4' },
  ];

  const products = await fetchAllPublicProducts();
  const seenSlugs = new Set();
  const productEntries = products
    .filter((p) => {
      if (!p?.slug || p.isSample || seenSlugs.has(p.slug)) return false;
      seenSlugs.add(p.slug);
      return true;
    })
    .map((p) => ({
      path: `/product/${p.slug}`,
      changefreq: 'weekly',
      priority: '0.8',
      lastmod: p.updatedAt ? new Date(p.updatedAt).toISOString().split('T')[0] : undefined,
      images: (p.images || []).map((img) => ({
        url: img?.url,
        title: `${p.title}${p.productCode ? ` (${p.productCode})` : ''}`,
      })),
    }));

  const allEntries = [...staticPublicPaths, ...productEntries];
  const sitemapXml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...allEntries.map((entry) => buildUrlEntry(entry.path, entry)),
    '</urlset>',
    '',
  ].join('\n');

  const disallowLines = NOINDEX_PATHS.flatMap((p) => [`Disallow: ${p}`, `Disallow: ${p}/`]);
  const robotsTxt = [
    'User-agent: *',
    'Allow: /',
    ...Array.from(new Set(disallowLines)),
    '',
    `Sitemap: ${siteUrl}/sitemap.xml`,
    '',
  ].join('\n');

  await fs.mkdir(publicDir, { recursive: true });
  await fs.writeFile(path.join(publicDir, 'sitemap.xml'), sitemapXml, 'utf8');
  await fs.writeFile(path.join(publicDir, 'robots.txt'), robotsTxt, 'utf8');

  console.log(
    `Generated sitemap.xml (${allEntries.length} URLs: ${staticPublicPaths.length} static/category, ${productEntries.length} products with images) and robots.txt for ${siteUrl}`
  );
}

generate();
