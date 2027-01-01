import test from 'node:test';
import assert from 'node:assert/strict';
import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { ensureAdminSeeded } from '../utils/seedAdmin.js';
import { createApp } from '../app.js';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import sharp from 'sharp';
import { convertImageBufferToWebp } from '../config/cloudinary.js';

function getTestMongoUri() {
  if (process.env.TEST_MONGODB_URI) return process.env.TEST_MONGODB_URI;
  const raw = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/sr_stitch_works_test';
  return raw.replace(/\/([^/?]+)(\?|$)/, '/$1_test$2');
}

let server;
let baseUrl;
let adminToken;
let createdCategoryId;
let createdProductId;
let dedupProductId;
let createdServiceId;
let createdEnquiryId;
let customerToken;
let createdCustomerEmail = `test.customer.${Date.now()}@example.com`;
let customerEnquiryId;
let fixtureCategoryNightiesId;
let fixtureCategoryDesignerId;

test.before(async () => {
  const conn = await connectDB(getTestMongoUri());
  assert.ok(conn.name.endsWith('_test'), `Refusing to run tests on non-test DB: ${conn.name}`);
  await Product.syncIndexes();
  await ensureAdminSeeded();

  // Ensure isolated test DB has baseline categories/products for filter & alias tests
  const nightiesCat = await Category.findOneAndUpdate(
    { slug: 'nighties' },
    { name: 'Nighties', slug: 'nighties', displayOrder: 4, isActive: true },
    { upsert: true, new: true }
  );
  const designerNightiesCat = await Category.findOneAndUpdate(
    { slug: 'designer-nighties' },
    { name: 'Designer Nighties', slug: 'designer-nighties', displayOrder: 6, isActive: true },
    { upsert: true, new: true }
  );
  fixtureCategoryNightiesId = nightiesCat._id;
  fixtureCategoryDesignerId = designerNightiesCat._id;

  const existingCount = await Product.countDocuments();
  if (existingCount < 8) {
    const seedFixtures = [
      {
        title: 'Fixture Saree Heritage',
        slug: 'fixture-saree-heritage',
        productCode: 'SR-SAR-901',
        category: nightiesCat._id,
        price: 2500,
        originalPrice: 3000,
        sizes: ['Free Size'],
        stockStatus: 'in_stock',
        stockQty: 5,
        isNewArrival: true,
        isActive: true,
      },
      {
        title: 'Fixture Nighty 4XL Sample',
        slug: 'fixture-nighty-4xl-sample',
        productCode: 'SR-NGT-901',
        category: nightiesCat._id,
        price: 690,
        originalPrice: 890,
        sizes: ['4XL'],
        stockStatus: 'low_stock',
        stockQty: 2,
        isNewArrival: true,
        isActive: true,
      },
      {
        title: 'Fixture Nighty XXL Alias',
        slug: 'fixture-nighty-xxl-alias',
        productCode: 'SR-NTY-902',
        category: nightiesCat._id,
        price: 550,
        sizes: ['XXL'],
        stockStatus: 'in_stock',
        stockQty: 4,
        isActive: true,
      },
      {
        title: 'Fixture Nighty XXXL Alias',
        slug: 'fixture-nighty-xxxl-alias',
        productCode: 'SR-NTY-903',
        category: nightiesCat._id,
        price: 580,
        sizes: ['XXXL'],
        stockStatus: 'in_stock',
        stockQty: 4,
        isActive: true,
      },
      {
        title: 'Fixture Cotton Tee (Special) [Test]',
        slug: 'fixture-cotton-special-test',
        productCode: 'SR-NTY-904',
        category: nightiesCat._id,
        price: 490,
        sizes: ['M', 'L'],
        stockStatus: 'out_of_stock',
        stockQty: 0,
        isActive: true,
      },
      {
        title: 'Fixture Item 6',
        slug: 'fixture-item-6',
        productCode: 'SR-NTY-905',
        category: nightiesCat._id,
        price: 500,
        sizes: ['L'],
        isActive: true,
      },
      {
        title: 'Fixture Item 7',
        slug: 'fixture-item-7',
        productCode: 'SR-NTY-906',
        category: nightiesCat._id,
        price: 510,
        sizes: ['XL'],
        isActive: true,
      },
      {
        title: 'Fixture Item 8',
        slug: 'fixture-item-8',
        productCode: 'SR-NTY-907',
        category: nightiesCat._id,
        price: 520,
        sizes: ['2XL'],
        isActive: true,
      },
    ];
    for (const item of seedFixtures) {
      await Product.findOneAndUpdate({ productCode: item.productCode }, item, {
        upsert: true,
        new: true,
      });
    }
  }

  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}/api`;
      resolve();
    });
  });
});

test.after(async () => {
  if (customerEnquiryId) {
    await fetch(`${baseUrl}/enquiries/${customerEnquiryId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    }).catch(() => {});
  }
  if (createdEnquiryId) {
    await fetch(`${baseUrl}/enquiries/${createdEnquiryId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    }).catch(() => {});
  }
  if (dedupProductId) {
    await fetch(`${baseUrl}/products/${dedupProductId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    }).catch(() => {});
  }
  if (createdProductId) {
    await fetch(`${baseUrl}/products/${createdProductId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    }).catch(() => {});
  }
  if (createdCategoryId) {
    await fetch(`${baseUrl}/categories/${createdCategoryId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    }).catch(() => {});
  }
  if (createdServiceId) {
    await fetch(`${baseUrl}/services/${createdServiceId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    }).catch(() => {});
  }

  await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
});

test('GET /api/health returns ok', async () => {
  const res = await fetch(`${baseUrl}/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, 'ok');
  assert.equal(body.shop, 'SR Stitch Works');
});

