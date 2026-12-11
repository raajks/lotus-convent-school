import mongoose from 'mongoose';
import { CLASS_LIST } from '../config/constants.js';

const feeStructureSchema = new mongoose.Schema(
  {
    className: { type: String, required: true, unique: true, enum: CLASS_LIST },
    academicYear: { type: String, default: '2026-27' },
    admissionFee: { type: Number, required: true, min: 0 },
    monthlyTuitionFee: { type: Number, required: true, min: 0 },
    transportFee: { type: Number, required: true, min: 0 },
    examFee: { type: Number, required: true, min: 0 },
    annualCharges: { type: Number, default: 1500, min: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('FeeStructure', feeStructureSchema);
