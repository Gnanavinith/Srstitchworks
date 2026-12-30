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

const router = express.Router();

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
      page = '1',
      limit = '24',
    } = req.query;

    const filter = { isActive: true };

    if (category && category !== 'all') {
      if (mongoose.isValidObjectId(category)) {
        filter.category = category;
      } else {
        const catDoc = await Category.findOne({ slug: String(category).toLowerCase() }).select('_id');
        if (!catDoc) {
          return res.json({ products: [], total: 0, page: 1, totalPages: 1 });
        }
        filter.category = catDoc._id;
      }
    }

    if (search && String(search).trim()) {
      const escaped = String(search)
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const rx = new RegExp(escaped, 'i');
      filter.$or = [
        { title: rx },
        { productCode: rx },
        { description: rx },
        { fabricDetails: rx },
      ];
    }

    if (size && size !== 'all') {
      const escapedSize = String(size)
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.sizes = { $regex: new RegExp(`^${escapedSize}$`, 'i') };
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

// GET /api/products/admin (admin list including inactive)
router.get('/admin', requireAdmin, async (req, res, next) => {
  try {
    const { search, category } = req.query;
    const filter = {};
    if (category && category !== 'all' && mongoose.isValidObjectId(category)) {
      filter.category = category;
    }
    if (search && String(search).trim()) {
      const escaped = String(search)
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const rx = new RegExp(escaped, 'i');
      filter.$or = [{ title: rx }, { productCode: rx }];
    }

    const products = await Product.find(filter)
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .lean();
    return res.json({ products });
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
    const duplicateCode = await Product.findOne({ productCode: code }).select('_id');
    if (duplicateCode) {
      return res.status(409).json({ message: `Product code ${code} already exists` });
    }

    const slug = await ensureUniqueSlug(Product, data.title);
    const product = await Product.create({
      ...data,
      productCode: code,
      slug,
    });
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

    // Best-effort cleanup on Cloudinary if images have publicIds
    if (Array.isArray(product.images)) {
      await Promise.allSettled(
        product.images
          .filter((img) => img.publicId)
          .map((img) => deleteFromCloudinary(img.publicId))
      );
    }

    return res.json({ message: 'Product deleted' });
  } catch (err) {
    return next(err);
  }
});

export default router;
