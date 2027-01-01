# SR Stitch Works — Coimbatore Women’s Boutique & Custom Tailoring

Mobile-first e-commerce storefront and tailoring enquiry web application for **SR Stitch Works** (Coimbatore, Tamil Nadu, India), built with **React (Vite) + Tailwind CSS v4 + React Router** and **Node.js + Express + MongoDB (Mongoose)**, with **JWT + bcrypt** admin authentication and **Cloudinary** image uploads.

Orders and custom tailoring confirmations happen directly on WhatsApp (`+91 95147 21664` / `wa.me/919514721664`) with **no online payment**.

---

## Folder Structure

```text
SrStitchEcommerce/
├── Client/                         # React (Vite) + Tailwind CSS v4 + React Router
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── .env.example
│   ├── public/images/              # Boutique & sample product photography
│   └── src/
│       ├── index.css               # Design system tokens & components (wine, gold, cream)
│       ├── config/business.js      # Single WhatsApp & Google Maps business config
│       ├── lib/api.js              # API client & admin token helper
│       ├── context/
│       │   ├── AuthContext.jsx     # Admin JWT session state
│       │   └── CartContext.jsx     # localStorage cart + WhatsApp order builder
│       ├── components/
│       │   ├── Layout.jsx          # Header, sticky mobile CTA, floating WhatsApp, footer
│       │   ├── ProductCard.jsx     # Lazy-loaded product card
│       │   ├── SEO.jsx             # Per-route document title & meta description
│       │   └── Skeletons.jsx       # Loading placeholders
│       └── pages/
│           ├── HomePage.jsx        # Hero, categories, new arrivals, craft story, services
│           ├── ShopPage.jsx        # Search, category, size & price filters
│           ├── ProductPage.jsx     # Gallery, variants, stitching add-on, WhatsApp/Cart
│           ├── TailoringPage.jsx   # Tailoring services + DB-saved enquiry + WhatsApp
│           ├── CartPage.jsx        # localStorage cart + URL-encoded WhatsApp order
│           ├── ContactPage.jsx     # Phone, WhatsApp, Google Map link, hours placeholder
│           └── admin/
│               ├── AdminLoginPage.jsx
│               ├── AdminLayout.jsx
│               ├── AdminDashboardPage.jsx
│               ├── AdminProductsPage.jsx
│               ├── AdminCatalogPage.jsx
│               └── AdminEnquiriesPage.jsx
└── Server/                         # Node.js + Express + Mongoose API
    ├── app.js                      # Express app factory (security, CORS, routes, errors)
    ├── server.js                   # DB connection, admin seeding, HTTP server start
    ├── package.json
    ├── .env.example
    ├── config/
    │   ├── business.js             # Central server business config
    │   ├── db.js                   # MongoDB connection
    │   └── cloudinary.js           # Cloudinary upload/destroy helpers
    ├── middleware/
    │   ├── auth.js                 # JWT Bearer verification (requireAdmin)
    │   ├── rateLimit.js            # Rate limiters on login & enquiry submission
    │   ├── upload.js               # Multer memoryStorage (max 5 files, 5MB, image MIME filter)
    │   └── validate.js             # Zod request body validation middleware
    ├── models/
    │   ├── Admin.js
    │   ├── Category.js
    │   ├── Product.js
    │   ├── TailoringService.js
    │   └── Enquiry.js
    ├── routes/
    │   ├── authRoutes.js
    │   ├── categoryRoutes.js
    │   ├── productRoutes.js
    │   ├── serviceRoutes.js
    │   └── enquiryRoutes.js
    ├── utils/
    │   ├── slugify.js
    │   ├── seedAdmin.js
    │   └── validation.js
    ├── scripts/seed.js             # Seeds admin, 5 categories, 6 services, 8 sample products
    └── tests/api.test.js           # Automated API integration tests
```

---

## Data Models (Mongoose)

1. **`Admin`**: `name`, `email` (unique), `passwordHash` (bcrypt), `role` (`'admin'`). Seeded from environment variables — no public signup route.
2. **`Category`**: `name`, `slug`, `description`, `image`, `displayOrder`, `isActive`.
3. **`Product`**: `title`, `slug`, `productCode` (unique uppercase), `category` (ref `Category`), `description`, `fabricDetails`, `price`, `images` (`[{ url, publicId, caption }]`), `sizes`, `colours`, `stockStatus` (`in_stock` / `low_stock` / `out_of_stock`), `stockQty`, `stitchingAvailable`, `stitchingCharge`, `stitchingStyles`, `isNewArrival`, `isSample`, `isActive`.
4. **`TailoringService`**: `name`, `slug`, `description`, `basePrice`, `priceNote`, `estimatedDays`, `image`, `sampleStyles`, `displayOrder`, `isActive`.
5. **`Enquiry`**: `type` (`tailoring` | `product` | `cart`), `customerName`, `phone`, `tailoringService` (ref `TailoringService`), `serviceName`, `quantity`, `measurementMode` (`measurements` | `sample` | `none`), `measurements`, `neededByDate`, `notes`, `items` (verified line items), `estimatedTotal` (always recalculated server-side from MongoDB), `status` (`New` | `Contacted` | `In Progress` | `Completed`), `adminNotes`.

---

## API Routes

