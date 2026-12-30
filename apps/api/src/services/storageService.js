import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Provider-independent Storage Adapter.
 * Switch between `local`, `cloudinary`, or `s3` via STORAGE_PROVIDER env var.
 * Private files (e.g. dispute evidence, verification docs) are NEVER placed
 * in a publicly served directory.
 */
async function ensureDir(dirPath) {
  await fs.mkdir(dirPath, { recursive: true });
}

async function uploadToLocal(buffer, { safeFilename, folder = 'businesses', isPrivate = false }) {
  const baseDir = isPrivate ? env.LOCAL_PRIVATE_UPLOAD_DIR : env.LOCAL_UPLOAD_DIR;
  const safeFolder = String(folder).replace(/[^a-zA-Z0-9_-]/g, '');
  const targetDir = path.join(baseDir, safeFolder);
  await ensureDir(targetDir);

  const filePath = path.join(targetDir, path.basename(safeFilename));
  await fs.writeFile(filePath, buffer);

  const key = `${safeFolder}/${path.basename(safeFilename)}`;
  return {
    provider: 'local',
    key,
    url: isPrivate ? null : `${env.PUBLIC_API_BASE_URL}/uploads/${key}`,
    isPrivate,
  };
}

async function uploadToCloudinary(buffer, { mimeType, safeFilename, folder = 'nearbite/businesses', isPrivate = false }) {
  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
    throw ApiError.badRequest('Cloudinary storage is selected but credentials are not configured.');
  }
  const timestamp = Math.floor(Date.now() / 1000);
  const publicId = safeFilename.replace(/\.[^.]+$/, '');
  const resourceType = 'image';
  const type = isPrivate ? 'authenticated' : 'upload';

  const paramsToSign = `folder=${folder}&public_id=${publicId}&timestamp=${timestamp}&type=${type}${env.CLOUDINARY_API_SECRET}`;
  const signature = crypto.createHash('sha1').update(paramsToSign).digest('hex');

  const form = new FormData();
  const blob = new Blob([buffer], { type: mimeType });
  form.append('file', blob, safeFilename);
  form.append('api_key', env.CLOUDINARY_API_KEY);
  form.append('timestamp', String(timestamp));
  form.append('folder', folder);
  form.append('public_id', publicId);
  form.append('type', type);
  form.append('signature', signature);

  const endpoint = `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`;
  const response = await fetch(endpoint, { method: 'POST', body: form });
  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new ApiError(502, `Cloudinary upload failed: ${errText || response.statusText}`, 'STORAGE_ERROR');
  }
  const data = await response.json();
  return {
    provider: 'cloudinary',
    key: data.public_id,
    url: isPrivate ? null : data.secure_url,
    isPrivate,
  };
}

export async function uploadImage({ buffer, mimeType, safeFilename, folder = 'businesses', isPrivate = false }) {
  switch (env.STORAGE_PROVIDER) {
    case 'cloudinary':
      return uploadToCloudinary(buffer, {
        mimeType,
        safeFilename,
        folder: isPrivate ? `nearbite-private/${folder}` : `nearbite/${folder}`,
        isPrivate,
      });
    case 's3':
      throw ApiError.badRequest(
        'S3 storage adapter interface is prepared. Install @aws-sdk/client-s3 and configure S3_* env vars to enable it.'
      );
    case 'local':
    default:
      return uploadToLocal(buffer, { safeFilename, folder, isPrivate });
  }
}

export async function readPrivateFile(key, provider = 'local') {
  if (provider !== 'local') {
    throw ApiError.badRequest('Private retrieval for external provider requires signed URL generation.');
  }
  const normalized = path.normalize(key).replace(/^(\.\.(\/|\\|$))+/, '');
  const fullPath = path.join(env.LOCAL_PRIVATE_UPLOAD_DIR, normalized);
  if (!fullPath.startsWith(env.LOCAL_PRIVATE_UPLOAD_DIR)) {
    throw ApiError.forbidden('Invalid file path.');
  }
  try {
    return await fs.readFile(fullPath);
  } catch {
    throw ApiError.notFound('Evidence file not found.');
  }
}

export async function deleteStoredFile(key, provider = 'local', isPrivate = false) {
  if (!key) return;
  if (provider === 'local') {
    const baseDir = isPrivate ? env.LOCAL_PRIVATE_UPLOAD_DIR : env.LOCAL_UPLOAD_DIR;
    const normalized = path.normalize(key).replace(/^(\.\.(\/|\\|$))+/, '');
    const fullPath = path.join(baseDir, normalized);
    if (fullPath.startsWith(baseDir)) {
      await fs.unlink(fullPath).catch(() => {});
    }
  }
}
