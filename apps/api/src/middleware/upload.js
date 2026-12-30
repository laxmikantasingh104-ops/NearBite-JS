import multer from 'multer';
import { ALLOWED_IMAGE_MIME_TYPES, MAX_IMAGE_SIZE_BYTES } from '@nearbite/shared';
import { ApiError } from '../utils/ApiError.js';

const memoryStorage = multer.memoryStorage();

export const imageUploadMiddleware = multer({
  storage: memoryStorage,
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: 1,
  },
  fileFilter(_req, file, cb) {
    if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.mimetype)) {
      return cb(ApiError.badRequest('Only JPEG, PNG, and WebP images are supported.'));
    }
    return cb(null, true);
  },
});
