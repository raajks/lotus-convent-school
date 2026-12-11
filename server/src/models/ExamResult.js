import mongoose from 'mongoose';
import { CLASS_LIST, EXAM_TYPES, SECTIONS } from '../config/constants.js';

const subjectMarkSchema = new mongoose.Schema(
  {
    subject: { type: String, required: true, trim: true },
    maxMarks: { type: Number, required: true, min: 1 },
    obtainedMarks: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const examResultSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    className: { type: String, required: true, enum: CLASS_LIST },
    section: { type: String, required: true, enum: SECTIONS },
    examType: { type: String, required: true, enum: EXAM_TYPES },
    academicYear: { type: String, default: '2026-27' },
    subjects: [subjectMarkSchema],
    totalMax: { type: Number, required: true, min: 1 },
    totalObtained: { type: Number, required: true, min: 0 },
    percentage: { type: Number, required: true, min: 0, max: 100 },
    grade: { type: String, required: true },
    remarks: { type: String, trim: true, default: 'Keep up the good effort!' },
    enteredBy: { type: String, default: 'Class Teacher' },
  },
  { timestamps: true }
);

examResultSchema.index({ studentId: 1, examType: 1, academicYear: 1 }, { unique: true });

export default mongoose.model('ExamResult', examResultSchema);