test('GET /api/products filters by category, size, search, and price', async () => {
  const resAll = await fetch(`${baseUrl}/products`);
  assert.equal(resAll.status, 200);
  const all = await resAll.json();
  assert.ok(all.products.length >= 8);

  const resNighties = await fetch(`${baseUrl}/products?category=nighties&size=4XL`);
  assert.equal(resNighties.status, 200);
  const nighties = await resNighties.json();
  assert.ok(nighties.products.length >= 1);
  assert.ok(nighties.products.every((p) => p.sizes.includes('4XL')));

  // 2XL/XXL and 3XL/XXXL alias filtering + escaped special regex search
  const res2xl = await fetch(`${baseUrl}/products?category=nighties&size=2XL`);
  assert.equal(res2xl.status, 200);
  const twoXlData = await res2xl.json();
  assert.ok(twoXlData.products.some((p) => p.sizes.includes('XXL')));
  assert.ok(twoXlData.products.some((p) => p.sizes.includes('2XL')));

  const res3xl = await fetch(`${baseUrl}/products?category=nighties&size=3XL`);
  assert.equal(res3xl.status, 200);
  const threeXlData = await res3xl.json();
  assert.ok(threeXlData.products.some((p) => p.sizes.includes('XXXL')));

  const resSpecialSearch = await fetch(`${baseUrl}/products?search=${encodeURIComponent('(Special) [Test]')}`);
  assert.equal(resSpecialSearch.status, 200);
  const specialData = await resSpecialSearch.json();
  assert.ok(specialData.products.some((p) => p.productCode === 'SR-NTY-904'));

  const resInStockOnly = await fetch(`${baseUrl}/products?excludeSamples=true&inStockOnly=true`);
  assert.equal(resInStockOnly.status, 200);
  const inStockData = await resInStockOnly.json();
  assert.ok(inStockData.products.every((p) => !p.isSample && p.stockStatus !== 'out_of_stock' && p.stockQty > 0));

  const resHomeSummary = await fetch(`${baseUrl}/products/home-summary`);
  assert.equal(resHomeSummary.status, 200);
  const homeSummary = await resHomeSummary.json();
  assert.equal(typeof homeSummary.minPrices, 'object');
  assert.equal(typeof homeSummary.counts, 'object');

  const resPrice = await fetch(`${baseUrl}/products?minPrice=2000&maxPrice=5000`);
  assert.equal(resPrice.status, 200);
  const priced = await resPrice.json();
  assert.ok(priced.products.every((p) => p.price >= 2000 && p.price <= 5000));
});

test('Admin routes reject unauthenticated access and login succeeds with seeded admin', async () => {
  const unauth = await fetch(`${baseUrl}/enquiries/stats`);
  assert.equal(unauth.status, 401);

  const badLogin = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: process.env.ADMIN_EMAIL,
      password: 'WrongPassword999',
    }),
  });
  assert.equal(badLogin.status, 401);

  const loginRes = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
    }),
  });
  assert.equal(loginRes.status, 200);
  const loginData = await loginRes.json();
  assert.ok(loginData.token);
  adminToken = loginData.token;
});

