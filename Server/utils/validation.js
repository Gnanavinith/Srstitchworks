import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, 'Category name is required').max(80),
  description: z.string().trim().max(400).optional().default(''),
  image: z.string().trim().max(500).optional().default(''),
  displayOrder: z.coerce.number().int().min(0).max(999).optional().default(0),
  isActive: z.boolean().optional().default(true),
});

const imageEntrySchema = z.object({
  url: z.string().trim().min(1).max(1000),
  publicId: z.string().trim().max(300).optional().default(''),
  caption: z.string().trim().max(200).optional().default(''),
});

export const productSchema = z
  .object({
    title: z.string().trim().min(2, 'Product title is required').max(140),
    productCode: z.string().trim().min(2, 'Product code is required').max(40),
    clientUploadKey: z
      .preprocess(
        (v) => (typeof v === 'string' && v.trim() ? v.trim() : undefined),
        z.string().max(120).optional()
      ),
    category: z.string().trim().min(1, 'Category is required'),
    description: z.string().trim().max(2000).optional().default(''),
    fabricDetails: z.string().trim().max(300).optional().default(''),
    price: z.coerce.number().min(0, 'Price cannot be negative').max(500000),
    originalPrice: z
      .preprocess(
        (v) => (v === '' || v === null || v === undefined ? 0 : v),
        z.coerce.number().min(0, 'Original price cannot be negative').max(500000)
      )
      .optional()
      .default(0),
    images: z.array(imageEntrySchema).max(10).optional().default([]),
    sizes: z.array(z.string().trim().min(1).max(40)).max(20).optional().default(['Free Size']),
    colours: z.array(z.string().trim().min(1).max(40)).max(20).optional().default([]),
    stockStatus: z.enum(['in_stock', 'low_stock', 'out_of_stock']).optional().default('in_stock'),
    stockQty: z.coerce.number().int().min(0).max(10000).optional().default(10),
    stitchingAvailable: z.boolean().optional().default(false),
    stitchingCharge: z.coerce.number().min(0).max(100000).optional().default(0),
    stitchingStyles: z.array(z.string().trim().min(1).max(80)).max(20).optional().default([]),
    isNewArrival: z.boolean().optional().default(false),
    isSample: z.boolean().optional().default(false),
    isActive: z.boolean().optional().default(true),
  })
  .refine((data) => !data.originalPrice || data.originalPrice >= data.price, {
    message: 'Original price must be greater than or equal to discount/selling price',
    path: ['originalPrice'],
  });

export const serviceSchema = z.object({
  name: z.string().trim().min(2, 'Service name is required').max(100),
  description: z.string().trim().max(600).optional().default(''),
  basePrice: z.coerce.number().min(0, 'Price cannot be negative').max(100000),
  priceNote: z.string().trim().max(120).optional().default(''),
  estimatedDays: z.string().trim().max(60).optional().default('5–7 days'),
  image: z.string().trim().max(500).optional().default(''),
  sampleStyles: z.array(z.string().trim().min(1).max(80)).max(20).optional().default([]),
  displayOrder: z.coerce.number().int().min(0).max(999).optional().default(0),
  isActive: z.boolean().optional().default(true),
});

const enquiryCartItemInputSchema = z.object({
  productId: z.string().trim().min(1),
  size: z.string().trim().max(40).optional().default(''),
  colour: z.string().trim().max(40).optional().default(''),
  quantity: z.coerce.number().int().min(1).max(50),
  stitchingAdded: z.boolean().optional().default(false),
  stitchingStyle: z.string().trim().max(80).optional().default(''),
  measurementMode: z.enum(['measurements', 'sample', 'none']).optional().default('none'),
  measurements: z.string().trim().max(600).optional().default(''),
  stitchingNotes: z.string().trim().max(600).optional().default(''),
});

export const enquirySchema = z.object({
  type: z.enum(['tailoring', 'product', 'cart']).optional().default('tailoring'),
  customerName: z.string().trim().min(2, 'Please enter your name').max(120),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d][\d\s-]{7,18}$/, 'Please enter a valid phone or WhatsApp number'),
  tailoringServiceId: z.string().trim().optional(),
  quantity: z.coerce.number().int().min(1).max(100).optional().default(1),
  measurementMode: z.enum(['measurements', 'sample', 'none']).optional().default('measurements'),
  measurements: z.string().trim().max(1000).optional().default(''),
  neededByDate: z.string().trim().optional().default(''),
  notes: z.string().trim().max(1500).optional().default(''),
  items: z.array(enquiryCartItemInputSchema).max(30).optional().default([]),
});

export const enquiryStatusSchema = z.object({
  status: z.enum(['New', 'Contacted', 'In Progress', 'Completed']),
  adminNotes: z.string().trim().max(1000).optional(),
});

export const customerRegisterSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your full name').max(100),
  email: z.string().trim().email('Enter a valid email address'),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d][\d\s-]{7,18}$/, 'Please enter a valid phone or WhatsApp number'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
});

export const customerLoginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const enquiryMessageSchema = z.object({
  text: z.string().trim().min(1, 'Message cannot be empty').max(1000),
});
