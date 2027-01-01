import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectDB } from '../config/db.js';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKUP_DIR = path.resolve(__dirname, '../backups');

const FROCK_NIGHTY_CODES = [
  'SR-FRN-001',
  'SR-FRN-002',
  'SR-FRN-003',
  'SR-FRN-004',
  'SR-FRN-005',
  'SR-FRN-006',
];

const DESIGNER_NIGHTY_CODES = [
  'SR-NTY-053',
  'SR-NTY-054',
  'SR-NTY-055',
  'SR-NTY-056',
  'SR-NTY-057',
  'SR-NTY-058',
  'SR-NTY-059',
  'SR-NTY-060',
  'SR-NTY-061',
  'SR-NTY-062',
];

const NEW_CATEGORY_SLUGS = ['frock-nighties', 'designer-nighties'];

function parseArgs(argv) {
  const args = new Set(argv);
  const rollbackIdx = argv.indexOf('--rollback');
  const rollbackFile = rollbackIdx >= 0 ? argv[rollbackIdx + 1] : '';
  return {
    apply: args.has('--apply'),
    dryRun: args.has('--dry-run') || (!args.has('--apply') && !rollbackFile),
    rollbackFile,
  };
}

async function writeBackup(categories, products) {
  await fs.mkdir(BACKUP_DIR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(BACKUP_DIR, `pre-nighty-split-${stamp}.json`);
  const payload = {
    createdAt: new Date().toISOString(),
    counts: {
      categories: categories.length,
      products: products.length,
    },
    categories,
    products,
  };
  await fs.writeFile(backupPath, JSON.stringify(payload, null, 2), 'utf8');
  return backupPath;
}

async function auditDuplicates(products) {
  const dupCodes = await Product.aggregate([
    { $group: { _id: '$productCode', count: { $sum: 1 }, titles: { $push: '$title' } } },
    { $match: { count: { $gt: 1 } } },
  ]);
  const dupSlugs = await Product.aggregate([
    { $group: { _id: '$slug', count: { $sum: 1 }, codes: { $push: '$productCode' } } },
    { $match: { count: { $gt: 1 } } },
  ]);
  const dupUploadKeys = await Product.aggregate([
    { $match: { clientUploadKey: { $exists: true, $ne: null, $ne: '' } } },
    { $group: { _id: '$clientUploadKey', count: { $sum: 1 }, codes: { $push: '$productCode' } } },
    { $match: { count: { $gt: 1 } } },
  ]);
  const indexes = await Product.collection.indexes();

  return {
    totalProducts: products.length,
    dupCodes,
    dupSlugs,
    dupUploadKeys,
    indexes: indexes.map((idx) => ({
      name: idx.name,
      key: idx.key,
      unique: Boolean(idx.unique),
      sparse: Boolean(idx.sparse),
    })),
  };
}

async function runMigrationOrDryRun({ apply }) {
  const conn = await connectDB();
  try {
    const [categories, products] = await Promise.all([
      Category.find({}).sort({ displayOrder: 1, name: 1 }).lean(),
      Product.find({}).populate('category', 'name slug').sort({ productCode: 1 }).lean(),
    ]);

    const backupPath = await writeBackup(categories, products);
    const audit = await auditDuplicates(products);
    const sampleProducts = products.filter((p) => Boolean(p.isSample));

    const frockTargets = products.filter((p) => FROCK_NIGHTY_CODES.includes(p.productCode));
    const designerTargets = products.filter((p) => DESIGNER_NIGHTY_CODES.includes(p.productCode));

    console.log('=== BACKUP CREATED ===');
    console.log(backupPath);

    console.log('\n=== DUPLICATE & INDEX AUDIT ===');
    console.log(`Total products: ${audit.totalProducts}`);
    console.log(`Duplicate productCodes: ${audit.dupCodes.length}`);
    console.log(`Duplicate slugs: ${audit.dupSlugs.length}`);
    console.log(`Duplicate clientUploadKeys: ${audit.dupUploadKeys.length}`);
    console.log('Existing indexes:', JSON.stringify(audit.indexes));

    console.log(`\n=== ALL isSample PRODUCTS (${sampleProducts.length}) — UNTOUCHED ===`);
    for (const s of sampleProducts) {
      console.log(`- ${s.productCode} | cat=${s.category?.slug || 'none'} | slug=${s.slug} | ${s.title}`);
    }

    console.log('\n=== MIGRATION PLAN ===');
    console.log(`Mode: ${apply ? 'APPLY (WRITING CHANGES)' : 'DRY RUN (NO DB WRITES)'}`);
    console.log('New categories to ensure:');
    console.log('  1. Frock Nighties (slug: frock-nighties)');
    console.log('  2. Designer Nighties (slug: designer-nighties)');

    console.log(`\nProducts to move -> Frock Nighties (${frockTargets.length}):`);
    for (const p of frockTargets) {
      console.log(`  - ${p.productCode} | ${p.category?.slug} -> frock-nighties | ${p.title}`);
    }

    console.log(`\nProducts to move -> Designer Nighties (${designerTargets.length}):`);
    for (const p of designerTargets) {
      console.log(`  - ${p.productCode} | ${p.category?.slug} -> designer-nighties | ${p.title}`);
    }

    const sample401 = products.find((p) => p.productCode === 'SR-NGT-401');
    if (sample401) {
      console.log(
        `\nConfirmed kept in ${sample401.category?.slug}: ${sample401.productCode} (${sample401.title})`
      );
    }

    if (audit.dupCodes.length > 0 || audit.dupSlugs.length > 0 || audit.dupUploadKeys.length > 0) {
      throw new Error('Duplicate product data detected! Resolve duplicates before applying migration.');
    }

    if (!apply) {
      console.log('\nDry run complete. Re-run with --apply to commit changes.');
      return;
    }

    const existingSlugs = new Set(categories.map((c) => c.slug));
    const frockImage = frockTargets[0]?.images?.[0]?.url || '/images/prod-nighty-frog.jpg';
    const designerImage = designerTargets[0]?.images?.[0]?.url || '/images/prod-nighty-plus.jpg';

    const frockCat = existingSlugs.has('frock-nighties')
      ? await Category.findOne({ slug: 'frock-nighties' })
      : await Category.create({
          name: 'Frock Nighties',
          slug: 'frock-nighties',
          description: 'Front-pleated frock-model cotton nighties crafted for cool everyday comfort.',
          image: frockImage,
          displayOrder: 5,
          isActive: true,
        });

    const designerCat = existingSlugs.has('designer-nighties')
      ? await Category.findOne({ slug: 'designer-nighties' })
      : await Category.create({
          name: 'Designer Nighties',
          slug: 'designer-nighties',
          description: 'Embroidered yoke, floral patch, and motif cotton nighties in extended comfort sizes.',
          image: designerImage,
          displayOrder: 6,
          isActive: true,
        });

    const frockRes = await Product.updateMany(
      { productCode: { $in: FROCK_NIGHTY_CODES } },
      { $set: { category: frockCat._id } }
    );
    const designerRes = await Product.updateMany(
      { productCode: { $in: DESIGNER_NIGHTY_CODES } },
      { $set: { category: designerCat._id } }
    );

    console.log('\n=== MIGRATION APPLIED ===');
    console.log(`Frock Nighties (${frockCat._id}): matched=${frockRes.matchedCount}, modified=${frockRes.modifiedCount}`);
    console.log(`Designer Nighties (${designerCat._id}): matched=${designerRes.matchedCount}, modified=${designerRes.modifiedCount}`);
    console.log(`Rollback command: node scripts/migrateNightiesCategories.js --rollback "${backupPath}"`);
  } finally {
    await conn.close();
  }
}

async function runRollback(rollbackPath) {
  const resolved = path.isAbsolute(rollbackPath)
    ? rollbackPath
    : path.resolve(process.cwd(), rollbackPath);
  const raw = await fs.readFile(resolved, 'utf8');
  const backup = JSON.parse(raw);

  const conn = await connectDB();
  try {
    const preExistingSlugs = new Set((backup.categories || []).map((c) => c.slug));
    let restoredCount = 0;

    for (const prod of backup.products || []) {
      const origCatId = typeof prod.category === 'object' ? prod.category?._id : prod.category;
      if (!origCatId) continue;
      const res = await Product.updateOne(
        { _id: prod._id, category: { $ne: origCatId } },
        { $set: { category: origCatId } }
      );
      if (res.modifiedCount > 0) restoredCount++;
    }

    console.log(`Restored original categories on ${restoredCount} product(s).`);

    for (const slug of NEW_CATEGORY_SLUGS) {
      if (preExistingSlugs.has(slug)) {
        console.log(`Keeping pre-existing category "${slug}" (existed in backup).`);
        continue;
      }
      const cat = await Category.findOne({ slug });
      if (!cat) continue;

      const remainingProducts = await Product.countDocuments({ category: cat._id });
      if (remainingProducts > 0) {
        console.log(
          `SKIPPED deleting category "${slug}" (${cat._id}): ${remainingProducts} product(s) still reference it.`
        );
      } else {
        await Category.deleteOne({ _id: cat._id });
        console.log(`Deleted empty migrated category "${slug}" (${cat._id}).`);
      }
    }
  } finally {
    await conn.close();
  }
}

const { apply, rollbackFile } = parseArgs(process.argv.slice(2));
if (rollbackFile) {
  await runRollback(rollbackFile);
} else {
  await runMigrationOrDryRun({ apply });
}
