import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientRoot = path.resolve(__dirname, '..');
const publicDir = path.join(clientRoot, 'public');

async function loadDotEnv() {
  try {
    const raw = await fs.readFile(path.join(clientRoot, '.env'), 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  } catch {
    // .env is optional in CI/build environments
  }
}

function escapeXml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function fetchPublicProductSlugs(apiUrl) {
  if (!apiUrl) return [];
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(`${apiUrl.replace(/\/+$/, '')}/products?limit=60`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = await res.json();
    return (data.products || []).map((p) => p.slug).filter(Boolean);
  } catch {
    return [];
  }
}

async function main() {
  await loadDotEnv();
  const siteUrl = (
    process.env.SITE_URL ||
    process.env.VITE_SITE_URL ||
    'https://srstitchworks.in'
  ).replace(/\/+$/, '');

  const staticPublicPaths = [
    '/',
    '/shop',
    '/shop?category=sarees',
    '/shop?category=chudithar-material',
    '/shop?category=designer-blouse-material',
    '/shop?category=nighties',
    '/shop?category=panties',
    '/tailoring',
    '/contact',
    '/terms',
  ];

  const productSlugs = await fetchPublicProductSlugs(process.env.VITE_API_URL);
  const productPaths = productSlugs.map((slug) => `/product/${slug}`);
  const allUrls = [...staticPublicPaths, ...productPaths];

  const today = new Date().toISOString().split('T')[0];

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allUrls
  .map(
    (p) => `  <url>
    <loc>${escapeXml(`${siteUrl}${p}`)}</loc>
    <lastmod>${today}</lastmod>
  </url>`
  )
  .join('\n')}
</urlset>
`;

  const robotsTxt = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /admin/
Disallow: /cart
Disallow: /account
Disallow: /login

Sitemap: ${siteUrl}/sitemap.xml
`;

  await fs.mkdir(publicDir, { recursive: true });
  await fs.writeFile(path.join(publicDir, 'sitemap.xml'), sitemapXml, 'utf8');
  await fs.writeFile(path.join(publicDir, 'robots.txt'), robotsTxt, 'utf8');

  console.log(
    `Generated sitemap.xml (${allUrls.length} URLs) and robots.txt for ${siteUrl}`
  );
}

main().catch((err) => {
  console.error('Failed to generate SEO files:', err);
  process.exit(1);
});
