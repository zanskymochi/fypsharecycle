import { Router } from 'express';

export function createBlogsRouter({ store }) {
  const router = Router();

  router.get('/', async (_req, res, next) => {
    try {
      const blogs = await store.listBlogs();
      return res.json({ blogs });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/:id', async (req, res, next) => {
    try {
      const blog = await store.getBlogById(req.params.id);
      if (!blog) {
        return res.status(404).json({ error: 'Artikel blog ini tidak ditemui.' });
      }
      return res.json({ blog });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
