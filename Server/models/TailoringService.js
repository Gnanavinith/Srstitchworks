import mongoose from 'mongoose';

const tailoringServiceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 100,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 600,
      default: '',
    },
    basePrice: {
      type: Number,
      required: true,
      min: 0,
    },
    priceNote: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    estimatedDays: {
      type: String,
      trim: true,
      maxlength: 60,
      default: '5–7 days',
    },
    image: {
      type: String,
      trim: true,
      default: '',
    },
    sampleStyles: {
      type: [String],
      default: [],
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export const TailoringService = mongoose.model('TailoringService', tailoringServiceSchema);
