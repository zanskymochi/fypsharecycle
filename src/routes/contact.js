import { Router } from 'express';
import { sanitizeMultiline, sanitizeText } from '../config/constants.js';

export function createContactRouter({ store }) {
  const router = Router();

  router.post('/contact', async (req, res, next) => {
    try {
      const name = sanitizeText(req.body?.name, 80);
      const email = sanitizeText(req.body?.email, 120).toLowerCase();
      const subject = sanitizeText(req.body?.subject, 120);
      const message = sanitizeMultiline(req.body?.message, 1000);

      if (name.length < 2) {
        return res.status(400).json({ error: 'Sila masukkan nama penuh anda (minimum 2 aksara).' });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: 'Sila masukkan alamat e-mel yang sah.' });
      }
      if (subject.length < 3) {
        return res.status(400).json({ error: 'Sila nyatakan subjek mesej anda.' });
      }
      if (message.length < 10) {
        return res.status(400).json({ error: 'Sila tulis mesej anda sekurang-kurangnya 10 aksara.' });
      }

      const saved = await store.createContactMessage({
        name,
        email,
        subject,
        message,
      });

      return res.status(201).json({
        message: 'Mesej anda telah direkodkan. Terima kasih kerana menghubungi ShareCycle.',
        record: saved,
      });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
