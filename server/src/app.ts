import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { apiRateLimiter } from './middleware/rateLimit.js';
import {
  attachRequestId,
  errorHandler,
  notFoundHandler,
} from './middleware/errorHandler.js';

import authRoutes from './routes/auth.routes.js';
import usersRoutes from './routes/users.routes.js';
import requestsRoutes from './routes/requests.routes.js';
import applicationsRoutes from './routes/applications.routes.js';
import resourcesRoutes from './routes/resources.routes.js';
import eventsRoutes from './routes/events.routes.js';
import conversationsRoutes from './routes/conversations.routes.js';
import notificationsRoutes from './routes/notifications.routes.js';
import reportsRoutes from './routes/reports.routes.js';
import analyticsRoutes from './routes/analytics.routes.js';
import aiRoutes from './routes/ai.routes.js';
import adminRoutes from './routes/admin.routes.js';

export function createApp() {
  const app = express();

  app.use(attachRequestId);
  app.use(helmet());
  app.use(
    cors({
      origin: env.frontendUrl,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use('/api/v1', apiRateLimiter);

  app.get('/health', (_req, res) => {
    res.json({
      success: true,
      service: 'goodneighbour-backend',
      status: 'ok',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/v1/docs', (_req, res) => {
    res.json({
      success: true,
      version: 'v1',
      basePath: '/api/v1',
      endpoints: [
        'POST /auth/register',
        'POST /auth/login',
        'POST /auth/logout',
        'GET /auth/me',
        'GET /users/volunteers',
        'GET /users/:id',
        'PATCH /users/me',
        'POST /requests',
        'GET /requests',
        'GET /requests/:id',
        'PATCH /requests/:id',
        'POST /requests/:id/cancel',
        'POST /requests/:id/matches',
        'GET /requests/:id/matches',
        'POST /requests/:id/applications',
        'PATCH /applications/:id/accept',
        'PATCH /applications/:id/decline',
        'PATCH /applications/:id/progress',
        'POST /resources',
        'GET /resources',
        'GET /resources/:id',
        'PATCH /resources/:id',
        'POST /resources/:id/requests',
        'POST /events',
        'GET /events',
        'GET /events/:id',
        'PATCH /events/:id',
        'POST /events/:id/register',
        'GET /conversations',
        'GET /conversations/:id/messages',
        'POST /conversations/:id/messages',
        'GET /notifications',
        'PATCH /notifications/:id/read',
        'POST /reports',
        'GET /analytics/community',
        'POST /ai/parse-request',
        'POST /ai/interpret-search',
        'POST /ai/suggest-description',
        'POST /ai/match-volunteers',
        'GET /ai/health',
      ],
    });
  });

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/users', usersRoutes);
  app.use('/api/v1/requests', requestsRoutes);
  app.use('/api/v1/applications', applicationsRoutes);
  app.use('/api/v1/resources', resourcesRoutes);
  app.use('/api/v1/events', eventsRoutes);
  app.use('/api/v1/conversations', conversationsRoutes);
  app.use('/api/v1/notifications', notificationsRoutes);
  app.use('/api/v1/reports', reportsRoutes);
  app.use('/api/v1/analytics', analyticsRoutes);
  app.use('/api/v1/ai', aiRoutes);
  app.use('/api/v1/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
