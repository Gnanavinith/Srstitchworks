import express from 'express';
import mongoose from 'mongoose';
import { Enquiry } from '../models/Enquiry.js';
import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { TailoringService } from '../models/TailoringService.js';
import { requireAdmin, optionalCustomer } from '../middleware/auth.js';
import { enquiryLimiter, messageLimiter } from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validate.js';
import { enquirySchema, enquiryStatusSchema, enquiryMessageSchema } from '../utils/validation.js';
import { notifyAdminNewEnquiry, notifyCustomerAdminReply } from '../config/mailer.js';

const router = express.Router();

// POST /api/enquiries (public, optional logged-in customer, rate-limited, server-side price recalculation)
router.post('/', optionalCustomer, enquiryLimiter, validateBody(enquirySchema), async (req, res, next) => {
  try {
    const data = req.validatedBody;
    let estimatedTotal = 0;
    let serviceDoc = null;
    const verifiedItems = [];

    if (data.type === 'tailoring') {
      if (!data.tailoringServiceId || !mongoose.isValidObjectId(data.tailoringServiceId)) {
        return res.status(400).json({ message: 'Please choose a valid tailoring service' });
      }
      serviceDoc = await TailoringService.findById(data.tailoringServiceId).lean();
      if (!serviceDoc || !serviceDoc.isActive) {
        return res.status(400).json({ message: 'Selected tailoring service is unavailable' });
      }

      // Recalculate estimated price strictly from DB
      estimatedTotal = serviceDoc.basePrice * data.quantity;
    } else {
      if (!data.items || data.items.length === 0) {
        return res.status(400).json({ message: 'Please include at least one product' });
      }

      const productIds = data.items.map((item) => item.productId);
      if (productIds.some((id) => !mongoose.isValidObjectId(id))) {
        return res.status(400).json({ message: 'Invalid product ID in enquiry items' });
      }

      const products = await Product.find({ _id: { $in: productIds } }).lean();
      const productMap = new Map(products.map((p) => [String(p._id), p]));
      const requestedTotals = new Map();

      for (const item of data.items) {
        const dbProduct = productMap.get(item.productId);
        if (!dbProduct) {
          return res.status(400).json({ message: 'One or more products could not be found' });
        }

        if (dbProduct.stockStatus === 'out_of_stock' || Number(dbProduct.stockQty) <= 0) {
          return res.status(400).json({ message: `${dbProduct.title} is currently out of stock` });
        }

        const nextRequested = (requestedTotals.get(item.productId) || 0) + item.quantity;
        if (dbProduct.stockQty > 0 && nextRequested > dbProduct.stockQty) {
          return res.status(400).json({
            message: `Only ${dbProduct.stockQty} unit(s) available in stock for ${dbProduct.title}`,
          });
        }
        requestedTotals.set(item.productId, nextRequested);

        const canStitch = Boolean(dbProduct.stitchingAvailable);
        const stitchingAdded = Boolean(item.stitchingAdded && canStitch);
        const stitchingCharge = stitchingAdded ? Number(dbProduct.stitchingCharge || 0) : 0;
        const unitPrice = Number(dbProduct.price || 0);
        const lineTotal = (unitPrice + stitchingCharge) * item.quantity;

        verifiedItems.push({
          product: dbProduct._id,
          productCode: dbProduct.productCode,
          title: dbProduct.title,
          size: item.size || '',
          colour: item.colour || '',
          quantity: item.quantity,
          unitPrice,
          stitchingAdded,
          stitchingStyle: stitchingAdded ? item.stitchingStyle || '' : '',
          stitchingCharge,
          measurementMode: stitchingAdded ? item.measurementMode || 'measurements' : 'none',
          measurements: stitchingAdded ? item.measurements || '' : '',
          stitchingNotes: stitchingAdded ? item.stitchingNotes || '' : '',
          lineTotal,
        });

        estimatedTotal += lineTotal;
      }
    }

    let parsedNeededDate;
    if (data.neededByDate) {
      const candidate = new Date(data.neededByDate);
      if (Number.isNaN(candidate.getTime())) {
        return res.status(400).json({ message: 'Needed-by date is invalid' });
      }
      parsedNeededDate = candidate;
    }

    const enquiry = await Enquiry.create({
      customer: req.customer?._id,
      type: data.type,
      customerName: data.customerName,
      phone: data.phone,
      tailoringService: serviceDoc?._id,
      serviceName: serviceDoc?.name || '',
      quantity: data.quantity,
      measurementMode: data.measurementMode,
      measurements: data.measurements,
      neededByDate: parsedNeededDate,
      notes: data.notes,
      items: verifiedItems,
      estimatedTotal,
      status: 'New',
    });

    void notifyAdminNewEnquiry(enquiry);

    return res.status(201).json({ enquiry });
  } catch (err) {
    return next(err);
  }
});

