import express from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { enforcePortalAndModule } from '../middleware/systemControl.js';
import Student from '../models/Student.js';
import Attendance from '../models/Attendance.js';
import FeeStructure from '../models/FeeStructure.js';
import FeePayment from '../models/FeePayment.js';
import Homework from '../models/Homework.js';
import Notice from '../models/Notice.js';
import ExamResult from '../models/ExamResult.js';
import Timetable from '../models/Timetable.js';
import BehaviourReport from '../models/BehaviourReport.js';
import { computeStudentFeeSummary, SCHOOL_INFO } from '../config/constants.js';

const router = express.Router();

function resolveStudentModule(req) {
  if (req.path.startsWith('/attendance')) return 'attendance';
  if (req.path.startsWith('/fees')) return 'fees';
  if (req.path.startsWith('/homework')) return 'homework';
  if (req.path.startsWith('/results')) return 'results';
  if (req.path.startsWith('/behaviour')) return 'behaviour';
  return null;
}

function filterNoticesForStudent(notices, student) {
  const label = `${student.className}-${student.section}`.toLowerCase();
  return (notices || []).filter((n) => {
    const raw = String(n.targetClass || '').trim();
    if (!raw) return true;
    return raw
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
      .includes(label);
  });
}

router.use(authenticate, authorize('student'), enforcePortalAndModule('student', resolveStudentModule));

async function getStudentForUser(req) {
  if (req.user.studentId) {
    const found = await Student.findById(req.user.studentId).lean();
    if (found) return found;
  }
  if (req.user.loginId) {
    return Student.findOne({ admissionNo: req.user.loginId }).lean();
  }
  return null;
}

/**
 * GET /api/student/dashboard
 */
