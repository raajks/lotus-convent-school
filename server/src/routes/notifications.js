import express from 'express';
import { authenticate } from '../middleware/auth.js';
import Notice from '../models/Notice.js';
import AdmissionEnquiry from '../models/AdmissionEnquiry.js';
import Student from '../models/Student.js';
import Subject from '../models/Subject.js';
import { CLASS_LIST } from '../config/constants.js';
import { resolveTeacherDocForRequest, resolveTeacherScope } from '../utils/teacherScope.js';

const router = express.Router();

function matchesTargetClass(targetClassRaw, classLabel) {
  const raw = String(targetClassRaw || '').trim();
  if (!raw) return true;
  const targets = raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return targets.includes(classLabel.toLowerCase());
}

/**
 * GET /api/notifications/feed
 * Live role-filtered notices, broadcast alerts, faculty circulars, and (for Admin/Director) new enquiries.
 */
router.get('/feed', authenticate, async (req, res) => {
  try {
    const role = req.user.role;
    let notices = [];

    if (role === 'teacher') {
      const teacher = await resolveTeacherDocForRequest(req.user);
      const scope = await resolveTeacherScope(teacher);
      const rawNotices = await Notice.find({
        targetAudience: { $in: ['All', 'Teachers'] },
        $or: [
          { senderRole: { $ne: 'teacher' } },
          { createdBy: req.user.name },
        ],
      })
        .sort({ isPinned: -1, createdAt: -1 })
        .limit(30)
        .lean();

      notices = rawNotices
        .filter((n) => {
          if (!n.targetClass || !n.targetClass.trim()) return true;
          const labels = Array.from(scope.allowedClassLabels);
          return labels.some((lbl) => matchesTargetClass(n.targetClass, lbl));
        })
        .slice(0, 20);
    } else if (role === 'student') {
      const student = req.user.studentId
        ? await Student.findById(req.user.studentId).lean()
        : req.user.loginId
        ? await Student.findOne({ admissionNo: req.user.loginId }).lean()
        : null;
      const studentLabel = student ? `${student.className}-${student.section}` : '';

      const rawNotices = await Notice.find({
        targetAudience: { $in: ['All', 'Students', 'Parents'] },
      })
        .sort({ isPinned: -1, createdAt: -1 })
        .limit(30)
        .lean();

      notices = rawNotices
        .filter((n) => !studentLabel || matchesTargetClass(n.targetClass, studentLabel))
        .slice(0, 20);
    } else {
      notices = await Notice.find().sort({ isPinned: -1, createdAt: -1 }).limit(20).lean();
    }

    const newEnquiries =
      role === 'admin' || role === 'director'
        ? await AdmissionEnquiry.find({ status: 'New' }).sort({ createdAt: -1 }).limit(8).lean()
        : [];

    return res.json({
      role,
      notices,
      newEnquiries,
      serverTime: new Date().toISOString(),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load live notifications.', error: error.message });
  }
});

/**
 * GET /api/notifications/subjects
 * Master Subject catalog for Admin/Director/Students; strictly assigned subjects only for Teachers.
 */
router.get('/subjects', authenticate, async (req, res) => {
  try {
    const count = await Subject.countDocuments();
    if (count === 0) {
      const defaults = [
        { name: 'English', code: 'ENG', category: 'Language', applicableClasses: [...CLASS_LIST] },
        { name: 'Hindi', code: 'HIN', category: 'Language', applicableClasses: [...CLASS_LIST] },
        { name: 'Mathematics', code: 'MAT', category: 'Science & Math', applicableClasses: [...CLASS_LIST] },
        { name: 'Science', code: 'SCI', category: 'Science & Math', applicableClasses: ['Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8'] },
        { name: 'Social Studies', code: 'SST', category: 'Core', applicableClasses: ['Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8'] },
        { name: 'Computer Science', code: 'CSC', category: 'Core', applicableClasses: ['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8'] },
        { name: 'EVS', code: 'EVS', category: 'Core', applicableClasses: ['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5'] },
        { name: 'General Knowledge', code: 'GK', category: 'Co-Curricular', applicableClasses: [...CLASS_LIST] },
        { name: 'Drawing & Art', code: 'ART', category: 'Activity', applicableClasses: ['Nursery', 'LKG', 'UKG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5'] },
      ];
      await Subject.insertMany(defaults);
    }

    if (req.user.role === 'teacher') {
      const teacher = await resolveTeacherDocForRequest(req.user);
      const scope = await resolveTeacherScope(teacher);
      return res.json({
        subjects: scope.subjectDocs,
        allowedSubjects: scope.allowedSubjects,
      });
    }

    const subjects = await Subject.find({ isActive: true }).sort({ name: 1 }).lean();
    return res.json({ subjects });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load subjects.', error: error.message });
  }
});

export default router;
