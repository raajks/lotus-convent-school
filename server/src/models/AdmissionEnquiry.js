import mongoose from 'mongoose';
import { CLASS_LIST, ENQUIRY_STATUSES } from '../config/constants.js';

const admissionEnquirySchema = new mongoose.Schema(
  {
    studentName: { type: String, required: true, trim: true },
    applyingClass: { type: String, required: true, enum: CLASS_LIST },
    parentName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    villageAddress: { type: String, required: true, trim: true },
    previousSchool: { type: String, trim: true, default: 'N/A (Fresh Admission)' },
    status: { type: String, enum: ENQUIRY_STATUSES, default: 'New' },
    notes: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('AdmissionEnquiry', admissionEnquirySchema);
