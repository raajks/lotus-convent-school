import mongoose from 'mongoose';
import { CLASS_LIST, DAYS_OF_WEEK, SECTIONS } from '../config/constants.js';

const periodSchema = new mongoose.Schema(
  {
    periodNo: { type: Number, required: true, min: 1 },
    timeSlot: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher' },
    teacherName: { type: String, required: true, trim: true },
    room: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const timetableSchema = new mongoose.Schema(
  {
    className: { type: String, required: true, enum: CLASS_LIST },
    section: { type: String, required: true, enum: SECTIONS },
    day: { type: String, required: true, enum: DAYS_OF_WEEK },
    periods: [periodSchema],
  },
  { timestamps: true }
);

timetableSchema.index({ className: 1, section: 1, day: 1 }, { unique: true });

export default mongoose.model('Timetable', timetableSchema);
