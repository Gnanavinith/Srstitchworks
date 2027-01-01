import mongoose from 'mongoose';

const productImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, trim: true, default: '' },
    caption: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    productCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 40,
    },
    clientUploadKey: {
      type: String,
      trim: true,
      maxlength: 120,
      unique: true,
      sparse: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    fabricDetails: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    originalPrice: {
      type: Number,
      min: 0,
      default: 0,
    },
    images: {
      type: [productImageSchema],
      default: [],
    },
    sizes: {
      type: [String],
      default: ['Free Size'],
    },
    colours: {
      type: [String],
      default: [],
    },
    stockStatus: {
      type: String,
      enum: ['in_stock', 'low_stock', 'out_of_stock'],
      default: 'in_stock',
    },
    stockQty: {
      type: Number,
      min: 0,
      default: 10,
    },
    stitchingAvailable: {
      type: Boolean,
      default: false,
    },
    stitchingCharge: {
      type: Number,
      min: 0,
      default: 0,
    },
    stitchingStyles: {
      type: [String],
      default: [],
    },
    isNewArrival: {
      type: Boolean,
      default: false,
    },
    isSample: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

productSchema.index({ title: 'text', productCode: 'text', description: 'text' });

export const Product = mongoose.model('Product', productSchema);
