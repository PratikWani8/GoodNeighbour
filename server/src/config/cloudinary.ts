import { v2 as cloudinary } from 'cloudinary';
import { env } from './env.js';

export const isCloudinaryConfigured = Boolean(
  env.cloudinaryCloudName && env.cloudinaryApiKey && env.cloudinaryApiSecret
);

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: env.cloudinaryCloudName,
    api_key: env.cloudinaryApiKey,
    api_secret: env.cloudinaryApiSecret,
    secure: true,
  });
}

/**
 * Uploads an image buffer to Cloudinary when configured; otherwise returns a
 * safe base64 data URI fallback for stateless/local environments.
 */
export async function uploadImageBuffer(
  buffer: Buffer,
  mimeType: string,
  folder: string
): Promise<string> {
  if (!isCloudinaryConfigured) {
    const base64 = buffer.toString('base64');
    return `data:${mimeType};base64,${base64}`;
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: `goodneighbour/${folder}`, resource_type: 'image' },
      (error, result) => {
        if (error || !result) {
          reject(error || new Error('Image upload failed'));
          return;
        }
        resolve(result.secure_url);
      }
    );
    stream.end(buffer);
  });
}
