import express from 'express';
import AdmissionEnquiry from '../models/AdmissionEnquiry.js';
import Notice from '../models/Notice.js';
import GalleryPhoto from '../models/GalleryPhoto.js';
import Student from '../models/Student.js';
import Teacher from '../models/Teacher.js';
import FeeStructure from '../models/FeeStructure.js';
import { CLASS_LIST, SCHOOL_INFO } from '../config/constants.js';
import { enforcePublicWebsite } from '../middleware/systemControl.js';

const router = express.Router();

/**
 * GET /api/public/home-data
 * Returns public school stats, pinned notices, gallery items, and school metadata.
 */
router.get('/home-data', enforcePublicWebsite(), async (_req, res) => {
  try {
    const [notices, gallery, studentCount, teacherCount, feeStructures] = await Promise.all([
      Notice.find({ targetAudience: { $in: ['All', 'Parents', 'Students'] } })
        .sort({ isPinned: -1, createdAt: -1 })
        .limit(8)
        .lean(),
      GalleryPhoto.find().sort({ createdAt: -1 }).lean(),
      Student.countDocuments({ status: 'Active' }),
      Teacher.countDocuments({ status: 'Active' }),
      FeeStructure.find().lean(),
    ]);

    return res.json({
      school: SCHOOL_INFO,
      stats: {
        students: studentCount,
        teachers: teacherCount,
        classes: 'Nursery to VIII',
        villagesCovered: '18+ Routes',
      },
      notices,
      gallery,
      feeStructures: feeStructures.sort(
        (a, b) => CLASS_LIST.indexOf(a.className) - CLASS_LIST.indexOf(b.className)
      ),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch school homepage data.', error: error.message });
  }
});

/**
 * GET /api/public/gallery
 */
router.get('/gallery', enforcePublicWebsite('gallery'), async (req, res) => {
  try {
    const filter = req.query.category && req.query.category !== 'All'
      ? { category: req.query.category }
      : {};
    const photos = await GalleryPhoto.find(filter).sort({ createdAt: -1 }).lean();
    return res.json({ photos });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch gallery.', error: error.message });
  }
});

/**
 * POST /api/public/enquiries
 * Submits online admission enquiry directly into Admin Admission CRM.
 */
router.post('/enquiries', enforcePublicWebsite('admissions', 'admissionsCrm'), async (req, res) => {
  try {
    const {
      studentName,
      applyingClass,
      parentName,
      phone,
      villageAddress,
      previousSchool,
    } = req.body;

    if (!studentName?.trim() || !applyingClass || !parentName?.trim() || !phone?.trim() || !villageAddress?.trim()) {
      return res.status(400).json({
        message: 'Student name, applying class, parent name, mobile number, and address are required.',
      });
    }

    if (!CLASS_LIST.includes(applyingClass)) {
      return res.status(400).json({ message: 'Invalid class selected.' });
    }

    const cleanPhone = phone.trim();
    if (!/^[0-9+\-\s]{10,15}$/.test(cleanPhone)) {
      return res.status(400).json({ message: 'Please enter a valid 10-digit mobile number.' });
    }

    const enquiry = await AdmissionEnquiry.create({
      studentName: studentName.trim(),
      applyingClass,
      parentName: parentName.trim(),
      phone: cleanPhone,
      villageAddress: villageAddress.trim(),
      previousSchool: previousSchool?.trim() || 'N/A (Fresh Admission)',
      status: 'New',
    });

    return res.status(201).json({
      message: 'Thank you! Your admission enquiry has been submitted to Lotus Convent School Admissions Desk.',
      enquiry,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Could not submit admission enquiry.', error: error.message });
  }
});

export default router;
