import mongoose from 'mongoose';
import { CLASS_LIST, SECTIONS } from '../config/constants.js';

const homeworkSchema = new mongoose.Schema(
  {
    className: { type: String, required: true, enum: CLASS_LIST },
    section: { type: String, required: true, enum: SECTIONS, default: 'A' },
    subject: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    dueDate: { type: String, required: true }, // YYYY-MM-DD
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher' },
    teacherName: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

homeworkSchema.index({ className: 1, section: 1, dueDate: -1 });

export default mongoose.model('Homework', homeworkSchema);
