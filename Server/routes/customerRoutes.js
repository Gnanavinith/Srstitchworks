import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { Customer } from '../models/Customer.js';
import { Product } from '../models/Product.js';
import { Enquiry } from '../models/Enquiry.js';
import { requireCustomer } from '../middleware/auth.js';
import { customerAuthLimiter, messageLimiter } from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validate.js';
import {
  customerRegisterSchema,
  customerLoginSchema,
  enquiryMessageSchema,
} from '../utils/validation.js';
import { notifyAdminCustomerMessage } from '../config/mailer.js';

const router = express.Router();

function signCustomerToken(customer) {
  return jwt.sign(
    { id: customer._id, role: 'customer', email: customer.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '14d' }
  );
}

function serializeCustomer(customer) {
  return {
    id: customer._id,
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
    role: customer.role,
    lastSeenProductsAt: customer.lastSeenProductsAt,
  };
}

// POST /api/customer/register
router.post(
  '/register',
  customerAuthLimiter,
  validateBody(customerRegisterSchema),
  async (req, res, next) => {
    try {
      const { name, email, phone, password } = req.validatedBody;
      const normalizedEmail = email.toLowerCase();

      const existing = await Customer.findOne({ email: normalizedEmail }).select('_id');
      if (existing) {
        return res.status(409).json({ message: 'An account with this email already exists' });
      }

      const passwordHash = await bcrypt.hash(password, 12);
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const customer = await Customer.create({
        name,
        email: normalizedEmail,
        phone,
        passwordHash,
        lastSeenProductsAt: sevenDaysAgo,
      });

      const unseenNewProductsCount = await Product.countDocuments({
        isActive: true,
        createdAt: { $gt: customer.lastSeenProductsAt },
      });

      const token = signCustomerToken(customer);
      return res.status(201).json({
        token,
        customer: serializeCustomer(customer),
        unseenNewProductsCount,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// POST /api/customer/login
router.post(
  '/login',
  customerAuthLimiter,
  validateBody(customerLoginSchema),
  async (req, res, next) => {
    try {
      const { email, password } = req.validatedBody;
      const customer = await Customer.findOne({ email: email.toLowerCase() });

      if (!customer || !(await customer.comparePassword(password))) {
        return res.status(401).json({ message: 'Invalid email or password' });
      }

      const unseenNewProductsCount = await Product.countDocuments({
        isActive: true,
        createdAt: { $gt: customer.lastSeenProductsAt || new Date(0) },
      });

      const token = signCustomerToken(customer);
      return res.json({
        token,
        customer: serializeCustomer(customer),
        unseenNewProductsCount,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/customer/me
router.get('/me', requireCustomer, async (req, res, next) => {
  try {
    const unseenNewProductsCount = await Product.countDocuments({
      isActive: true,
      createdAt: { $gt: req.customer.lastSeenProductsAt || new Date(0) },
    });

    return res.json({
      customer: serializeCustomer(req.customer),
      unseenNewProductsCount,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/customer/recent-products
router.get('/recent-products', requireCustomer, async (req, res, next) => {
  try {
    const lastSeen = req.customer.lastSeenProductsAt || new Date(0);
    const products = await Product.find({ isActive: true })
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .limit(12)
      .lean();

    const enriched = products.map((p) => ({
      ...p,
      isNewForCustomer: new Date(p.createdAt) > new Date(lastSeen),
    }));

    return res.json({ products: enriched });
  } catch (err) {
    return next(err);
  }
});

// POST /api/customer/recent-products/seen
router.post('/recent-products/seen', requireCustomer, async (req, res, next) => {
  try {
    const now = new Date();
    await Customer.findByIdAndUpdate(req.customer._id, { lastSeenProductsAt: now });
    return res.json({ lastSeenProductsAt: now, unseenNewProductsCount: 0 });
  } catch (err) {
    return next(err);
  }
});

// GET /api/customer/enquiries
router.get('/enquiries', requireCustomer, async (req, res, next) => {
  try {
    const enquiries = await Enquiry.find({ customer: req.customer._id })
      .populate('tailoringService', 'name basePrice')
      .sort({ createdAt: -1 })
      .lean();

    return res.json({ enquiries });
  } catch (err) {
    return next(err);
  }
});

// POST /api/customer/enquiries/:id/messages
router.post(
  '/enquiries/:id/messages',
  requireCustomer,
  messageLimiter,
  validateBody(enquiryMessageSchema),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ message: 'Invalid enquiry ID' });
      }

      const enquiry = await Enquiry.findOne({ _id: id, customer: req.customer._id });
      if (!enquiry) {
        return res.status(404).json({ message: 'Enquiry not found' });
      }

      enquiry.messages.push({
        sender: 'customer',
        senderName: req.customer.name,
        text: req.validatedBody.text,
      });
      await enquiry.save();

      void notifyAdminCustomerMessage(enquiry, req.validatedBody.text, req.customer.name);

      return res.status(201).json({ enquiry });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
