import { Router } from 'express';
import { sanitizeMultiline, sanitizeText } from '../config/constants.js';

export function createRequestsRouter({ store, requireAuth }) {
  const router = Router();

  router.post('/items/:id/requests', requireAuth, async (req, res, next) => {
    try {
      const item = await store.getItemById(req.params.id);
      if (!item) {
        return res.status(404).json({ error: 'Iklan barangan ini tidak ditemui.' });
      }
      if (item.ownerId === req.user.uid) {
        return res.status(400).json({ error: 'Anda tidak boleh memohon barang yang anda iklankan sendiri.' });
      }
      if (item.status === 'Ditempah') {
        return res.status(400).json({ error: 'Barang ini telah pun ditempah oleh penerima lain.' });
      }
      if (item.status === 'Sudah Diambil') {
        return res.status(400).json({ error: 'Barang ini telah pun diambil oleh penerima lain.' });
      }

      const contactInfo = sanitizeText(req.body?.contactInfo, 120);
      const message = sanitizeMultiline(req.body?.message, 500);

      if (contactInfo.length < 5) {
        return res.status(400).json({
          error: 'Sila masukkan nombor telefon, WhatsApp, atau e-mel untuk dihubungi penyumbang.',
        });
      }
      if (message.length < 5) {
        return res.status(400).json({
          error: 'Sila sertakan nota ringkas seperti cadangan masa pengambilan.',
        });
      }

      const duplicate = await store.findActiveRequest(item.id, req.user.uid);
      if (duplicate) {
        return res.status(409).json({
          error: 'Anda telah menghantar permohonan bagi barang ini. Semak status di halaman Iklan Saya.',
        });
      }

      const created = await store.createRequest({
        itemId: item.id,
        itemTitle: item.title,
        ownerId: item.ownerId,
        ownerName: item.ownerName,
        requesterId: req.user.uid,
        requesterName: req.user.name,
        contactInfo,
        message,
        status: 'Menunggu',
      });

      return res.status(201).json({ request: created });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/requests/incoming', requireAuth, async (req, res, next) => {
    try {
      const requests = await store.listIncomingRequests(req.user.uid);
      const sanitized = requests.map((r) =>
        r.status === 'Diterima' ? r : { ...r, contactInfo: '' }
      );
      return res.json({ requests: sanitized });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/requests/outgoing', requireAuth, async (req, res, next) => {
    try {
      const requests = await store.listOutgoingRequests(req.user.uid);
      const enriched = await Promise.all(
        requests.map(async (r) => {
          if (r.status !== 'Diterima') return r;
          const donor = await store.findUserById(r.ownerId);
          return {
            ...r,
            ownerPhone: donor?.phone || '',
            ownerEmail: donor?.email || '',
          };
        })
      );
      return res.json({ requests: enriched });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/requests/:id', requireAuth, async (req, res, next) => {
    try {
      const existing = await store.getRequestById(req.params.id);
      if (!existing) {
        return res.status(404).json({ error: 'Permohonan ini tidak ditemui.' });
      }
      if (existing.ownerId !== req.user.uid) {
        return res.status(403).json({ error: 'Hanya pemilik iklan boleh meluluskan atau menolak permohonan.' });
      }

      const nextStatus = sanitizeText(req.body?.status, 30);
      if (nextStatus !== 'Diterima' && nextStatus !== 'Ditolak') {
        return res.status(400).json({ error: 'Status permohonan hanya boleh ditetapkan kepada Diterima atau Ditolak.' });
      }

      const updated = await store.updateRequestStatus(existing.id, nextStatus);

      if (nextStatus === 'Diterima') {
        await store.updateItem(existing.itemId, { status: 'Ditempah' });
      }

      const responseRequest = updated.status === 'Diterima' ? updated : { ...updated, contactInfo: '' };
      return res.json({ request: responseRequest });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