### Public & Customer Routes
- `GET /api/health` — API health check
- `GET /api/categories` — Active categories
- `GET /api/products` — Active products with `?category=&search=&size=&minPrice=&maxPrice=&newArrival=&page=&limit=`
- `GET /api/products/:idOrSlug` — Single product detail
- `GET /api/services` — Active tailoring services
- `POST /api/enquiries` — Submit tailoring/product/cart enquiry (optional customer JWT, rate-limited, Zod-validated, prices recalculated from DB)
- `POST /api/customer/register`, `POST /api/customer/login`, `GET /api/customer/me` — Customer sign-up, login & profile
- `GET /api/customer/recent-products`, `POST /api/customer/recent-products/seen` — Recently added products feed & seen marker
- `GET /api/customer/enquiries`, `POST /api/customer/enquiries/:id/messages` — Customer stored enquiries & message thread with store

### Admin Routes (JWT Protected)
- `POST /api/auth/login` — Rate-limited admin login (no public signup)
- `GET /api/auth/me` — Verify active admin session
- `GET /api/enquiries/stats` — Dashboard counts & recent `New` enquiries
- `GET /api/enquiries` — List & filter enquiries (`?status=&type=&search=`)
- `PATCH /api/enquiries/:id/status` — Update enquiry status & notes
- `DELETE /api/enquiries/:id` — Delete enquiry
- `GET /api/products/admin`, `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id`
- `POST /api/products/upload` — Multi-image Cloudinary upload (max 5 files, 5 MB each, JPG/PNG/WebP/AVIF)
- `GET /api/categories/admin`, `POST /api/categories`, `PUT /api/categories/:id`, `DELETE /api/categories/:id`
- `GET /api/services/admin`, `POST /api/services`, `PUT /api/services/:id`, `DELETE /api/services/:id`

---

## Local Setup

### Prerequisites
- Node.js 20+
- MongoDB running locally (`mongodb://127.0.0.1:27017/sr_stitch_works`) or a MongoDB Atlas URI
- Cloudinary account (required only when uploading new images from `/admin/products`)

### 1. Backend (`/Server`)
```bash
cd Server
cp .env.example .env
# Edit Server/.env with your MONGODB_URI, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD, and Cloudinary keys
npm install
npm run seed        # Seeds admin, 5 categories, 6 tailoring services, and 8 sample products
npm run dev         # Starts API on http://localhost:5000
```

Run backend API tests:
```bash
cd Server
npm test
```

### 2. Frontend (`/Client`)
```bash
cd Client
cp .env.example .env
npm install
npm run dev         # Starts Vite dev server on http://localhost:5173
```

---

## Deployment (Backend on Render + Frontend on Vercel)

### 1. Database (MongoDB Atlas)
1. Create a free MongoDB Atlas cluster and database user.
2. Under **Network Access**, allow access from anywhere (`0.0.0.0/0`) so Render's dynamic IPs can connect.
3. Copy your connection string (`mongodb+srv://...`).

### 2. Backend on Render (`/Server`)
A root [render.yaml](render.yaml) Blueprint is included for one-click setup, or configure a **Web Service** manually:
- **Root Directory**: `Server`
- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Health Check Path**: `/api/health`
- **Environment Variables**:
  - `NODE_ENV=production`
  - `MONGODB_URI` — your MongoDB Atlas URI
  - `JWT_SECRET` — strong random 32+ char secret
  - `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`
  - `CLIENT_URL` — your Vercel URL (e.g. `https://srstitchworks.in`, comma-separate preview domains if needed)
  - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
  - `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_SECURE=true`, `SMTP_USER`, `SMTP_PASS`, `ADMIN_RECEIVE_EMAIL`
  - `WHATSAPP_NUMBER=919514721664`, `WHATSAPP_DISPLAY=+91 95147 21664`, `MAPS_URL=https://maps.app.goo.gl/ovrNU8TDhHYJjx8FA`
- After first deploy, open Render **Shell** and run `npm run seed` once to populate the 5 categories, 6 tailoring services, and 8 sample products.

### 3. Frontend on Vercel (`/Client` or Repo Root)
Both root [vercel.json](vercel.json) and [Client/vercel.json](Client/vercel.json) configure SPA rewrites, dynamic per-product SEO/Open Graph rendering via Vercel Serverless Functions ([api/seo.mjs](api/seo.mjs) / [Client/api/seo.mjs](Client/api/seo.mjs)), and `X-Robots-Tag` headers:
- **Build command**: `cd Client && npm install && npm run build` (or `npm run build` if Root Directory is `Client`)
- **Output directory**: `Client/dist` (or `dist` if Root Directory is `Client`)
- **Environment Variables**:
  - `VITE_API_URL=https://<your-render-service>.onrender.com/api`
  - `VITE_SITE_URL=https://srstitchworks.in`
  - `SITE_URL=https://srstitchworks.in`
  - `VITE_WHATSAPP_NUMBER=919514721664`
  - `VITE_WHATSAPP_DISPLAY=+91 95147 21664`
  - `VITE_MAPS_URL=https://maps.app.goo.gl/ovrNU8TDhHYJjx8FA`
- Re-trigger a Vercel deploy after setting `VITE_API_URL` and `SITE_URL` so `prebuild` generates `sitemap.xml` (including product `<image:image>` entries) and `robots.txt`, and `postbuild` syncs the built HTML template for `/api/seo`.
