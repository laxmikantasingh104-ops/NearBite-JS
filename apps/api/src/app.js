import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import mongoSanitize from 'express-mongo-sanitize';
import morgan from 'morgan';
import { env } from './config/env.js';
import apiRoutes from './routes/index.js';
import { generalLimiter } from './middleware/rateLimiters.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  if (env.TRUST_PROXY > 0) {
    app.set('trust proxy', env.TRUST_PROXY);
  }

  // Security headers
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  // Strict CORS allowlist
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true); // allow non-browser curl/health checks
        if (env.FRONTEND_ORIGINS.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`Origin ${origin} is not permitted by CORS.`));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
    })
  );

  if (!env.isTest) {
    app.use(morgan(env.isProd ? 'combined' : 'dev'));
  }

  // Body size limits & parsing
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());

  // Prevent NoSQL operator injection ($gt, $where, dot keys)
  app.use(
    mongoSanitize({
      replaceWith: '_',
    })
  );

  // Global rate limiter
  app.use(env.API_PREFIX, generalLimiter);

  // Public local uploads only (private dispute evidence directory is NEVER exposed statically)
  if (env.STORAGE_PROVIDER === 'local') {
    app.use(
      '/uploads',
      express.static(env.LOCAL_UPLOAD_DIR, {
        dotfiles: 'deny',
        index: false,
        maxAge: '7d',
      })
    );
  }

  // Root welcome endpoint
  app.get('/', (_req, res) => {
    res.json({
      success: true,
      data: {
        name: 'NearBite API',
        tagline: 'Find food. Find nearby.',
        health: `${env.API_PREFIX}/health`,
      },
    });
  });

  // Versioned REST API
  app.use(env.API_PREFIX, apiRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
