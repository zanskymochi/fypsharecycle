import { Router } from 'express';
import {
  ITEM_CATEGORIES,
  ITEM_CONDITIONS,
  ITEM_STATUSES,
  sanitizeMultiline,
  sanitizeText,
} from '../config/constants.js';
import { handleImageUpload } from '../middleware/upload.js';

function validateItemPayload(body) {
  const title = sanitizeText(body?.title, 80);
  const description = sanitizeMultiline(body?.description, 1000);
  const category = sanitizeText(body?.category, 40);
  const condition = sanitizeText(body?.condition, 40);
  const area = sanitizeText(body?.area, 80);
  const pickupNotes = sanitizeText(body?.pickupNotes, 240);

  const errors = [];
  if (title.length < 3) errors.push('Nama barang mesti sekurang-kurangnya 3 aksara.');
  if (description.length < 10) errors.push('Penerangan barang mesti sekurang-kurangnya 10 aksara.');
  if (!ITEM_CATEGORIES.includes(category)) errors.push('Sila pilih kategori barang yang sah.');
  if (!ITEM_CONDITIONS.includes(condition)) errors.push('Sila pilih tahap keadaan barang yang sah.');
  if (area.length < 2) errors.push('Sila nyatakan kawasan pengambilan barang.');

  return {
    errors,
    data: {
      title,
      description,
      category,
      condition,
      area,
      pickupNotes,
    },
  };
}

export function createItemsRouter({ store, requireAuth, optionalAuth }) {
  const router = Router();

  router.get('/meta', (_req, res) => {
    res.json({
      categories: ITEM_CATEGORIES,
      conditions: ITEM_CONDITIONS,
      statuses: ITEM_STATUSES,
    });
  });

  router.get('/', async (req, res, next) => {
    try {
      const filters = {
        q: typeof req.query.q === 'string' ? req.query.q : '',
        category: typeof req.query.category === 'string' ? req.query.category : '',
        condition: typeof req.query.condition === 'string' ? req.query.condition : '',
        status: typeof req.query.status === 'string' ? req.query.status : '',
        area: typeof req.query.area === 'string' ? req.query.area : '',
        ownerId: typeof req.query.ownerId === 'string' ? req.query.ownerId : '',
      };
      const items = await store.listItems(filters);
      return res.json({ items });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/:id', optionalAuth, async (req, res, next) => {
    try {
      const item = await store.getItemById(req.params.id);
      if (!item) {
        return res.status(404).json({ error: 'Iklan barangan ini tidak ditemui.' });
      }

      let ownerContact = null;
      if (req.user) {
        const activeReq = await store.findActiveRequest(item.id, req.user.uid);
        if (activeReq && activeReq.status === 'Diterima') {
          const donor = await store.findUserById(item.ownerId);
          if (donor) {
            ownerContact = {
              name: donor.name,
              phone: donor.phone || '',
              email: donor.email || '',
              area: donor.area || item.area || '',
            };
          }
        }
      }

      return res.json({ item, ownerContact });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/', requireAuth, handleImageUpload, async (req, res, next) => {
    try {
      const { errors, data } = validateItemPayload(req.body);
      if (errors.length > 0) {
        return res.status(400).json({ error: errors[0], details: errors });
      }

      const imageUrl = req.file ? await store.saveImage(req.file) : '';
      const created = await store.createItem({
        ...data,
        imageUrl,
        status: 'Tersedia',
        ownerId: req.user.uid,
        ownerName: req.user.name,
      });

      return res.status(201).json({ item: created });
    } catch (err) {
      return next(err);
    }
  });

  router.put('/:id', requireAuth, handleImageUpload, async (req, res, next) => {
    try {
      const existing = await store.getItemById(req.params.id);
      if (!existing) {
        return res.status(404).json({ error: 'Iklan barangan ini tidak ditemui.' });
      }
      if (existing.ownerId !== req.user.uid) {
        return res.status(403).json({ error: 'Anda tidak mempunyai kebenaran untuk mengubah iklan ini.' });
      }

      // Allow quick status-only updates from the item detail page or dashboard.
      const isStatusOnly =
        req.body &&
        Object.keys(req.body).length === 1 &&
        typeof req.body.status === 'string' &&
        !req.file;

      if (isStatusOnly) {
        if (!ITEM_STATUSES.includes(req.body.status)) {
          return res.status(400).json({ error: 'Status iklan tidak sah.' });
        }
        const updated = await store.updateItem(existing.id, { status: req.body.status });
        return res.json({ item: updated });
      }

      const { errors, data } = validateItemPayload(req.body);
      if (errors.length > 0) {
        return res.status(400).json({ error: errors[0], details: errors });
      }

      const nextStatus =
        typeof req.body?.status === 'string' && ITEM_STATUSES.includes(req.body.status)
          ? req.body.status
          : existing.status;

      let nextImageUrl = existing.imageUrl;
      if (req.file) {
        nextImageUrl = await store.saveImage(req.file);
        if (existing.imageUrl) {
          await store.deleteImage(existing.imageUrl);
        }
      } else if (req.body?.removeImage === 'true') {
        if (existing.imageUrl) {
          await store.deleteImage(existing.imageUrl);
        }
        nextImageUrl = '';
      }

      const updated = await store.updateItem(existing.id, {
        ...data,
        status: nextStatus,
        imageUrl: nextImageUrl,
      });

      return res.json({ item: updated });
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/:id', requireAuth, async (req, res, next) => {
    try {
      const existing = await store.getItemById(req.params.id);
      if (!existing) {
        return res.status(404).json({ error: 'Iklan barangan ini tidak ditemui.' });
      }
      if (existing.ownerId !== req.user.uid) {
        return res.status(403).json({ error: 'Anda tidak mempunyai kebenaran untuk memadam iklan ini.' });
      }

      await store.deleteItem(existing.id);
      return res.json({ deleted: true, id: existing.id });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
