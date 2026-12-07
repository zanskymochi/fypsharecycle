import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { sanitizeMultiline, sanitizeText } from '../config/constants.js';
import { signLocalToken } from '../middleware/auth.js';
import { handleImageUpload } from '../middleware/upload.js';

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function publicUser(user) {
  return {
    uid: user.uid,
    name: user.name,
    email: user.email,
    area: user.area || '',
    phone: user.phone || '',
    bio: user.bio || '',
    avatarUrl: user.avatarUrl || '',
    createdAt: user.createdAt,
  };
}

export function createAuthRouter({ firebaseContext, store, requireAuth }) {
  const router = Router();

  router.get('/config', (_req, res) => {
    res.json({
      mode: firebaseContext.mode,
      firebaseWebConfig: firebaseContext.webConfig,
    });
  });

  router.post('/register', async (req, res, next) => {
    try {
      if (firebaseContext.mode === 'firebase') {
        return res.status(400).json({
          error: 'Dalam mod Firebase, pendaftaran akaun dikendalikan melalui Firebase Auth pada pelayar dan profil disegerakkan melalui /api/auth/profile.',
        });
      }

      const name = sanitizeText(req.body?.name, 80);
      const email = sanitizeText(req.body?.email, 120).toLowerCase();
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const area = sanitizeText(req.body?.area, 80);
      const phone = sanitizeText(req.body?.phone, 30);

      if (name.length < 2) {
        return res.status(400).json({ error: 'Nama penuh mesti sekurang-kurangnya 2 aksara.' });
      }
      if (!isValidEmail(email)) {
        return res.status(400).json({ error: 'Sila masukkan alamat e-mel yang sah.' });
      }
      if (password.length < 6) {
        return res.status(400).json({ error: 'Kata laluan mesti sekurang-kurangnya 6 aksara.' });
      }

      const existing = await store.findUserByEmail(email);
      if (existing) {
        return res.status(409).json({ error: 'Alamat e-mel ini sudah berdaftar. Sila log masuk.' });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = {
        uid: crypto.randomUUID(),
        name,
        email,
        area,
        phone,
        passwordHash,
        createdAt: new Date().toISOString(),
      };

      await store.saveUser(user);
      const token = signLocalToken(user);

      return res.status(201).json({
        token,
        user: publicUser(user),
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/login', async (req, res, next) => {
    try {
      if (firebaseContext.mode === 'firebase') {
        return res.status(400).json({
          error: 'Dalam mod Firebase, log masuk dikendalikan melalui Firebase Auth pada pelayar.',
        });
      }

      const email = sanitizeText(req.body?.email, 120).toLowerCase();
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!email || !password) {
        return res.status(400).json({ error: 'Sila masukkan e-mel dan kata laluan anda.' });
      }

      const user = await store.findUserByEmail(email);
      if (!user || !user.passwordHash) {
        return res.status(401).json({ error: 'E-mel atau kata laluan tidak sepadan.' });
      }

      const matches = await bcrypt.compare(password, user.passwordHash);
      if (!matches) {
        return res.status(401).json({ error: 'E-mel atau kata laluan tidak sepadan.' });
      }

      const token = signLocalToken(user);
      return res.json({
        token,
        user: publicUser(user),
      });
    } catch (err) {
      return next(err);
    }
  });

  // Syncs or updates the authenticated user's profile (including optional avatar upload).
  router.post('/profile', requireAuth, handleImageUpload, async (req, res, next) => {
    try {
      const existing = await store.findUserById(req.user.uid);
      const name =
        req.body?.name !== undefined
          ? sanitizeText(req.body.name, 80)
          : existing?.name || req.user.name;
      const area =
        req.body?.area !== undefined
          ? sanitizeText(req.body.area, 80)
          : existing?.area || '';
      const phone =
        req.body?.phone !== undefined
          ? sanitizeText(req.body.phone, 30)
          : existing?.phone || '';
      const bio =
        req.body?.bio !== undefined
          ? sanitizeMultiline(req.body.bio, 300)
          : existing?.bio || '';

      if (name.length < 2) {
        return res.status(400).json({ error: 'Nama penuh mesti sekurang-kurangnya 2 aksara.' });
      }

      let avatarUrl = existing?.avatarUrl || '';
      if (req.file) {
        avatarUrl = await store.saveImage(req.file);
        if (existing?.avatarUrl) {
          await store.deleteImage(existing.avatarUrl);
        }
      } else if (req.body?.removeAvatar === 'true') {
        if (existing?.avatarUrl) {
          await store.deleteImage(existing.avatarUrl);
        }
        avatarUrl = '';
      }

      const updated = await store.saveUser({
        uid: req.user.uid,
        email: req.user.email,
        name,
        area,
        phone,
        bio,
        avatarUrl,
        createdAt: existing?.createdAt || new Date().toISOString(),
      });

      return res.json({ user: publicUser(updated) });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/me', requireAuth, (req, res) => {
    res.json({ user: req.user });
  });

  router.get('/users/:id', async (req, res, next) => {
    try {
      const user = await store.findUserById(req.params.id);
      if (!user) {
        return res.status(404).json({ error: 'Profil pengguna tidak ditemui.' });
      }
      const items = await store.listItems({ ownerId: user.uid });
      return res.json({
        profile: {
          uid: user.uid,
          name: user.name,
          area: user.area || '',
          bio: user.bio || '',
          avatarUrl: user.avatarUrl || '',
          createdAt: user.createdAt || '',
        },
        items,
      });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
