import mongoose from 'mongoose';

const enquiryItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    productCode: { type: String, required: true },
    title: { type: String, required: true },
    size: { type: String, default: '' },
    colour: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    stitchingAdded: { type: Boolean, default: false },
    stitchingStyle: { type: String, default: '' },
    stitchingCharge: { type: Number, default: 0, min: 0 },
    measurementMode: {
      type: String,
      enum: ['measurements', 'sample', 'none'],
      default: 'none',
    },
    measurements: { type: String, default: '' },
    stitchingNotes: { type: String, default: '' },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const enquiryMessageSchema = new mongoose.Schema(
  {
    sender: {
      type: String,
      enum: ['customer', 'admin'],
      required: true,
    },
    senderName: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const enquirySchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
    },
    type: {
      type: String,
      enum: ['tailoring', 'product', 'cart'],
      default: 'tailoring',
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 30,
    },
    tailoringService: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TailoringService',
    },
    serviceName: {
      type: String,
      trim: true,
      default: '',
    },
    quantity: {
      type: Number,
      min: 1,
      default: 1,
    },
    measurementMode: {
      type: String,
      enum: ['measurements', 'sample', 'none'],
      default: 'measurements',
    },
    measurements: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    neededByDate: {
      type: Date,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: '',
    },
    items: {
      type: [enquiryItemSchema],
      default: [],
    },
    estimatedTotal: {
      type: Number,
      min: 0,
      default: 0,
    },
    status: {
      type: String,
      enum: ['New', 'Contacted', 'In Progress', 'Completed'],
      default: 'New',
    },
    adminNotes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    messages: {
      type: [enquiryMessageSchema],
      default: [],
    },
  },
  { timestamps: true }
);

export const Enquiry = mongoose.model('Enquiry', enquirySchema);
