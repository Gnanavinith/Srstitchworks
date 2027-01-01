import mongoose from 'mongoose';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';

const CATEGORY_CODE_PREFIXES = {
  sarees: 'SR-SAR-',
  'chudithar-material': 'SR-CHU-',
  'designer-blouse-material': 'SR-BLS-',
  nighties: 'SR-NTY-',
  'frock-nighties': 'SR-FRN-',
  'designer-nighties': 'SR-DNT-',
  panties: 'SR-PAN-',
};

/**
 * Resolve the product code prefix for a category slug.
 */
export function getCodePrefixForSlug(slug = '') {
  const normalized = String(slug || '').trim().toLowerCase();
  if (CATEGORY_CODE_PREFIXES[normalized]) {
    return CATEGORY_CODE_PREFIXES[normalized];
  }
  const letters = normalized.replace(/[^a-z0-9]/g, '').slice(0, 3).toUpperCase().padEnd(3, 'X');
  return `SR-${letters}-`;
}

/**
 * Escape arbitrary user input before using inside RegExp.
 */
export function escapeRegex(value) {
  return String(value || '')
    .trim()
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Generate the next N unique product codes for a category (by ObjectId or slug),
 * scanning existing DB codes so new codes never collide.
 */
export async function generateNextProductCodes(categoryIdOrSlug, count = 1) {
  const safeCount = Math.min(25, Math.max(1, Number(count) || 1));

  const category = mongoose.isValidObjectId(categoryIdOrSlug)
    ? await Category.findById(categoryIdOrSlug).select('slug name').lean()
    : await Category.findOne({ slug: String(categoryIdOrSlug || '').toLowerCase() })
        .select('slug name')
        .lean();

  if (!category) {
    const err = new Error('Selected category does not exist');
    err.statusCode = 400;
    throw err;
  }

  const prefix = getCodePrefixForSlug(category.slug);
  const existingProducts = await Product.find({}).select('productCode').lean();
  const existingCodes = new Set(
    existingProducts.map((p) => String(p.productCode || '').toUpperCase())
  );

  const prefixRegex = new RegExp(`^${escapeRegex(prefix)}(\\d+)$`, 'i');
  let maxNumber = 0;
  let padWidth = 0;

  for (const code of existingCodes) {
    const match = code.match(prefixRegex);
    if (!match) continue;
    const num = Number.parseInt(match[1], 10);
    if (Number.isFinite(num) && num > maxNumber) {
      maxNumber = num;
    }
    if (match[1].length > padWidth) {
      padWidth = match[1].length;
    }
  }

  const width = Math.max(3, padWidth || 3);
  const codes = [];
  let cursor = maxNumber + 1;

  while (codes.length < safeCount) {
    const candidate = `${prefix}${String(cursor).padStart(width, '0')}`;
    if (!existingCodes.has(candidate)) {
      codes.push(candidate);
      existingCodes.add(candidate);
    }
    cursor += 1;
  }

  return {
    category,
    prefix,
    codes,
  };
}
