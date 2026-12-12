import mongoose from 'mongoose';
import { CLASS_LIST, SECTIONS } from '../config/constants.js';

const behaviourReportSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    className: { type: String, required: true, enum: CLASS_LIST },
    section: { type: String, required: true, enum: SECTIONS, default: 'A' },
    academicYear: { type: String, default: '2026-27' },
    term: {
      type: String,
      enum: ['Term 1 (Apr–Sep)', 'Term 2 (Oct–Mar)', 'Monthly Review'],
      default: 'Term 2 (Oct–Mar)',
    },
    reportDate: { type: String, required: true },
    punctuality: {
      type: String,
      enum: ['Excellent', 'Good', 'Needs Improvement'],
      default: 'Excellent',
    },
    classroomConduct: {
      type: String,
      enum: ['Excellent', 'Good', 'Satisfactory', 'Needs Guidance'],
      default: 'Excellent',
    },
    uniformAndNeatness: {
      type: String,
      enum: ['Neat & Proper', 'Satisfactory', 'Needs Attention'],
      default: 'Neat & Proper',
    },
    homeworkRegularity: {
      type: String,
      enum: ['Always Regular', 'Mostly Regular', 'Needs Follow-up'],
      default: 'Always Regular',
    },
    peerInteraction: {
      type: String,
      enum: ['Helpful & Polite', 'Cooperative', 'Reserved', 'Needs Guidance'],
      default: 'Helpful & Polite',
    },
    coCurricular: {
      type: String,
      trim: true,
      default: 'Active participant in morning assembly and school activities.',
    },
    overallConductGrade: {
      type: String,
      enum: [
        'A+ (Exemplary)',
        'A (Very Good)',
        'B+ (Good)',
        'B (Satisfactory)',
        'C (Needs Guidance)',
      ],
      default: 'A+ (Exemplary)',
    },
    strengths: {
      type: String,
      trim: true,
      default: 'Disciplined, attentive in class, and respectful towards teachers.',
    },
    improvementAreas: {
      type: String,
      trim: true,
      default: 'Continue participating actively in spoken English discussions.',
    },
    teacherRemarks: {
      type: String,
      trim: true,
      default: 'Pleasure to teach; sets a positive example in class.',
    },
    enteredBy: { type: String, default: 'Class Teacher' },
  },
  { timestamps: true }
);

behaviourReportSchema.index({ studentId: 1, term: 1, academicYear: 1 }, { unique: true });

export default mongoose.model('BehaviourReport', behaviourReportSchema);
