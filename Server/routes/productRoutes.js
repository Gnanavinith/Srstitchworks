import express from 'express';
import mongoose from 'mongoose';
import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { requireAdmin } from '../middleware/auth.js';
import { uploadImages } from '../middleware/upload.js';
import { validateBody } from '../middleware/validate.js';
import { productSchema } from '../utils/validation.js';
import { ensureUniqueSlug } from '../utils/slugify.js';
import { uploadBufferToCloudinary, deleteFromCloudinary } from '../config/cloudinary.js';
import { escapeRegex, generateNextProductCodes } from '../utils/productCode.js';

const router = express.Router();

const ADMIN_SORT_OPTIONS = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  price_asc: { price: 1, _id: 1 },
  price_desc: { price: -1, _id: -1 },
  code_asc: { productCode: 1, _id: 1 },
};

function buildSizeRegex(size) {
  const normalized = String(size || '').trim().toUpperCase();
  if (!normalized || normalized === 'ALL') return null;
  if (normalized === '2XL' || normalized === 'XXL') {
    return /^(?:2XL|XXL)$/i;
  }
  if (normalized === '3XL' || normalized === 'XXXL') {
    return /^(?:3XL|XXXL)$/i;
  }
  return new RegExp(`^${escapeRegex(String(size).trim())}$`, 'i');
}

async function resolveCategoryId(categoryParam) {
  if (!categoryParam || categoryParam === 'all') return { matched: true, id: null };
  if (mongoose.isValidObjectId(categoryParam)) {
    return { matched: true, id: categoryParam };
  }
  const catDoc = await Category.findOne({ slug: String(categoryParam).toLowerCase() })
    .select('_id')
    .lean();
  if (!catDoc) {
    return { matched: false, id: null };
  }
  return { matched: true, id: catDoc._id };
}

