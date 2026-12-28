import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { v2 as cloudinary } from 'cloudinary';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_IMAGES_DIR = path.resolve(__dirname, '../../Client/public/images');
const SERVER_MAP_PATH = path.resolve(__dirname, '../config/seedImageUrls.json');
const CLIENT_MAP_PATH = path.resolve(__dirname, '../../Client/src/config/cloudinaryAssets.js');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

async function main() {
  const files = await fs.readdir(CLIENT_IMAGES_DIR);
  const imageFiles = files.filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f));

  const urlMap = {};
  for (const file of imageFiles) {
    const filePath = path.join(CLIENT_IMAGES_DIR, file);
    const publicIdBase = file.replace(/\.[^.]+$/, '');
    const result = await cloudinary.uploader.upload(filePath, {
      folder: 'sr-stitch-works/seed',
      public_id: publicIdBase,
      overwrite: true,
      resource_type: 'image',
      transformation: [{ quality: 'auto', fetch_format: 'auto' }],
    });
    urlMap[`/images/${file}`] = {
      url: result.secure_url,
      publicId: result.public_id,
    };
    console.log(`Uploaded ${file} -> ${result.secure_url}`);
  }

  await fs.writeFile(SERVER_MAP_PATH, JSON.stringify(urlMap, null, 2));
  const clientLines = [
    '// Auto-generated Cloudinary URLs for static boutique assets (fallback to local /images/ if missing)',
    `export const CLOUDINARY_ASSETS = ${JSON.stringify(
      Object.fromEntries(Object.entries(urlMap).map(([k, v]) => [k, v.url])),
      null,
      2
    )};`,
    '',
    'export function assetUrl(localPath) {',
    '  return CLOUDINARY_ASSETS[localPath] || localPath;',
    '}',
    '',
  ];
  await fs.writeFile(CLIENT_MAP_PATH, clientLines.join('\n'));
  console.log('Saved Cloudinary asset maps.');
}

main().catch((err) => {
  console.error('Cloudinary seed upload failed:', err);
  process.exit(1);
});
