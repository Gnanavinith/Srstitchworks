import fs from 'node:fs/promises';
import path from 'node:path';
import { createVercelSeoHandler } from '../Client/src/config/seoHtml.js';

async function getTemplateHtml() {
  try {
    const mod = await import('./_template.mjs');
    if (mod?.BUILT_INDEX_HTML) return mod.BUILT_INDEX_HTML;
  } catch {
    // Fallback to reading built or source index.html
  }

  const candidates = [
    path.resolve(process.cwd(), 'Client', 'dist', 'index.html'),
    path.resolve(process.cwd(), 'dist', 'index.html'),
    path.resolve(process.cwd(), 'Client', 'index.html'),
  ];
  for (const filePath of candidates) {
    try {
      return await fs.readFile(filePath, 'utf8');
    } catch {
      // Try next candidate
    }
  }
  return '';
}

export default createVercelSeoHandler({ getTemplateHtml });
