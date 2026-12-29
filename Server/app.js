import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import multer from 'multer';
import { businessConfig } from './config/business.js';
import authRoutes from './routes/authRoutes.js';
import customerRoutes from './routes/customerRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import productRoutes from './routes/productRoutes.js';
import serviceRoutes from './routes/serviceRoutes.js';
import enquiryRoutes from './routes/enquiryRoutes.js';

export function createApp() {
  const app = express();

  // Required behind Render's reverse proxy for accurate rate-limiting IPs
  app.set('trust proxy', 1);

  app.use(helmet());

  const defaultOrigins = [
    'http://localhost:5173',
    'https://srstitchworks.in',
    'https://www.srstitchworks.in',
  ];

  const envOrigins = (process.env.CLIENT_URL || '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  const allowedOrigins = new Set([...defaultOrigins, ...envOrigins]);
  const netlifyOriginPattern = /^https:\/\/[a-z0-9-]+(?:--[a-z0-9-]+)?\.netlify\.app$/i;
  const vercelOriginPattern = /^https:\/\/[a-z0-9-]+\.vercel\.app$/i;

  app.use(
    cors({
      origin(origin, callback) {
        const cleanOrigin = origin ? origin.replace(/\/+$/, '') : '';
        if (
          !cleanOrigin ||
          allowedOrigins.has(cleanOrigin) ||
          netlifyOriginPattern.test(cleanOrigin) ||
          vercelOriginPattern.test(cleanOrigin)
        ) {
          return callback(null, true);
        }
        const err = new Error('Origin not allowed by CORS');
        err.status = 403;
        return callback(err);
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));

  app.get('/', (_req, res) => {
    res.json({
      status: 'ok',
      shop: businessConfig.shopName,
      health: '/api/health',
    });
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      shop: businessConfig.shopName,
      city: businessConfig.city,
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/customer', customerRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/services', serviceRoutes);
  app.use('/api/enquiries', enquiryRoutes);

  app.use((_req, res) => {
    res.status(404).json({ message: 'API endpoint not found' });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: 'Each image must be 5 MB or smaller.' });
      }
      if (err.code === 'LIMIT_FILE_COUNT') {
        return res.status(400).json({ message: 'You can upload up to 5 images at once.' });
      }
      return res.status(400).json({ message: err.message });
    }

    const status = err.statusCode || err.status || 500;
    const message = status >= 500 ? 'Internal server error' : err.message;
    if (status >= 500) {
      console.error('[API Error]', err);
    }
    return res.status(status).json({ message });
  });

  return app;
}
