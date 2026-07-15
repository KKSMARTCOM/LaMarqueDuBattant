/**
 * config/cloudinary.js
 * Configure et exporte l'instance Cloudinary + le storage multer.
 */

require('dotenv').config({ path: __dirname + '/../.env' });
const cloudinary          = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const multer              = require('multer');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure:     true,
});

/**
 * Crée un middleware multer uploadant vers un dossier Cloudinary spécifique.
 * @param {string} folder   — Sous-dossier Cloudinary (ex: 'lmdb/articles')
 * @param {number} maxSizeMB
 */
const createUploader = (folder, maxSizeMB = 10) => {
  const storage = new CloudinaryStorage({
    cloudinary,
    params: {
      folder,
      allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg'],
      transformation: [{ quality: 'auto', fetch_format: 'auto' }],
    },
  });

  return multer({
    storage,
    limits: { fileSize: maxSizeMB * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      if (file.mimetype.startsWith('image/')) cb(null, true);
      else cb(new Error('Seules les images sont acceptées'), false);
    },
  });
};

/**
 * Supprime une ressource Cloudinary par son public_id.
 * @param {string} publicId
 */
const deleteFromCloudinary = async (publicId) => {
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    console.error('[Cloudinary] Erreur suppression:', err.message);
  }
};

module.exports = { cloudinary, createUploader, deleteFromCloudinary };