router.get('/dashboard', async (req, res) => {
  try {
    const student = await getStudentForUser(req);
    if (!student) {
      return res.status(404).json({ message: 'Student profile not linked to this account.' });
    }

    const [attendanceDocs, feeStructure, payments, homework, notices, results, behaviourReports] = await Promise.all([
      Attendance.find({
        className: student.className,
        section: student.section,
        'records.studentId': student._id,
      }).sort({ date: -1 }).lean(),
      FeeStructure.findOne({ className: student.className }).lean(),
      FeePayment.find({ studentId: student._id }).sort({ paidDate: -1 }).lean(),
      Homework.find({ className: student.className, section: student.section })
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
      Notice.find({ targetAudience: { $in: ['All', 'Students', 'Parents'] } })
        .sort({ isPinned: -1, createdAt: -1 })
        .limit(20)
        .lean(),
      ExamResult.find({ studentId: student._id }).sort({ createdAt: -1 }).lean(),
      BehaviourReport.find({ studentId: student._id }).sort({ createdAt: -1 }).lean(),
    ]);

    let present = 0;
    let absent = 0;
    const recentAttendance = [];
    for (const doc of attendanceDocs) {
      const rec = doc.records.find((r) => String(r.studentId) === String(student._id));
      const stStatus = rec?.status === 'Absent' ? 'Absent' : 'Present';
      if (stStatus === 'Present') present += 1;
      else absent += 1;
      if (recentAttendance.length < 7) {
        recentAttendance.push({ date: doc.date, status: stStatus });
      }
    }
    const totalDays = attendanceDocs.length;
    const attendancePct = totalDays > 0
      ? Number(((present / totalDays) * 100).toFixed(1))
      : 100;

    const feeSummary = computeStudentFeeSummary(student, feeStructure, payments);

    return res.json({
      student,
      attendanceSummary: {
        totalDays,
        present,
        absent,
        percentage: attendancePct,
      },
      recentAttendance,
      feeSummary,
      recentPayments: payments.slice(0, 3),
      recentHomework: homework,
      notices: filterNoticesForStudent(notices, student).slice(0, 6),
      latestResult: results[0] || null,
      results,
      latestBehaviour: behaviourReports[0] || null,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load student dashboard.', error: error.message });
  }
});

/**
 * GET /api/student/attendance?month=2026-12
 */
router.get('/attendance', async (req, res) => {
  try {
    const student = await getStudentForUser(req);
    if (!student) return res.status(404).json({ message: 'Student not found.' });

    const query = {
      className: student.className,
      section: student.section,
      'records.studentId': student._id,
    };
    if (req.query.month) {
      query.date = new RegExp(`^${req.query.month}`);
    }

    const docs = await Attendance.find(query).sort({ date: 1 }).lean();
    const entries = docs.map((doc) => {
      const rec = doc.records.find((r) => String(r.studentId) === String(student._id));
      return {
        date: doc.date,
        status: rec?.status === 'Absent' ? 'Absent' : 'Present',
        remarks: rec?.remarks || '',
      };
    });

    const present = entries.filter((e) => e.status === 'Present').length;
    const absent = entries.filter((e) => e.status === 'Absent').length;
    const totalDays = entries.length;
    const percentage = totalDays > 0 ? Number(((present / totalDays) * 100).toFixed(1)) : 100;

    return res.json({
      student,
      entries,
      summary: { totalDays, present, absent, percentage },
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load attendance.', error: error.message });
  }
});

/**
 * GET /api/student/fees
 */
router.get('/fees', async (req, res) => {
  try {
    const student = await getStudentForUser(req);
    if (!student) return res.status(404).json({ message: 'Student not found.' });

    const [feeStructure, payments] = await Promise.all([
      FeeStructure.findOne({ className: student.className }).lean(),
      FeePayment.find({ studentId: student._id }).sort({ paidDate: -1 }).lean(),
    ]);

    const summary = computeStudentFeeSummary(student, feeStructure, payments);
    return res.json({
      student,
      feeStructure,
      summary,
      payments,
      school: SCHOOL_INFO,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch fee ledger.', error: error.message });
  }
});

/**
 * GET /api/student/fees/receipt/:id
 */
router.get('/fees/receipt/:id', async (req, res) => {
  try {
    const student = await getStudentForUser(req);
    if (!student) return res.status(404).json({ message: 'Student not found.' });

    const receipt = await FeePayment.findById(req.params.id).lean();
    if (!receipt || String(receipt.studentId) !== String(student._id)) {
      return res.status(404).json({ message: 'Fee receipt not found.' });
    }

    return res.json({ receipt, student, school: SCHOOL_INFO });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch receipt.', error: error.message });
  }
});

/**
 * GET /api/student/homework
 */
router.get('/homework', async (req, res) => {
  try {
    const student = await getStudentForUser(req);
    if (!student) return res.status(404).json({ message: 'Student not found.' });

    const [homework, notices] = await Promise.all([
      Homework.find({ className: student.className, section: student.section })
        .sort({ dueDate: -1, createdAt: -1 })
        .lean(),
      Notice.find({ targetAudience: { $in: ['All', 'Students', 'Parents'] } })
        .sort({ isPinned: -1, createdAt: -1 })
        .lean(),
    ]);

    return res.json({ homework, notices: filterNoticesForStudent(notices, student) });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load homework & notices.', error: error.message });
  }
});

/**
 * GET /api/student/results
 */
router.get('/results', async (req, res) => {
  try {
    const student = await getStudentForUser(req);
    if (!student) return res.status(404).json({ message: 'Student not found.' });

    const results = await ExamResult.find({ studentId: student._id }).sort({ createdAt: -1 }).lean();
    return res.json({ student, results, school: SCHOOL_INFO });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load report cards.', error: error.message });
  }
});

/**
 * GET /api/student/timetable
 */
router.get('/timetable', async (req, res) => {
  try {
    const student = await getStudentForUser(req);
    if (!student) return res.status(404).json({ message: 'Student not found.' });

    const timetable = await Timetable.find({
      className: student.className,
      section: student.section,
    }).lean();

    return res.json({ student, timetable });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load timetable.', error: error.message });
  }
});

/**
 * GET /api/student/behaviour
 */
router.get('/behaviour', async (req, res) => {
  try {
    const student = await getStudentForUser(req);
    if (!student) return res.status(404).json({ message: 'Student not found.' });

    const reports = await BehaviourReport.find({ studentId: student._id })
      .sort({ createdAt: -1 })
      .lean();
    return res.json({ student, reports, school: SCHOOL_INFO });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load behaviour reports.', error: error.message });
  }
});

export default router;
