import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { initFirebaseContext } from './config/firebase.js';
import { createStore } from './repositories/store.js';
import { createAuthMiddleware } from './middleware/auth.js';
import { createAdminRouter } from './routes/admin.js';
import { createAuthRouter } from './routes/auth.js';
import { createBlogsRouter } from './routes/blogs.js';
import { createContactRouter } from './routes/contact.js';
import { createItemsRouter } from './routes/items.js';
import { createRequestsRouter } from './routes/requests.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

export function createApp(options = {}) {
  const storageMode = options.storageMode || process.env.STORAGE_MODE || 'auto';
  const dataDir = options.dataDir || path.join(ROOT_DIR, 'data');
  const uploadsDir = options.uploadsDir || path.join(ROOT_DIR, 'uploads');
  const publicDir = options.publicDir || path.join(ROOT_DIR, 'public');

  const firebaseContext = initFirebaseContext(storageMode);
  const store = createStore({ firebaseContext, dataDir, uploadsDir });
  const { requireAuth, optionalAuth, requireAdmin } = createAuthMiddleware({ firebaseContext, store });

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.use('/uploads', express.static(uploadsDir, { maxAge: '1d' }));
  app.use(express.static(publicDir));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'ShareCycle',
      mode: firebaseContext.mode,
      detail: firebaseContext.reason,
    });
  });

  app.use('/api/auth', createAuthRouter({ firebaseContext, store, requireAuth }));
  app.use('/api/items', createItemsRouter({ store, requireAuth, optionalAuth }));
  app.use('/api/blogs', createBlogsRouter({ store }));
  app.use('/api', createRequestsRouter({ store, requireAuth }));
  app.use('/api', createContactRouter({ store }));
  app.use('/api/admin', createAdminRouter({ store, requireAuth, requireAdmin }));

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Laluan API tidak ditemui.' });
  });

  app.use((err, _req, res, _next) => {
    const status = err.status || 500;
    const message =
      status >= 500
        ? 'Berlaku ralat pada pelayan. Sila cuba sebentar lagi.'
        : err.message || 'Permintaan tidak dapat diproses.';
    if (status >= 500 && process.env.NODE_ENV !== 'test') {
      console.error(err);
    }
    res.status(status).json({ error: message });
  });

  return { app, firebaseContext, store };
}
