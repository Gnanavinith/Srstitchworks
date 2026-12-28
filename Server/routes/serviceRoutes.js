import express from 'express';
import mongoose from 'mongoose';
import { TailoringService } from '../models/TailoringService.js';
import { requireAdmin } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { serviceSchema } from '../utils/validation.js';
import { ensureUniqueSlug } from '../utils/slugify.js';

const router = express.Router();

// GET /api/services (public active)
router.get('/', async (_req, res, next) => {
  try {
    const services = await TailoringService.find({ isActive: true })
      .sort({ displayOrder: 1, name: 1 })
      .lean();
    return res.json({ services });
  } catch (err) {
    return next(err);
  }
});

// GET /api/services/admin (all services)
router.get('/admin', requireAdmin, async (_req, res, next) => {
  try {
    const services = await TailoringService.find()
      .sort({ displayOrder: 1, name: 1 })
      .lean();
    return res.json({ services });
  } catch (err) {
    return next(err);
  }
});

// POST /api/services
router.post('/', requireAdmin, validateBody(serviceSchema), async (req, res, next) => {
  try {
    const data = req.validatedBody;
    const existing = await TailoringService.findOne({
      name: new RegExp(`^${data.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
    });
    if (existing) {
      return res.status(409).json({ message: 'A tailoring service with this name already exists' });
    }

    const slug = await ensureUniqueSlug(TailoringService, data.name);
    const service = await TailoringService.create({ ...data, slug });
    return res.status(201).json({ service });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/services/:id
router.put('/:id', requireAdmin, validateBody(serviceSchema), async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid service ID' });
    }

    const data = req.validatedBody;
    const slug = await ensureUniqueSlug(TailoringService, data.name, id);
    const service = await TailoringService.findByIdAndUpdate(
      id,
      { ...data, slug },
      { new: true, runValidators: true }
    );

    if (!service) {
      return res.status(404).json({ message: 'Tailoring service not found' });
    }
    return res.json({ service });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/services/:id
router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid service ID' });
    }

    const deleted = await TailoringService.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Tailoring service not found' });
    }
    return res.json({ message: 'Tailoring service deleted' });
  } catch (err) {
    return next(err);
  }
});

export default router;
