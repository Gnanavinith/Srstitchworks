import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectDB } from '../config/db.js';
import { ensureAdminSeeded } from '../utils/seedAdmin.js';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { TailoringService } from '../models/TailoringService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
let seedImageMap = {};
try {
  const rawMap = fs.readFileSync(path.resolve(__dirname, '../config/seedImageUrls.json'), 'utf8');
  seedImageMap = JSON.parse(rawMap);
} catch {
  seedImageMap = {};
}

function imgUrl(localPath) {
  return seedImageMap[localPath]?.url || localPath;
}

function imgObj(localPath, caption) {
  const mapped = seedImageMap[localPath];
  return {
    url: mapped?.url || localPath,
    publicId: mapped?.publicId || '',
    caption,
  };
}

const CATEGORIES = [
  {
    name: 'Sarees',
    slug: 'sarees',
    description: 'Handpicked silk, soft silk-cotton, and festive drapes curated in Coimbatore with optional blouse stitching.',
    image: imgUrl('/images/prod-saree-maroon.jpg'),
    displayOrder: 1,
    isActive: true,
  },
  {
    name: 'Chudithar Material',
    slug: 'chudithar-material',
    description: 'Breathable cotton, silk-cotton, and embroidered unstitched sets with dupatta — ready to tailor to your fit.',
    image: imgUrl('/images/prod-chudithar-mustard.jpg'),
    displayOrder: 2,
    isActive: true,
  },
  {
    name: 'Designer Blouse Material',
    slug: 'designer-blouse-material',
    description: 'Rich brocade, zari woven, and patterned blouse fabrics paired with custom boutique tailoring.',
    image: imgUrl('/images/prod-blouse-zari.jpg'),
    displayOrder: 3,
    isActive: true,
  },
  {
    name: 'Nighties',
    slug: 'nighties',
    description: 'Pure cotton everyday comfort including frog-model pleated nighties and extended 3XL, 4XL & 5XL sizes.',
    image: imgUrl('/images/prod-nighty-frog.jpg'),
    displayOrder: 4,
    isActive: true,
  },
  {
    name: 'Panties',
    slug: 'panties',
    description: 'Soft combed cotton everyday innerwear multipacks in gentle breathable fabrics.',
    image: imgUrl('/images/prod-panties-cotton.jpg'),
    displayOrder: 5,
    isActive: true,
  },
];