// GET /api/enquiries/stats (admin dashboard summary)
router.get('/stats', requireAdmin, async (_req, res, next) => {
  try {
    const [
      productCount,
      activeProductCount,
      categoryCount,
      serviceCount,
      totalEnquiries,
      newEnquiries,
      statusCounts,
      recentNewEnquiries,
    ] = await Promise.all([
      Product.countDocuments(),
      Product.countDocuments({ isActive: true }),
      Category.countDocuments({ isActive: true }),
      TailoringService.countDocuments({ isActive: true }),
      Enquiry.countDocuments(),
      Enquiry.countDocuments({ status: 'New' }),
      Enquiry.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Enquiry.find({ status: 'New' }).sort({ createdAt: -1 }).limit(5).lean(),
    ]);

    return res.json({
      stats: {
        productCount,
        activeProductCount,
        categoryCount,
        serviceCount,
        totalEnquiries,
        newEnquiries,
        statusBreakdown: Object.fromEntries(statusCounts.map((s) => [s._id, s.count])),
      },
      recentNewEnquiries,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/enquiries (admin list + filter)
router.get('/', requireAdmin, async (req, res, next) => {
  try {
    const { status, type, search } = req.query;
    const filter = {};

    if (status && status !== 'all') {
      filter.status = status;
    }
    if (type && type !== 'all') {
      filter.type = type;
    }
    if (search && String(search).trim()) {
      const escaped = String(search)
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const rx = new RegExp(escaped, 'i');
      filter.$or = [
        { customerName: rx },
        { phone: rx },
        { serviceName: rx },
        { notes: rx },
      ];
    }

    const enquiries = await Enquiry.find(filter)
      .populate('tailoringService', 'name basePrice')
      .sort({ createdAt: -1 })
      .lean();

    return res.json({ enquiries });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/enquiries/:id/status (admin update status)
router.patch('/:id/status', requireAdmin, validateBody(enquiryStatusSchema), async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid enquiry ID' });
    }

    const update = { status: req.validatedBody.status };
    if (req.validatedBody.adminNotes !== undefined) {
      update.adminNotes = req.validatedBody.adminNotes;
    }

    const enquiry = await Enquiry.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    }).lean();

    if (!enquiry) {
      return res.status(404).json({ message: 'Enquiry not found' });
    }
    return res.json({ enquiry });
  } catch (err) {
    return next(err);
  }
});

// POST /api/enquiries/:id/messages (admin reply to customer enquiry)
router.post(
  '/:id/messages',
  requireAdmin,
  messageLimiter,
  validateBody(enquiryMessageSchema),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ message: 'Invalid enquiry ID' });
      }

      const enquiry = await Enquiry.findById(id).populate('customer', 'email name');
      if (!enquiry) {
        return res.status(404).json({ message: 'Enquiry not found' });
      }

      enquiry.messages.push({
        sender: 'admin',
        senderName: req.admin.name || 'SR Stitch Works',
        text: req.validatedBody.text,
      });
      await enquiry.save();

      if (enquiry.customer?.email) {
        void notifyCustomerAdminReply(
          enquiry.customer.email,
          enquiry.customer.name,
          enquiry,
          req.validatedBody.text
        );
      }

      return res.status(201).json({ enquiry });
    } catch (err) {
      return next(err);
    }
  }
);

// DELETE /api/enquiries/:id
router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid enquiry ID' });
    }

    const deleted = await Enquiry.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Enquiry not found' });
    }
    return res.json({ message: 'Enquiry deleted' });
  } catch (err) {
    return next(err);
  }
});

export default router;
