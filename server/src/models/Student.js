import mongoose from 'mongoose';
import { CLASS_LIST, SECTIONS } from '../config/constants.js';

const studentSchema = new mongoose.Schema(
  {
    admissionNo: { type: String, required: true, unique: true, trim: true },
    rollNo: { type: Number, required: true, min: 1 },
    name: { type: String, required: true, trim: true },
    className: { type: String, required: true, enum: CLASS_LIST },
    section: { type: String, required: true, enum: SECTIONS, default: 'A' },
    gender: { type: String, enum: ['Male', 'Female', 'Other'], default: 'Male' },
    dob: { type: String, trim: true },
    fatherName: { type: String, required: true, trim: true },
    motherName: { type: String, trim: true, default: '' },
    contactNo: { type: String, required: true, trim: true },
    villageOrSector: { type: String, required: true, trim: true },
    transportRoute: { type: String, default: 'Self / Walk', trim: true },
    bloodGroup: { type: String, default: 'B+', trim: true },
    status: {
      type: String,
      enum: ['Active', 'Inactive', 'TC Issued'],
      default: 'Active',
    },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

studentSchema.index({ className: 1, section: 1, rollNo: 1 });

export default mongoose.model('Student', studentSchema);