const SERVICES = [
  {
    name: 'Chudithar',
    slug: 'chudithar',
    description: 'Custom-fitted salwar kameez & chudithar stitching with lining options, pocket add-ons, and neat finishing.',
    basePrice: 650,
    priceNote: 'Starting from ₹650 (with lining ₹850)',
    estimatedDays: '5–7 days',
    image: imgUrl('/images/story-outfit.jpg'),
    sampleStyles: ['Straight Cut', 'A-Line Kurti', 'Anarkali', 'Patiala Set', 'Palazzo Suit'],
    displayOrder: 1,
    isActive: true,
  },
  {
    name: 'Blouse',
    slug: 'blouse',
    description: 'Classic daily-wear and silk saree blouses tailored for shoulder grip, comfortable armholes, and clean darts.',
    basePrice: 450,
    priceNote: 'Plain ₹450 · With cotton lining ₹650',
    estimatedDays: '4–6 days',
    image: imgUrl('/images/story-stitching.jpg'),
    sampleStyles: ['Classic Round Neck', 'Katori Cut', 'Princess Cut', 'Front Open', 'Back Hook'],
    displayOrder: 2,
    isActive: true,
  },
  {
    name: 'Pattern Blouse',
    slug: 'pattern-blouse',
    description: 'Boat neck, collar, elbow-sleeve, piping, and keyhole back patterns crafted to frame your saree border.',
    basePrice: 950,
    priceNote: 'Starting from ₹950',
    estimatedDays: '6–8 days',
    image: imgUrl('/images/prod-blouse-zari.jpg'),
    sampleStyles: ['Boat Neck', 'Keyhole Back', 'High Collar', 'Piping & Tassels', 'Potli Buttons'],
    displayOrder: 3,
    isActive: true,
  },
  {
    name: 'Designer Blouse',
    slug: 'designer-blouse',
    description: 'Bridal and festive designer blouses with padded cups, hand-finished borders, maggam/aari-ready cuts, and custom sleeves.',
    basePrice: 1450,
    priceNote: 'Starting from ₹1,450',
    estimatedDays: '7–10 days',
    image: imgUrl('/images/story-fabric.jpg'),
    sampleStyles: ['Bridal Padded Princess', 'Sweetheart Neck', 'Puff & Frill Sleeve', 'Deep Back Tie'],
    displayOrder: 4,
    isActive: true,
  },
  {
    name: 'School Uniforms',
    slug: 'school-uniforms',
    description: 'Durable, comfortable school pinafores, pleated skirts, shirts, and salwar uniforms stitched to school specifications.',
    basePrice: 550,
    priceNote: 'Starting from ₹550 per set',
    estimatedDays: '5–7 days',
    image: imgUrl('/images/hero-boutique.jpg'),
    sampleStyles: ['Pinafore & Shirt', 'Pleated Skirt Set', 'School Chudithar', 'House Uniform'],
    displayOrder: 5,
    isActive: true,
  },
  {
    name: 'Pattu Pavadai',
    slug: 'pattu-pavadai',
    description: 'Traditional silk skirt and tailored blouse sets for girls with soft cotton lining and growth-allowance pleats.',
    basePrice: 850,
    priceNote: 'Starting from ₹850 (depending on age & lining)',
    estimatedDays: '5–7 days',
    image: imgUrl('/images/prod-saree-maroon.jpg'),
    sampleStyles: ['Traditional Pleated Pavadai', 'Umbrella Cut', 'Frill Blouse Set', 'Festive Zari Border'],
    displayOrder: 6,
    isActive: true,
  },
];