test('Admin CRUD works for categories, services, and products', async () => {
  const catRes = await fetch(`${baseUrl}/categories`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      name: 'Test Silk Dupattas',
      description: 'Temporary test category',
      displayOrder: 99,
    }),
  });
  assert.equal(catRes.status, 201);
  const catData = await catRes.json();
  createdCategoryId = catData.category._id;

  const prodRes = await fetch(`${baseUrl}/products`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      title: 'Test Embroidered Dupatta',
      productCode: 'SR-TST-999',
      category: createdCategoryId,
      price: 900,
      originalPrice: 1200,
      sizes: ['Free Size'],
      colours: ['Wine'],
      stitchingAvailable: true,
      stitchingCharge: 200,
      stitchingStyles: ['Tassel Finishing'],
    }),
  });
  assert.equal(prodRes.status, 201);
  const prodData = await prodRes.json();
  assert.equal(prodData.product.originalPrice, 1200);
  createdProductId = prodData.product._id;

  const badPriceRes = await fetch(`${baseUrl}/products`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      title: 'Invalid Discount Item',
      productCode: 'SR-TST-BAD',
      category: createdCategoryId,
      price: 900,
      originalPrice: 500,
    }),
  });
  assert.equal(badPriceRes.status, 400);

  const svcRes = await fetch(`${baseUrl}/services`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      name: 'Test Bridal Saree Pre-Pleating',
      description: 'Box folding and ironing',
      basePrice: 500,
      estimatedDays: '2 days',
    }),
  });
  assert.equal(svcRes.status, 201);
  const svcData = await svcRes.json();
  createdServiceId = svcData.service._id;
});

test('Enquiry submission validates input and recalculates price from DB', async () => {
  const invalidRes = await fetch(`${baseUrl}/enquiries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'tailoring',
      customerName: 'A',
      phone: '123',
    }),
  });
  assert.equal(invalidRes.status, 400);

  const enqRes = await fetch(`${baseUrl}/enquiries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'tailoring',
      customerName: 'Kavitha Raman',
      phone: '+91 98765 43210',
      tailoringServiceId: createdServiceId,
      quantity: 3,
      measurementMode: 'sample',
      notes: 'Need box fold for wedding',
      estimatedTotal: 1, // forged client value must be ignored
    }),
  });
  assert.equal(enqRes.status, 201);
  const enqData = await enqRes.json();
  createdEnquiryId = enqData.enquiry._id;
  assert.equal(enqData.enquiry.estimatedTotal, 1500);
  assert.equal(enqData.enquiry.status, 'New');

  const patchRes = await fetch(`${baseUrl}/enquiries/${createdEnquiryId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status: 'In Progress', adminNotes: 'Scheduled pickup' }),
  });
  assert.equal(patchRes.status, 200);
  const patched = await patchRes.json();
  assert.equal(patched.enquiry.status, 'In Progress');

  const overStockRes = await fetch(`${baseUrl}/enquiries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'cart',
      customerName: 'Kavitha Raman',
      phone: '+91 98765 43210',
      items: [{ productId: createdProductId, quantity: 11 }],
    }),
  });
  assert.equal(overStockRes.status, 400);
});

