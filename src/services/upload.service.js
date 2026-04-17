/**
 * StockMate Pro — Cloudinary Upload Service (Client-side)
 *
 * Uses unsigned upload preset via Fetch API (no Node.js SDK needed).
 *
 * ENV required:
 *   VITE_CLOUDINARY_CLOUD_NAME
 *   VITE_CLOUDINARY_UPLOAD_PRESET   (must be "Unsigned" in Cloudinary dashboard)
 */

const CLOUD_NAME = () => import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '';
const UPLOAD_PRESET = () => import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'stockmate_products';
const UPLOAD_URL = () => `https://api.cloudinary.com/v1_1/${CLOUD_NAME()}/image/upload`;


/**
 * uploadProductImage — Upload a single File to Cloudinary (client-side)
 * @param {File} file - Browser File object
 * @param {string} productId - Product UUID for folder naming
 * @returns {{ url: string, public_id: string }}
 */
export async function uploadProductImage(file, productId) {
  const cloudName = CLOUD_NAME();
  const preset = UPLOAD_PRESET();

  if (!cloudName) {
    throw new Error('Thiếu VITE_CLOUDINARY_CLOUD_NAME trong .env');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', preset);
  formData.append('folder', 'stockmate/products');
  if (productId) {
    formData.append('public_id', `product_${productId}_${Date.now()}`);
  }

  const res = await fetch(UPLOAD_URL(), {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    console.error('Cloudinary upload error:', err);
    throw new Error(err.error?.message || `Upload failed (${res.status})`);
  }

  const data = await res.json();
  return {
    url: data.secure_url,         // Always use HTTPS
    public_id: data.public_id,
    width: data.width,
    height: data.height,
  };
}


/**
 * uploadMultipleImages — Upload up to 5 Files in parallel
 * @param {File[]} files - Array of browser File objects
 * @param {string} productId
 * @returns {Array<{ url: string, public_id: string }>}
 */
export async function uploadMultipleImages(files, productId) {
  if (files.length > 5) {
    throw new Error('Tối đa 5 ảnh cho mỗi sản phẩm');
  }

  const uploads = files.map(file => uploadProductImage(file, productId));
  const results = await Promise.all(uploads);
  return results.map(r => ({ url: r.url, public_id: r.public_id }));
}


/**
 * deleteProductImage — (placeholder — requires signed request via backend)
 */
export async function deleteProductImage(publicId) {
  console.warn('[Cloudinary] Delete requires server-side signed request for publicId:', publicId);
  return { result: 'skipped' };
}


/**
 * generateThumbnail — Generate a thumbnail URL from an existing Cloudinary URL
 */
export function generateThumbnail(imageUrl) {
  if (!imageUrl || !imageUrl.includes('cloudinary')) return imageUrl;
  return imageUrl.replace(
    /\/upload\//,
    '/upload/w_120,h_120,c_fill,q_auto,f_webp/'
  );
}