async function runSeed() {
  await connectDB();
  const admin = await ensureAdminSeeded();
  console.log('Admin ready:', admin ? admin.email : 'not configured in env');

  const categoryMap = new Map();
  for (const cat of CATEGORIES) {
    const doc = await Category.findOneAndUpdate(
      { slug: cat.slug },
      cat,
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    categoryMap.set(cat.slug, doc._id);
  }
  console.log(`Seeded ${categoryMap.size} categories`);

  for (const svc of SERVICES) {
    await TailoringService.findOneAndUpdate(
      { slug: svc.slug },
      svc,
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }
  console.log(`Seeded ${SERVICES.length} tailoring services`);

  const SAMPLE_PRODUCTS = [
    {
      title: 'Kanchipuram Heritage Wine Silk Saree',
      slug: 'kanchipuram-heritage-wine-silk-saree',
      productCode: 'SR-SAR-101',
      category: categoryMap.get('sarees'),
      description:
        'Sample listing: Deep wine-maroon festive silk weave finished with an antique gold temple zari border and unstitched matching blouse piece. Optional custom blouse stitching available.',
      fabricDetails: 'Pure Silk Blend · 6.2m with unstitched blouse piece',
      price: 4250,
      originalPrice: 5200,
      images: [
        imgObj('/images/prod-saree-maroon.jpg', 'Draped wine silk saree with antique gold border'),
        imgObj('/images/story-fabric.jpg', 'Close-up of woven zari border texture'),
      ],
      sizes: ['Free Size'],
      colours: ['Deep Wine', 'Antique Gold'],
      stockStatus: 'in_stock',
      stockQty: 6,
      stitchingAvailable: true,
      stitchingCharge: 650,
      stitchingStyles: ['Lining Blouse', 'Princess Cut Blouse', 'Boat Neck Pattern', 'Saree Fall & Pico + Blouse'],
      isNewArrival: true,
      isSample: true,
      isActive: true,
    },
    {
      title: 'Coimbatore Emerald Silk-Cotton Saree',
      slug: 'coimbatore-emerald-silk-cotton-saree',
      productCode: 'SR-SAR-102',
      category: categoryMap.get('sarees'),
      description:
        'Sample listing: Lightweight emerald green silk-cotton saree woven for all-day temple and family occasions. Comes with a contrast gold-trimmed blouse piece.',
      fabricDetails: 'Coimbatore Silk Cotton · 6.2m',
      price: 2450,
      originalPrice: 2950,
      images: [
        imgObj('/images/prod-saree-emerald.jpg', 'Folded emerald silk-cotton saree with blouse fabric'),
      ],
      sizes: ['Free Size'],
      colours: ['Forest Green', 'Soft Gold'],
      stockStatus: 'in_stock',
      stockQty: 9,
      stitchingAvailable: true,
      stitchingCharge: 600,
      stitchingStyles: ['Lining Blouse', 'Classic Round Neck', 'Elbow Sleeve Pattern'],
      isNewArrival: true,
      isSample: true,
      isActive: true,
    },
    {
      title: 'Mustard Zari Thread-Work Chudithar Set',
      slug: 'mustard-zari-thread-work-chudithar-set',
      productCode: 'SR-CHU-201',
      category: categoryMap.get('chudithar-material'),
      description:
        'Sample listing: Unstitched 3-piece mustard chudithar material with gold yoke embroidery, soft bottom fabric, and sheer gold-bordered dupatta. Order unstitched or add custom boutique stitching.',
      fabricDetails: 'Chanderi Cotton-Silk Top · Cotton Bottom · Organza Dupatta',
      price: 1650,
      originalPrice: 2200,
      images: [
        imgObj('/images/prod-chudithar-mustard.jpg', 'Mustard unstitched top, bottom, and dupatta set'),
      ],
      sizes: ['Unstitched', 'S', 'M', 'L', 'XL', '2XL'],
      colours: ['Warm Mustard', 'Antique Gold'],
      stockStatus: 'in_stock',
      stockQty: 12,
      stitchingAvailable: true,
      stitchingCharge: 750,
      stitchingStyles: ['Straight Cut with Lining', 'A-Line Kurti Set', 'Anarkali Cut', 'Pant Style Salwar'],
      isNewArrival: true,
      isSample: true,
      isActive: true,
    },
    {
      title: 'Wine Floral Cotton-Silk Chudithar Material',
      slug: 'wine-floral-cotton-silk-chudithar-material',
      productCode: 'SR-CHU-202',
      category: categoryMap.get('chudithar-material'),
      description:
        'Sample listing: Signature SR maroon and blush floral unstitched chudithar set suited for office and festive wear. Add custom tailoring with your measurements or a sample garment.',
      fabricDetails: 'Pure Cotton-Silk · 2.5m Top, 2.2m Bottom, 2.25m Dupatta',
      price: 1480,
      originalPrice: 2050,
      images: [
        imgObj('/images/prod-chudithar-wine.jpg', 'Wine floral unstitched chudithar fabric set'),
        imgObj('/images/story-outfit.jpg', 'Example of finished tailored maroon silhouette'),
      ],
      sizes: ['Unstitched', 'M', 'L', 'XL', '2XL', '3XL'],
      colours: ['Wine Maroon', 'Blush Rose'],
      stockStatus: 'in_stock',
      stockQty: 8,
      stitchingAvailable: true,
      stitchingCharge: 750,
      stitchingStyles: ['Straight Cut with Lining', 'Churidar Bottom', 'Palazzo Bottom', 'Boat Neck Top'],
      isNewArrival: true,
      isSample: true,
      isActive: true,
    },
    {
      title: 'Antique Zari Wine Brocade Blouse Piece',
      slug: 'antique-zari-wine-brocade-blouse-piece',
      productCode: 'SR-BLS-301',
      category: categoryMap.get('designer-blouse-material'),
      description:
        'Sample listing: 1-metre rich wine brocade designer blouse material woven with antique gold motifs. Pairs effortlessly with plain Kanchipuram or silk-cotton sarees.',
      fabricDetails: 'Banarasi Brocade Silk · 1.0m cut',
      price: 680,
      originalPrice: 940,
      images: [
        imgObj('/images/prod-blouse-zari.jpg', 'Wine brocade fabric with antique gold zari weave'),
        imgObj('/images/story-stitching.jpg', 'Tailoring craft on maroon silk fabric'),
      ],
      sizes: ['1 Metre Cut'],
      colours: ['Wine Maroon', 'Gold'],
      stockStatus: 'in_stock',
      stockQty: 14,
      stitchingAvailable: true,
      stitchingCharge: 950,
      stitchingStyles: ['Pattern Boat Neck', 'Princess Cut Padded', 'Deep Back Keyhole', 'Elbow Sleeve'],
      isNewArrival: true,
      isSample: true,
      isActive: true,
    },
    {
      title: 'Pure Cotton Frog-Model Pleated Nighty',
      slug: 'pure-cotton-frog-model-pleated-nighty',
      productCode: 'SR-NGT-401',
      category: categoryMap.get('nighties'),
      description:
        'Sample listing: Breathable Coimbatore cotton frog-model nighty featuring a soft gathered front yoke, roomy pleats, and side pocket for warm South Indian nights.',
      fabricDetails: '100% Pure Combed Cotton · Pre-shrunk',
      price: 590,
      originalPrice: 720,
      images: [
        imgObj('/images/prod-nighty-frog.jpg', 'Maroon & cream block-print frog-model cotton nighty'),
      ],
      sizes: ['L', 'XL', '2XL', '3XL', '4XL'],
      colours: ['Maroon Print', 'Cream'],
      stockStatus: 'in_stock',
      stockQty: 18,
      stitchingAvailable: false,
      stitchingCharge: 0,
      stitchingStyles: [],
      isNewArrival: true,
      isSample: true,
      isActive: true,
    },
    {
      title: 'Plus-Size Dusty Rose Floral Cotton Nighty (3XL–5XL)',
      slug: 'plus-size-dusty-rose-floral-cotton-nighty',
      productCode: 'SR-NGT-402',
      category: categoryMap.get('nighties'),
      description:
        'Sample listing: Generously proportioned 3XL, 4XL, and 5XL full-length pure cotton nighty with soft piped neckline, relaxed armholes, and durable double-stitched seams.',
      fabricDetails: '100% Soft Spun Cotton · 56" length',
      price: 690,
      originalPrice: 930,
      images: [
        imgObj('/images/prod-nighty-plus.jpg', 'Relaxed fit dusty rose floral pure cotton nighty'),
      ],
      sizes: ['3XL', '4XL', '5XL'],
      colours: ['Dusty Rose', 'Ivory'],
      stockStatus: 'low_stock',
      stockQty: 5,
      stitchingAvailable: false,
      stitchingCharge: 0,
      stitchingStyles: [],
      isNewArrival: false,
      isSample: true,
      isActive: true,
    },
    {
      title: 'Everyday Soft Combed Cotton Panties (Pack of 3)',
      slug: 'everyday-soft-combed-cotton-panties-pack-3',
      productCode: 'SR-PNT-501',
      category: categoryMap.get('panties'),
      description:
        'Sample listing: Pack of 3 mid-rise everyday women’s panties in breathable combed cotton with gentle covered waistband elastic.',
      fabricDetails: '95% Combed Cotton, 5% Elastane',
      price: 390,
      originalPrice: 490,
      images: [
        imgObj('/images/prod-panties-cotton.jpg', 'Trio pack of combed cotton everyday panties in rose, cream, and wine'),
      ],
      sizes: ['M', 'L', 'XL', '2XL', '3XL'],
      colours: ['Assorted (Rose / Cream / Wine)'],
      stockStatus: 'in_stock',
      stockQty: 25,
      stitchingAvailable: false,
      stitchingCharge: 0,
      stitchingStyles: [],
      isNewArrival: false,
      isSample: true,
      isActive: true,
    },
  ];

  for (const prod of SAMPLE_PRODUCTS) {
    await Product.findOneAndUpdate(
      { productCode: prod.productCode },
      prod,
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }
  console.log(`Seeded ${SAMPLE_PRODUCTS.length} sample products`);
  process.exit(0);
}

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
