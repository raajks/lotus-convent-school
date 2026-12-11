import mongoose from 'mongoose';
import { GALLERY_CATEGORIES } from '../config/constants.js';

const galleryPhotoSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    category: { type: String, required: true, enum: GALLERY_CATEGORIES },
    imageUrl: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    uploadedBy: { type: String, default: 'Admin' },
  },
  { timestamps: true }
);

export default mongoose.model('GalleryPhoto', galleryPhotoSchema);
