import mongoose from 'mongoose';

const teacherSchema = new mongoose.Schema(
  {
    employeeId: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    qualification: { type: String, required: true, trim: true },
    subjects: [{ type: String, trim: true }],
    assignedClasses: [{ type: String, trim: true }], // e.g., ["Class 7-A", "Class 8-A"]
    classTeacherOf: { type: String, default: 'None', trim: true }, // e.g., "Class 8-A" or "None"
    experienceYears: { type: Number, default: 3, min: 0 },
    joiningDate: { type: String, trim: true },
    profilePhoto: { type: String, trim: true, default: '' },
    status: { type: String, enum: ['Active', 'On Leave', 'Inactive'], default: 'Active' },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export default mongoose.model('Teacher', teacherSchema);
