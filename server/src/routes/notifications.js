import express from 'express';
import { authenticate } from '../middleware/auth.js';
import Notice from '../models/Notice.js';
import AdmissionEnquiry from '../models/AdmissionEnquiry.js';
import Subject from '../models/Subject.js';
import { CLASS_LIST } from '../config/constants.js';

const router = express.Router();

/**
 * GET /api/notifications/feed
 * Live role-filtered notices, broadcast alerts, faculty circulars, and (for Admin/Director) new enquiries.
 */
router.get('/feed', authenticate, async (req, res) => {
  try {
    const role = req.user.role;
    let noticeQuery = {};

    if (role === 'teacher') {
      noticeQuery = { targetAudience: { $in: ['All', 'Teachers'] } };
    } else if (role === 'student') {
      noticeQuery = { targetAudience: { $in: ['All', 'Students', 'Parents'] } };
    }

    const [notices, newEnquiries] = await Promise.all([
      Notice.find(noticeQuery).sort({ isPinned: -1, createdAt: -1 }).limit(20).lean(),
      role === 'admin' || role === 'director'
        ? AdmissionEnquiry.find({ status: 'New' }).sort({ createdAt: -1 }).limit(8).lean()
        : Promise.resolve([]),
    ]);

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
 * Active master Subject catalog shared with all authenticated ERP portals.
 */
router.get('/subjects', authenticate, async (_req, res) => {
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
    const subjects = await Subject.find({ isActive: true }).sort({ name: 1 }).lean();
    return res.json({ subjects });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load subjects.', error: error.message });
  }
});

export default router;
