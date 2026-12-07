import { Router } from 'express';
import { ITEM_STATUSES, sanitizeText } from '../config/constants.js';

export function createAdminRouter({ store, requireAuth, requireAdmin }) {
  const router = Router();

  router.use(requireAuth, requireAdmin);

  router.get('/overview', async (_req, res, next) => {
    try {
      const [items, users, requests, messages] = await Promise.all([
        store.listItems(),
        store.listAllUsers(),
        store.listAllRequests(),
        store.listContactMessages(),
      ]);
      return res.json({ items, users, requests, messages });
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

  return router;
}