// GET /api/products (public filters: category, search, size, minPrice, maxPrice, newArrival, page, limit)
router.get('/', async (req, res, next) => {
  try {
    const {
      category,
      search,
      size,
      minPrice,
      maxPrice,
      newArrival,
      excludeSamples,
      inStockOnly,
      page = '1',
      limit = '24',
    } = req.query;

    const filter = { isActive: true };
    if (excludeSamples === 'true') {
      filter.isSample = { $ne: true };
    }
    if (inStockOnly === 'true') {
      filter.stockStatus = { $ne: 'out_of_stock' };
      filter.stockQty = { $gt: 0 };
    }

    if (category && category !== 'all') {
      const resolvedCat = await resolveCategoryId(category);
      if (!resolvedCat.matched) {
        return res.json({ products: [], total: 0, page: 1, totalPages: 1 });
      }
      filter.category = resolvedCat.id;
    }

    if (search && String(search).trim()) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [
        { title: rx },
        { productCode: rx },
        { description: rx },
        { fabricDetails: rx },
      ];
    }

    const sizeRegex = buildSizeRegex(size);
    if (sizeRegex) {
      filter.sizes = { $regex: sizeRegex };
    }

    if (minPrice !== undefined && minPrice !== '') {
      const min = Number(minPrice);
      if (!Number.isNaN(min)) {
        filter.price = { ...filter.price, $gte: min };
      }
    }

    if (maxPrice !== undefined && maxPrice !== '') {
      const max = Number(maxPrice);
      if (!Number.isNaN(max)) {
        filter.price = { ...filter.price, $lte: max };
      }
    }

    if (newArrival === 'true') {
      filter.isNewArrival = true;
    }

    const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(String(limit), 10) || 24));
    const skip = (pageNum - 1) * limitNum;

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate('category', 'name slug')
        .sort({ isNewArrival: -1, createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Product.countDocuments(filter),
    ]);

    return res.json({
      products,
      total,
      page: pageNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/products/home-summary (lightweight min non-sample in-stock prices per category)
router.get('/home-summary', async (_req, res, next) => {
  try {
    const [categories, grouped] = await Promise.all([
      Category.find({ isActive: true }).select('_id slug').lean(),
      Product.aggregate([
        {
          $match: {
            isActive: true,
            isSample: { $ne: true },
            stockStatus: { $ne: 'out_of_stock' },
            stockQty: { $gt: 0 },
          },
        },
        {
          $group: {
            _id: '$category',
            minPrice: { $min: '$price' },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const catSlugMap = new Map(categories.map((c) => [String(c._id), c.slug]));
    const minPrices = {};
    const counts = {};

    for (const row of grouped) {
      const slug = catSlugMap.get(String(row._id));
      if (!slug) continue;
      minPrices[slug] = row.minPrice;
      counts[slug] = row.count;
    }

    return res.json({ minPrices, counts });
  } catch (err) {
    return next(err);
  }
});

// GET /api/products/admin (admin list with category slug/id, size, stock, search, sort, pagination)
router.get('/admin', requireAdmin, async (req, res, next) => {
  try {
    const {
      search,
      category,
      size,
      stockStatus,
      sort = 'newest',
      page = '1',
      limit = '24',
    } = req.query;

    const filter = {};
    if (category && category !== 'all') {
      const resolvedCat = await resolveCategoryId(category);
      if (!resolvedCat.matched) {
        return res.json({ products: [], total: 0, page: 1, totalPages: 1 });
      }
      filter.category = resolvedCat.id;
    }

    const sizeRegex = buildSizeRegex(size);
    if (sizeRegex) {
      filter.sizes = { $regex: sizeRegex };
    }

    if (stockStatus && ['in_stock', 'low_stock', 'out_of_stock'].includes(String(stockStatus))) {
      filter.stockStatus = String(stockStatus);
    }

    if (search && String(search).trim()) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ title: rx }, { productCode: rx }];
    }

    const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(String(limit), 10) || 24));
    const skip = (pageNum - 1) * limitNum;
    const sortSpec = ADMIN_SORT_OPTIONS[String(sort)] || ADMIN_SORT_OPTIONS.newest;

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate('category', 'name slug')
        .sort(sortSpec)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Product.countDocuments(filter),
    ]);

    return res.json({
      products,
      total,
      page: pageNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/products/admin/next-codes?category=<idOrSlug>&count=1..25
router.get('/admin/next-codes', requireAdmin, async (req, res, next) => {
  try {
    const categoryParam = String(req.query.category || '').trim();
    if (!categoryParam) {
      return res.status(400).json({ message: 'Category parameter is required' });
    }
    const requestedCount = parseInt(String(req.query.count || '1'), 10);
    if (Number.isNaN(requestedCount) || requestedCount < 1 || requestedCount > 25) {
      return res.status(400).json({ message: 'count must be between 1 and 25' });
    }

    const result = await generateNextProductCodes(categoryParam, requestedCount);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

const UPLOAD_FOLDERS = new Set(['products', 'categories', 'services']);

// POST /api/products/upload (Cloudinary multi-image upload, max 5 files, 5MB each)
router.post(
  '/upload',
  requireAdmin,
  uploadImages.array('images', 5),
  async (req, res, next) => {
    try {
      const files = req.files || [];
      if (!files.length) {
        return res.status(400).json({ message: 'Please select at least one image file to upload' });
      }

      const requestedFolder = String(req.query.folder || 'products').toLowerCase();
      const folderSuffix = UPLOAD_FOLDERS.has(requestedFolder) ? requestedFolder : 'products';

      const uploaded = await Promise.all(
        files.map((file) =>
          uploadBufferToCloudinary(file.buffer, `sr-stitch-works/${folderSuffix}`)
        )
      );

      return res.status(201).json({ images: uploaded });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/products/:idOrSlug
router.get('/:idOrSlug', async (req, res, next) => {
  try {
    const { idOrSlug } = req.params;
    const query = mongoose.isValidObjectId(idOrSlug)
      ? { _id: idOrSlug }
      : { slug: idOrSlug.toLowerCase() };

    const product = await Product.findOne(query).populate('category', 'name slug').lean();
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    return res.json({ product });
  } catch (err) {
    return next(err);
  }
});

// POST /api/products
router.post('/', requireAdmin, validateBody(productSchema), async (req, res, next) => {
  try {
    const data = req.validatedBody;
    if (!mongoose.isValidObjectId(data.category)) {
      return res.status(400).json({ message: 'Valid category ID is required' });
    }
    const categoryExists = await Category.findById(data.category).select('_id');
    if (!categoryExists) {
      return res.status(400).json({ message: 'Selected category does not exist' });
    }

    const code = data.productCode.toUpperCase();

    if (data.clientUploadKey) {
      const existingByUploadKey = await Product.findOne({ clientUploadKey: data.clientUploadKey })
        .populate('category', 'name slug');
      if (existingByUploadKey) {
        return res.status(200).json({ product: existingByUploadKey, deduplicated: true });
      }
    }

    const duplicateCode = await Product.findOne({ productCode: code }).select('_id');
    if (duplicateCode) {
      return res.status(409).json({
        message: `Product code ${code} already exists`,
        code: 'DUPLICATE_PRODUCT_CODE',
      });
    }

    const slug = await ensureUniqueSlug(Product, data.title);
    const payloadToCreate = {
      ...data,
      productCode: code,
      slug,
    };
    if (!payloadToCreate.clientUploadKey) {
      delete payloadToCreate.clientUploadKey;
    }

    let product;
    try {
      product = await Product.create(payloadToCreate);
    } catch (createErr) {
      if (createErr?.code === 11000) {
        if (createErr.keyPattern?.clientUploadKey && data.clientUploadKey) {
          const existing = await Product.findOne({ clientUploadKey: data.clientUploadKey })
            .populate('category', 'name slug');
          if (existing) {
            return res.status(200).json({ product: existing, deduplicated: true });
          }
        }
        return res.status(409).json({
          message: `Product code ${code} already exists`,
          code: 'DUPLICATE_PRODUCT_CODE',
        });
      }
      throw createErr;
    }

    const populated = await product.populate('category', 'name slug');
    return res.status(201).json({ product: populated });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/products/:id
router.put('/:id', requireAdmin, validateBody(productSchema), async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid product ID' });
    }

    const data = req.validatedBody;
    if (!mongoose.isValidObjectId(data.category)) {
      return res.status(400).json({ message: 'Valid category ID is required' });
    }
    const categoryExists = await Category.findById(data.category).select('_id');
    if (!categoryExists) {
      return res.status(400).json({ message: 'Selected category does not exist' });
    }

    const code = data.productCode.toUpperCase();
    const duplicateCode = await Product.findOne({
      productCode: code,
      _id: { $ne: id },
    }).select('_id');
    if (duplicateCode) {
      return res.status(409).json({ message: `Product code ${code} is already in use` });
    }

    const slug = await ensureUniqueSlug(Product, data.title, id);
    const product = await Product.findByIdAndUpdate(
      id,
      { ...data, productCode: code, slug },
      { new: true, runValidators: true }
    ).populate('category', 'name slug');

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    return res.json({ product });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/products/:id
router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid product ID' });
    }

    const product = await Product.findByIdAndDelete(id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Best-effort cleanup on Cloudinary only if no other product references the same publicId
    if (Array.isArray(product.images)) {
      const publicIds = [...new Set(product.images.map((img) => img.publicId).filter(Boolean))];
      await Promise.allSettled(
        publicIds.map(async (publicId) => {
          const stillInUse = await Product.exists({
            _id: { $ne: product._id },
            'images.publicId': publicId,
          });
          if (!stillInUse) {
            await deleteFromCloudinary(publicId);
          }
        })
      );
    }

    return res.json({ message: 'Product deleted' });
  } catch (err) {
    return next(err);
  }
});

export default router;
