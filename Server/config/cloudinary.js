import { v2 as cloudinary } from 'cloudinary';
import sharp from 'sharp';

/**
 * Convert an incoming image buffer (JPG, PNG, AVIF, WebP) to an optimized WebP buffer
 * before uploading to Cloudinary.
 */
export async function convertImageBufferToWebp(buffer) {
  try {
    return await sharp(buffer)
      .rotate()
      .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    const err = new Error('Invalid or unsupported image file. Please upload a valid JPG, PNG, WebP, or AVIF image.');
    err.statusCode = 400;
    throw err;
  }
}

export function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

export function initCloudinary() {
  if (isCloudinaryConfigured()) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
  }
}

export async function uploadBufferToCloudinary(buffer, folder = 'sr-stitch-works/products') {
  initCloudinary();
  if (!isCloudinaryConfigured()) {
    const err = new Error(
      'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in Server/.env.'
    );
    err.statusCode = 503;
    throw err;
  }

  const webpBuffer = await convertImageBufferToWebp(buffer);

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        format: 'webp',
        transformation: [{ quality: 'auto' }],
      },
      (error, result) => {
        if (error) return reject(error);
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );
    stream.end(webpBuffer);
  });
}

export async function deleteFromCloudinary(publicId) {
  if (!publicId || !isCloudinaryConfigured()) return;
  initCloudinary();
  await cloudinary.uploader.destroy(publicId);
}
