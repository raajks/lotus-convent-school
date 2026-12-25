import mongoose from 'mongoose';
import { CLASS_LIST } from '../config/constants.js';

const subjectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    code: { type: String, required: true, trim: true, uppercase: true },
    category: {
      type: String,
      enum: ['Core', 'Language', 'Science & Math', 'Co-Curricular', 'Activity'],
      default: 'Core',
    },
    applicableClasses: {
      type: [{ type: String, enum: CLASS_LIST }],
      default: [...CLASS_LIST],
    },
    assignedTeacherIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Teacher' }],
    defaultMaxMarks: { type: Number, default: 100, min: 10, max: 500 },
    description: { type: String, trim: true, default: '' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Subject', subjectSchema);
