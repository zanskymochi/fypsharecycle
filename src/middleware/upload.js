import multer from 'multer';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

export const uploadSingleImage = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter(_req, file, cb) {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      const err = new Error('Format gambar tidak disokong. Sila muat naik fail JPG, PNG, atau WebP sahaja.');
      err.status = 400;
      return cb(err);
    }
    return cb(null, true);
  },
}).single('image');

export function handleImageUpload(req, res, next) {
  uploadSingleImage(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        error: 'Saiz gambar melebihi had 5MB. Sila pilih gambar yang lebih kecil.',
      });
    }
    return res.status(err.status || 400).json({
      error: err.message || 'Gagal memuat naik gambar.',
    });
  });
}
