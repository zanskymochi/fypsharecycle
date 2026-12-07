import { Router } from 'express';
import { ITEM_STATUSES, sanitizeMultiline, sanitizeText } from '../config/constants.js';
import { handleImageUpload } from '../middleware/upload.js';

function validateBlogPayload(body) {
  const title = sanitizeText(body?.title, 120);
  const summary = sanitizeText(body?.summary, 240);
  const location = sanitizeText(body?.location, 100);
  const eventDate = sanitizeText(body?.eventDate, 40);
  const content = sanitizeMultiline(body?.content, 5000);

  const errors = [];
  if (title.length < 4) errors.push('Tajuk artikel mesti sekurang-kurangnya 4 aksara.');
  if (summary.length < 10) errors.push('Ringkasan artikel mesti sekurang-kurangnya 10 aksara.');
  if (content.length < 20) errors.push('Kandungan cerita artikel mesti sekurang-kurangnya 20 aksara.');

  return {
    errors,
    data: { title, summary, location, eventDate, content },
  };
}

export function createAdminRouter({ store, requireAuth, requireAdmin }) {
  const router = Router();

  router.use(requireAuth, requireAdmin);

  router.get('/overview', async (_req, res, next) => {
    try {
      const [items, users, requests, messages, blogs] = await Promise.all([
        store.listItems(),
        store.listAllUsers(),
        store.listAllRequests(),
        store.listContactMessages(),
        store.listBlogs(),
      ]);
      return res.json({ items, users, requests, messages, blogs });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/items/:id', async (req, res, next) => {
    try {
      const nextStatus = sanitizeText(req.body?.status, 30);
      if (!ITEM_STATUSES.includes(nextStatus)) {
        return res.status(400).json({ error: 'Status iklan tidak sah.' });
      }
      const updated = await store.updateItem(req.params.id, { status: nextStatus });
      if (!updated) {
        return res.status(404).json({ error: 'Iklan barangan ini tidak ditemui.' });
      }
      return res.json({ item: updated });
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/items/:id', async (req, res, next) => {
    try {
      const deleted = await store.deleteItem(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: 'Iklan barangan ini tidak ditemui.' });
      }
      return res.json({ deleted: true, id: req.params.id });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/users/:uid/role', async (req, res, next) => {
    try {
      const targetUid = req.params.uid;
      const nextRole = sanitizeText(req.body?.role, 20);
      if (nextRole !== 'admin' && nextRole !== 'user') {
        return res.status(400).json({ error: 'Peranan pengguna mestilah admin atau user.' });
      }
      if (targetUid === req.user.uid && nextRole !== 'admin') {
        return res.status(400).json({ error: 'Anda tidak boleh menurunkan peranan admin anda sendiri.' });
      }

      const existing = await store.findUserById(targetUid);
      if (!existing) {
        return res.status(404).json({ error: 'Pengguna tidak ditemui.' });
      }

      const updated = await store.saveUser({
        ...existing,
        role: nextRole,
      });
      const { passwordHash, ...safeUser } = updated;
      return res.json({ user: safeUser });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/requests/:id', async (req, res, next) => {
    try {
      const existing = await store.getRequestById(req.params.id);
      if (!existing) {
        return res.status(404).json({ error: 'Permohonan ini tidak ditemui.' });
      }
      const nextStatus = sanitizeText(req.body?.status, 30);
      if (nextStatus !== 'Diterima' && nextStatus !== 'Ditolak' && nextStatus !== 'Menunggu') {
        return res.status(400).json({ error: 'Status permohonan tidak sah.' });
      }

      const updated = await store.updateRequestStatus(existing.id, nextStatus);
      if (nextStatus === 'Diterima') {
        await store.updateItem(existing.itemId, { status: 'Ditempah' });
      }
      return res.json({ request: updated });
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/messages/:id', async (req, res, next) => {
    try {
      const deleted = await store.deleteContactMessage(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: 'Mesej tidak ditemui.' });
      }
      return res.json({ deleted: true, id: req.params.id });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/blogs', handleImageUpload, async (req, res, next) => {
    try {
      const { errors, data } = validateBlogPayload(req.body);
      if (errors.length > 0) {
        return res.status(400).json({ error: errors[0], details: errors });
      }

      const imageUrl = req.file ? await store.saveImage(req.file) : '';
      const created = await store.createBlog({
        ...data,
        imageUrl,
        authorId: req.user.uid,
        authorName: req.user.name,
      });
      return res.status(201).json({ blog: created });
    } catch (err) {
      return next(err);
    }
  });

  router.put('/blogs/:id', handleImageUpload, async (req, res, next) => {
    try {
      const existing = await store.getBlogById(req.params.id);
      if (!existing) {
        return res.status(404).json({ error: 'Artikel blog tidak ditemui.' });
      }

      const { errors, data } = validateBlogPayload(req.body);
      if (errors.length > 0) {
        return res.status(400).json({ error: errors[0], details: errors });
      }

      let imageUrl = existing.imageUrl || '';
      if (req.file) {
        imageUrl = await store.saveImage(req.file);
        if (existing.imageUrl && existing.imageUrl.startsWith('/uploads/')) {
          await store.deleteImage(existing.imageUrl);
        }
      } else if (req.body?.removeImage === 'true') {
        if (existing.imageUrl && existing.imageUrl.startsWith('/uploads/')) {
          await store.deleteImage(existing.imageUrl);
        }
        imageUrl = '';
      }

      const updated = await store.updateBlog(existing.id, {
        ...data,
        imageUrl,
      });
      return res.json({ blog: updated });
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/blogs/:id', async (req, res, next) => {
    try {
      const deleted = await store.deleteBlog(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: 'Artikel blog tidak ditemui.' });
      }
      return res.json({ deleted: true, id: req.params.id });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
