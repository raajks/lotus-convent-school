import mongoose from 'mongoose';

const feeHeadLineSchema = new mongoose.Schema(
  {
    head: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const feePaymentSchema = new mongoose.Schema(
  {
    receiptNo: { type: String, required: true, unique: true, trim: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    admissionNo: { type: String, required: true, trim: true },
    studentName: { type: String, required: true, trim: true },
    fatherName: { type: String, trim: true, default: '' },
    className: { type: String, required: true, trim: true },
    section: { type: String, required: true, trim: true },
    academicYear: { type: String, default: '2026-27' },
    monthsCovered: { type: String, required: true, trim: true },
    feeHeads: [feeHeadLineSchema],
    totalAmount: { type: Number, required: true, min: 1 },
    paymentMode: {
      type: String,
      enum: ['Cash', 'UPI', 'Bank Transfer'],
      required: true,
    },
    transactionRef: { type: String, trim: true, default: '' },
    paidDate: { type: String, required: true }, // YYYY-MM-DD
    collectedBy: { type: String, default: 'Accounts Desk' },
    remarks: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

feePaymentSchema.index({ studentId: 1, paidDate: -1 });

export default mongoose.model('FeePayment', feePaymentSchema);
