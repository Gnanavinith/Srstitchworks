import express from 'express';
import mongoose from 'mongoose';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { requireAdmin } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { categorySchema } from '../utils/validation.js';
import { ensureUniqueSlug } from '../utils/slugify.js';

const router = express.Router();

// GET /api/categories (public active)
router.get('/', async (_req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true })
      .sort({ displayOrder: 1, name: 1 })
      .lean();
    return res.json({ categories });
  } catch (err) {
    return next(err);
  }
});

// GET /api/categories/admin (all categories + product counts)
router.get('/admin', requireAdmin, async (_req, res, next) => {
  try {
    const [categories, counts] = await Promise.all([
      Category.find().sort({ displayOrder: 1, name: 1 }).lean(),
      Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
    ]);

    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
    const enriched = categories.map((cat) => ({
      ...cat,
      productCount: countMap.get(String(cat._id)) || 0,
    }));

    return res.json({ categories: enriched });
  } catch (err) {
    return next(err);
  }
});

// POST /api/categories
router.post('/', requireAdmin, validateBody(categorySchema), async (req, res, next) => {
  try {
    const data = req.validatedBody;
    const existingName = await Category.findOne({
      name: new RegExp(`^${data.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
    });
    if (existingName) {
      return res.status(409).json({ message: 'A category with this name already exists' });
    }

    const slug = await ensureUniqueSlug(Category, data.name);
    const category = await Category.create({ ...data, slug });
    return res.status(201).json({ category });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/categories/:id
router.put('/:id', requireAdmin, validateBody(categorySchema), async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid category ID' });
    }

    const data = req.validatedBody;
    const slug = await ensureUniqueSlug(Category, data.name, id);
    const category = await Category.findByIdAndUpdate(
      id,
      { ...data, slug },
      { new: true, runValidators: true }
    );

    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }
    return res.json({ category });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/categories/:id
router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid category ID' });
    }

    const linkedCount = await Product.countDocuments({ category: id });
    if (linkedCount > 0) {
      return res.status(409).json({
        message: `Cannot delete category while ${linkedCount} product(s) belong to it. Move or delete those products first.`,
      });
    }

    const deleted = await Category.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Category not found' });
    }
    return res.json({ message: 'Category deleted' });
  } catch (err) {
    return next(err);
  }
});

export default router;
