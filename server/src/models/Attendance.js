import mongoose from 'mongoose';
import { CLASS_LIST, SECTIONS } from '../config/constants.js';

const attendanceRecordSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    status: {
      type: String,
      enum: ['Present', 'Absent', 'Late'],
      required: true,
      default: 'Present',
    },
    remarks: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const attendanceSchema = new mongoose.Schema(
  {
    date: { type: String, required: true, trim: true }, // YYYY-MM-DD
    className: { type: String, required: true, enum: CLASS_LIST },
    section: { type: String, required: true, enum: SECTIONS },
    records: [attendanceRecordSchema],
    markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    markedByName: { type: String, trim: true },
  },
  { timestamps: true }
);

attendanceSchema.index({ date: 1, className: 1, section: 1 }, { unique: true });

export default mongoose.model('Attendance', attendanceSchema);
