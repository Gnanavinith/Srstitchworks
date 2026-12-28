import { useEffect } from 'react';

function getSiteOrigin() {
  const configured = import.meta.env.VITE_SITE_URL;
  if (configured) return configured.replace(/\/+$/, '');
  if (typeof window !== 'undefined') return window.location.origin;
  return 'https://srstitchworks.in';
}

export function clampSeoText(text, maxLen) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

export function SEO({ title, description, canonicalPath = '', jsonLd = null, noIndex = false }) {
  const serializedJsonLd = jsonLd ? JSON.stringify(jsonLd) : '';

  useEffect(() => {
    if (title) {
      const fullTitle = title.includes('SR Stitch')
        ? title
        : `${title} | SR Stitch Works`;
      document.title = clampSeoText(fullTitle, 59);
    }

    if (description) {
      let meta = document.querySelector('meta[name="description"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', 'description');
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', clampSeoText(description, 154));
    }

    if (canonicalPath) {
      const href = `${getSiteOrigin()}${canonicalPath}`;
      let link = document.querySelector('link[rel="canonical"]');
      if (!link) {
        link = document.createElement('link');
        link.setAttribute('rel', 'canonical');
        document.head.appendChild(link);
      }
      link.setAttribute('href', href);
    }

    let robotsMeta = document.querySelector('meta[name="robots"][data-seo-robots="true"]');
    if (noIndex) {
      if (!robotsMeta) {
        robotsMeta = document.createElement('meta');
        robotsMeta.setAttribute('name', 'robots');
        robotsMeta.setAttribute('data-seo-robots', 'true');
        document.head.appendChild(robotsMeta);
      }
      robotsMeta.setAttribute('content', 'noindex, nofollow');
    } else if (robotsMeta) {
      robotsMeta.remove();
    }

    const existingScript = document.querySelector('script[data-seo-jsonld="true"]');
    if (serializedJsonLd) {
      const scriptEl = existingScript || document.createElement('script');
      scriptEl.setAttribute('type', 'application/ld+json');
      scriptEl.setAttribute('data-seo-jsonld', 'true');
      scriptEl.textContent = serializedJsonLd;
      if (!existingScript) {
        document.head.appendChild(scriptEl);
      }
    } else if (existingScript) {
      existingScript.remove();
    }

    return () => {
      const scriptToClean = document.querySelector('script[data-seo-jsonld="true"]');
      if (scriptToClean) scriptToClean.remove();
    };
  }, [title, description, canonicalPath, serializedJsonLd, noIndex]);

  return null;
}