test('Customer register, login, recently added products, and enquiry messages work', async () => {
  const regRes = await fetch(`${baseUrl}/customer/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Priya Sundar',
      email: customerEmailSafe(),
      phone: '+91 98765 11122',
      password: 'Password123!',
    }),
  });
  assert.equal(regRes.status, 201);
  const regData = await regRes.json();
  assert.ok(regData.token);
  assert.ok(regData.unseenNewProductsCount >= 1);

  const loginRes = await fetch(`${baseUrl}/customer/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: customerEmailSafe(),
      password: 'Password123!',
    }),
  });
  assert.equal(loginRes.status, 200);
  const loginData = await loginRes.json();
  customerToken = loginData.token;

  const recentRes = await fetch(`${baseUrl}/customer/recent-products`, {
    headers: { Authorization: `Bearer ${customerToken}` },
  });
  assert.equal(recentRes.status, 200);
  const recentData = await recentRes.json();
  assert.ok(recentData.products.length >= 1);
  assert.equal(recentData.products[0].isNewForCustomer, true);

  const seenRes = await fetch(`${baseUrl}/customer/recent-products/seen`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${customerToken}` },
  });
  assert.equal(seenRes.status, 200);

  // Submit enquiry while logged in as customer
  const enqRes = await fetch(`${baseUrl}/enquiries`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${customerToken}`,
    },
    body: JSON.stringify({
      type: 'tailoring',
      customerName: 'Priya Sundar',
      phone: '+91 98765 11122',
      tailoringServiceId: createdServiceId,
      quantity: 2,
      measurementMode: 'sample',
      notes: 'Evening blouse stitching',
    }),
  });
  assert.equal(enqRes.status, 201);
  const enqData = await enqRes.json();
  customerEnquiryId = enqData.enquiry._id;

  // Customer adds a follow-up message
  const custMsgRes = await fetch(`${baseUrl}/customer/enquiries/${customerEnquiryId}/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${customerToken}`,
    },
    body: JSON.stringify({ text: 'Can I drop off my sample saree tomorrow morning?' }),
  });
  assert.equal(custMsgRes.status, 201);

  // Admin replies to the enquiry
  const adminMsgRes = await fetch(`${baseUrl}/enquiries/${customerEnquiryId}/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ text: 'Yes, please visit between 10 AM and 8 PM!' }),
  });
  assert.equal(adminMsgRes.status, 201);

  // Customer fetches stored enquiries with messages
  const listRes = await fetch(`${baseUrl}/customer/enquiries`, {
    headers: { Authorization: `Bearer ${customerToken}` },
  });
  assert.equal(listRes.status, 200);
  const listData = await listRes.json();
  const found = listData.enquiries.find((e) => e._id === customerEnquiryId);
  assert.ok(found);
  assert.equal(found.messages.length, 2);
});

function customerEmailSafe() {
  return createdCustomerEmail;
}

test('convertImageBufferToWebp converts JPEG buffers into valid WebP before Cloudinary upload', async () => {
  const sampleJpg = await sharp({
    create: { width: 120, height: 80, channels: 3, background: { r: 90, g: 26, b: 58 } },
  })
    .jpeg({ quality: 90 })
    .toBuffer();

  const webp = await convertImageBufferToWebp(sampleJpg);
  assert.equal(webp.subarray(0, 4).toString('ascii'), 'RIFF');
  assert.equal(webp.subarray(8, 12).toString('ascii'), 'WEBP');
});

test('Admin next-codes, filters, clientUploadKey deduplication, and code conflict work', async () => {
  const unauthCodes = await fetch(
    `${baseUrl}/products/admin/next-codes?category=${fixtureCategoryDesignerId}&count=2`
  );
  assert.equal(unauthCodes.status, 401);

  const codesRes = await fetch(
    `${baseUrl}/products/admin/next-codes?category=${fixtureCategoryDesignerId}&count=3`,
    { headers: { Authorization: `Bearer ${adminToken}` } }
  );
  assert.equal(codesRes.status, 200);
  const codesBody = await codesRes.json();
  assert.equal(codesBody.prefix, 'SR-DNT-');
  assert.equal(codesBody.codes.length, 3);
  assert.ok(codesBody.codes.every((c) => c.startsWith('SR-DNT-')));

  // Admin filter by category slug, size alias, stockStatus, pagination, and escaped search
  const adminFilterRes = await fetch(
    `${baseUrl}/products/admin?category=nighties&size=2XL&stockStatus=in_stock&sort=price_asc&page=1&limit=24`,
    { headers: { Authorization: `Bearer ${adminToken}` } }
  );
  assert.equal(adminFilterRes.status, 200);
  const adminFiltered = await adminFilterRes.json();
  assert.ok(adminFiltered.products.some((p) => p.productCode === 'SR-NTY-902'));
  assert.equal(typeof adminFiltered.totalPages, 'number');

  // clientUploadKey prevents duplicate product creation on retries
  const uploadKey = `test-upload-${Date.now()}`;
  const firstCreate = await fetch(`${baseUrl}/products`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      title: 'Dedup Guard Designer Nighty',
      productCode: codesBody.codes[0],
      category: String(fixtureCategoryDesignerId),
      price: 750,
      originalPrice: 950,
      sizes: ['5XL'],
      clientUploadKey: uploadKey,
    }),
  });
  assert.equal(firstCreate.status, 201);
  const firstBody = await firstCreate.json();
  dedupProductId = firstBody.product._id;

  const retryCreate = await fetch(`${baseUrl}/products`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      title: 'Dedup Guard Designer Nighty',
      productCode: codesBody.codes[0],
      category: String(fixtureCategoryDesignerId),
      price: 750,
      originalPrice: 950,
      sizes: ['5XL'],
      clientUploadKey: uploadKey,
    }),
  });
  assert.equal(retryCreate.status, 200);
  const retryBody = await retryCreate.json();
  assert.equal(retryBody.deduplicated, true);
  assert.equal(retryBody.product._id, dedupProductId);

  // Different clientUploadKey with colliding productCode returns 409
  const codeConflictRes = await fetch(`${baseUrl}/products`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      title: 'Another Designer Nighty',
      productCode: codesBody.codes[0],
      category: String(fixtureCategoryDesignerId),
      price: 790,
      sizes: ['5XL'],
      clientUploadKey: `${uploadKey}-other`,
    }),
  });
  assert.equal(codeConflictRes.status, 409);
});
