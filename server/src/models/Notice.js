import mongoose from 'mongoose';

const noticeSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    content: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['General', 'Exam', 'Holiday', 'Event', 'Circular'],
      default: 'General',
    },
    targetAudience: {
      type: String,
      enum: ['All', 'Students', 'Teachers', 'Parents'],
      default: 'All',
    },
    priority: {
      type: String,
      enum: ['Normal', 'Important', 'Urgent'],
      default: 'Normal',
    },
    isBroadcast: { type: Boolean, default: false },
    senderRole: { type: String, enum: ['admin', 'teacher'], default: 'admin' },
    targetClass: { type: String, trim: true, default: '' },
    eventDate: { type: String, trim: true, default: '' },
    isPinned: { type: Boolean, default: false },
    createdBy: { type: String, default: 'Principal Office' },
  },
  { timestamps: true }
);

export default mongoose.model('Notice', noticeSchema);
