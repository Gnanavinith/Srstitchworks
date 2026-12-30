// Auto-generated Cloudinary URLs for static boutique assets (fallback to local /images/ if missing)
export const CLOUDINARY_ASSETS = {
  "/images/hero-blouse.jpg": "https://res.cloudinary.com/pmp8dxrb/image/upload/v1798462526/sr-stitch-works/seed/hero-blouse.jpg",
  "/images/hero-boutique.jpg": "https://res.cloudinary.com/pmp8dxrb/image/upload/v1798436098/sr-stitch-works/seed/hero-boutique.jpg",
  "/images/hero-chudithar.jpg": "https://res.cloudinary.com/pmp8dxrb/image/upload/v1798462541/sr-stitch-works/seed/hero-chudithar.jpg",
  "/images/hero-nighties.jpg": "https://res.cloudinary.com/pmp8dxrb/image/upload/v1798462546/sr-stitch-works/seed/hero-nighties.jpg",
  "/images/hero-sarees.jpg": "https://res.cloudinary.com/pmp8dxrb/image/upload/v1798462548/sr-stitch-works/seed/hero-sarees.jpg",
  "/images/prod-blouse-zari.jpg": "https://res.cloudinary.com/pmp8dxrb/image/upload/v1798436100/sr-stitch-works/seed/prod-blouse-zari.jpg",
  "/images/prod-chudithar-mustard.jpg": "https://res.cloudinary.com/pmp8dxrb/image/upload/v1798436101/sr-stitch-works/seed/prod-chudithar-mustard.jpg",
  "/images/prod-chudithar-wine.jpg": "https://res.cloudinary.com/pmp8dxrb/image/upload/v1798436103/sr-stitch-works/seed/prod-chudithar-wine.jpg",
  "/images/prod-nighty-frog.jpg": "https://res.cloudinary.com/pmp8dxrb/image/upload/v1798436106/sr-stitch-works/seed/prod-nighty-frog.jpg",
  "/images/prod-nighty-plus.jpg": "https://res.cloudinary.com/pmp8dxrb/image/upload/v1798436108/sr-stitch-works/seed/prod-nighty-plus.jpg",
  "/images/prod-panties-cotton.jpg": "https://res.cloudinary.com/pmp8dxrb/image/upload/v1798462578/sr-stitch-works/seed/prod-panties-cotton.jpg",
  "/images/prod-saree-emerald.jpg": "https://res.cloudinary.com/pmp8dxrb/image/upload/v1798436111/sr-stitch-works/seed/prod-saree-emerald.jpg",
  "/images/prod-saree-maroon.jpg": "https://res.cloudinary.com/pmp8dxrb/image/upload/v1798436114/sr-stitch-works/seed/prod-saree-maroon.jpg",
  "/images/story-fabric.jpg": "https://res.cloudinary.com/pmp8dxrb/image/upload/v1798436118/sr-stitch-works/seed/story-fabric.jpg",
  "/images/story-outfit.jpg": "https://res.cloudinary.com/pmp8dxrb/image/upload/v1798436121/sr-stitch-works/seed/story-outfit.jpg",
  "/images/story-stitching.jpg": "https://res.cloudinary.com/pmp8dxrb/image/upload/v1798436126/sr-stitch-works/seed/story-stitching.jpg"
};

export function assetUrl(localPath) {
  return CLOUDINARY_ASSETS[localPath] || localPath;
}

/**
 * Add responsive Cloudinary delivery transformations (auto format, auto quality, max width)
 * so product grids load fast and evenly on mobile connections.
 */
export function optimizeCloudinaryUrl(url, width = 640) {
  if (!url || typeof url !== 'string') return url;
  if (!url.includes('res.cloudinary.com') || !url.includes('/image/upload/')) {
    return url;
  }
  const [prefix, rest] = url.split('/image/upload/');
  if (!rest || rest.startsWith('f_') || rest.startsWith('w_') || rest.startsWith('q_')) {
    return url;
  }
  return `${prefix}/image/upload/f_auto,q_auto,w_${width},c_limit/${rest}`;
}
