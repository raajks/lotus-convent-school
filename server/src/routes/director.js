import express from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { enforcePortalAndModule } from '../middleware/systemControl.js';
import User from '../models/User.js';
import Student from '../models/Student.js';
import Teacher from '../models/Teacher.js';
import Attendance from '../models/Attendance.js';
import FeeStructure from '../models/FeeStructure.js';
import FeePayment from '../models/FeePayment.js';
import AdmissionEnquiry from '../models/AdmissionEnquiry.js';
import Notice from '../models/Notice.js';
import GalleryPhoto from '../models/GalleryPhoto.js';
import Homework from '../models/Homework.js';
import ExamResult from '../models/ExamResult.js';
import Timetable from '../models/Timetable.js';
import BehaviourReport from '../models/BehaviourReport.js';
import {
  CLASS_LIST,
  DAYS_OF_WEEK,
  SCHOOL_INFO,
  computeStudentFeeSummary,
  toISODateString,
} from '../config/constants.js';

const router = express.Router();

// Strictly Read-Only Oversight Desk for School Director (and Admin preview)
router.use(
  authenticate,
  authorize('director', 'admin'),
  enforcePortalAndModule('director')
);

function buildTeacherScheduleIndex(teachers, timetables, activeDay) {
  return teachers.map((t) => {
    const todayLectures = [];
    const weeklyLectures = [];

    for (const tt of timetables) {
      for (const p of tt.periods || []) {
        const matchesTeacher =
          (p.teacherId && String(p.teacherId) === String(t._id)) ||
          p.teacherName === t.name;
        if (!matchesTeacher) continue;

        const entry = {
          day: tt.day,
          className: tt.className,
          section: tt.section,
          periodNo: p.periodNo,
          timeSlot: p.timeSlot,
          subject: p.subject,
          room: p.room || '',
        };
        weeklyLectures.push(entry);
        if (tt.day === activeDay) {
          todayLectures.push(entry);
        }
      }
    }

    todayLectures.sort((a, b) => a.periodNo - b.periodNo);
    weeklyLectures.sort((a, b) => {
      const dayDiff = DAYS_OF_WEEK.indexOf(a.day) - DAYS_OF_WEEK.indexOf(b.day);
      return dayDiff !== 0 ? dayDiff : a.periodNo - b.periodNo;
    });

    return {
      teacher: t,
      todayLectures,
      weeklyLectures,
    };
  });
}

/**
 * GET /api/director/overview?date=YYYY-MM-DD
 * All-in-one executive summary for Director Desk: Principal KPIs, Teacher Schedules,
 * Today's Attendance Activity across all classes, Homework activity, Fee Summary & Enquiries.
 */
router.get('/overview', async (req, res) => {
  try {
    const targetDate = req.query.date || toISODateString();
    const dayName = new Date(`${targetDate}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long' });
    const activeDay = DAYS_OF_WEEK.includes(dayName) ? dayName : 'Monday';

    const [
      students,
      teachers,
      dateAttendanceDocs,
      latestAttendanceDoc,
      feeStructures,
      payments,
      enquiries,
      notices,
      galleryCount,
      timetables,
      recentHomework,
      recentResults,
      recentBehaviour,
    ] = await Promise.all([
      Student.find({ status: 'Active' }).lean(),
      Teacher.find().sort({ employeeId: 1 }).lean(),
      Attendance.find({ date: targetDate })
        .populate('records.studentId', 'name admissionNo rollNo fatherName contactNo profilePhoto')
        .lean(),
      Attendance.findOne().sort({ date: -1 }).lean(),
      FeeStructure.find().lean(),
      FeePayment.find().sort({ paidDate: -1 }).lean(),
      AdmissionEnquiry.find().sort({ createdAt: -1 }).lean(),
      Notice.find().sort({ isPinned: -1, createdAt: -1 }).limit(10).lean(),
      GalleryPhoto.countDocuments(),
      Timetable.find().lean(),
      Homework.find().sort({ createdAt: -1 }).limit(20).lean(),
      ExamResult.find().populate('studentId', 'name admissionNo className section').sort({ createdAt: -1 }).limit(10).lean(),
      BehaviourReport.find().populate('studentId', 'name admissionNo className section').sort({ createdAt: -1 }).limit(10).lean(),
    ]);

    const activeTeachers = teachers.filter((t) => t.status === 'Active');

    // Attendance rate calculation for target date (or fallback to latest day if needed cleanly for KPI)
    const kpiAttendanceDocs =
      dateAttendanceDocs.length > 0
        ? dateAttendanceDocs
        : latestAttendanceDoc
        ? await Attendance.find({ date: latestAttendanceDoc.date }).lean()
        : [];
    const attendanceDateUsed =
      dateAttendanceDocs.length > 0 ? targetDate : latestAttendanceDoc?.date || targetDate;

    let presentCount = 0;
    let lateCount = 0;
    let absentCount = 0;
    let totalMarked = 0;
    for (const doc of kpiAttendanceDocs) {
      for (const rec of doc.records) {
        totalMarked += 1;
        if (rec.status === 'Present') presentCount += 1;
        else if (rec.status === 'Late') lateCount += 1;
        else absentCount += 1;
      }
    }
    const todayAttendancePct =
      totalMarked > 0 ? Number((((presentCount + lateCount) / totalMarked) * 100).toFixed(1)) : 0;

    // Class-wise attendance coverage on exact targetDate (shows Marked vs Pending)
    const activeClassGroups = new Map();
    for (const st of students) {
      const key = `${st.className}-${st.section}`;
      if (!activeClassGroups.has(key)) {
        activeClassGroups.set(key, { className: st.className, section: st.section, enrolled: 0 });
      }
      activeClassGroups.get(key).enrolled += 1;
    }

    const docMap = new Map(dateAttendanceDocs.map((d) => [`${d.className}-${d.section}`, d]));
    const absentAlerts = [];
    const attendanceStatusByClass = Array.from(activeClassGroups.entries())
      .map(([key, info]) => {
        const doc = docMap.get(key);
        if (!doc) {
          return {
            className: info.className,
            section: info.section,
            enrolled: info.enrolled,
            marked: false,
            present: 0,
            late: 0,
            absent: 0,
            markedByName: 'Pending',
          };
        }
        let present = 0;
        let late = 0;
        let absent = 0;
        for (const rec of doc.records) {
          if (rec.status === 'Present') present += 1;
          else if (rec.status === 'Late') late += 1;
          else {
            absent += 1;
            if (rec.studentId) {
              absentAlerts.push({
                studentId: rec.studentId._id,
                name: rec.studentId.name,
                admissionNo: rec.studentId.admissionNo,
                className: doc.className,
                section: doc.section,
                fatherName: rec.studentId.fatherName,
                contactNo: rec.studentId.contactNo,
                remarks: rec.remarks || 'Absent',
              });
            }
          }
        }
        return {
          className: info.className,
          section: info.section,
          enrolled: info.enrolled,
          marked: true,
          present,
          late,
          absent,
          markedByName: doc.markedByName || 'Teacher',
        };
      })
      .sort((a, b) => CLASS_LIST.indexOf(a.className) - CLASS_LIST.indexOf(b.className));

    // Fees calculation
    const structureMap = new Map(feeStructures.map((f) => [f.className, f]));
    const paymentsByStudent = new Map();
    for (const p of payments) {
      const k = String(p.studentId);
      if (!paymentsByStudent.has(k)) paymentsByStudent.set(k, []);
      paymentsByStudent.get(k).push(p);
    }

    let totalFeeCollected = 0;
    let totalPendingDues = 0;
    for (const st of students) {
      const stPays = paymentsByStudent.get(String(st._id)) || [];
      const sum = computeStudentFeeSummary(st, structureMap.get(st.className), stPays);
      totalFeeCollected += sum.totalPaid;
      totalPendingDues += sum.pendingDue;
    }

    const teacherSchedules = buildTeacherScheduleIndex(teachers, timetables, activeDay);

    return res.json({
      readOnly: true,
      targetDate,
      activeDay,
      kpis: {
        totalStudents: students.length,
        totalTeachers: activeTeachers.length,
        todayAttendancePct,
        attendanceDateUsed,
        totalFeeCollected,
        totalPendingDues,
        newEnquiriesCount: enquiries.filter((e) => e.status === 'New').length,
        totalEnquiriesCount: enquiries.length,
        noticesCount: notices.length,
        galleryCount,
        classesMarkedOnDate: attendanceStatusByClass.filter((c) => c.marked).length,
        totalActiveClasses: attendanceStatusByClass.length,
        homeworkCount: recentHomework.length,
      },
      teacherSchedules,
      attendanceStatusByClass,
      absentAlerts,
      recentHomework,
      recentResults,
      recentBehaviour,
      recentPayments: payments.slice(0, 10),
      recentEnquiries: enquiries.slice(0, 10),
      notices,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load Director Desk overview.', error: error.message });
  }
});

/**
 * GET /api/director/schedules
 */
router.get('/schedules', async (req, res) => {
  try {
    const activeDay = req.query.day && DAYS_OF_WEEK.includes(req.query.day) ? req.query.day : 'Monday';
    const [teachers, timetables] = await Promise.all([
      Teacher.find().sort({ employeeId: 1 }).lean(),
      Timetable.find().lean(),
    ]);
    timetables.sort((a, b) => {
      const cd = CLASS_LIST.indexOf(a.className) - CLASS_LIST.indexOf(b.className);
      if (cd !== 0) return cd;
      return DAYS_OF_WEEK.indexOf(a.day) - DAYS_OF_WEEK.indexOf(b.day);
    });
    const teacherSchedules = buildTeacherScheduleIndex(teachers, timetables, activeDay);
    return res.json({ teachers, timetables, teacherSchedules, activeDay });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load teacher schedules.', error: error.message });
  }
});

/**
 * GET /api/director/attendance
 */
router.get('/attendance', async (req, res) => {
  try {
    const date = req.query.date || toISODateString();
    const docs = await Attendance.find({ date })
      .populate('records.studentId', 'name admissionNo rollNo fatherName contactNo profilePhoto')
      .lean();
    docs.sort((a, b) => CLASS_LIST.indexOf(a.className) - CLASS_LIST.indexOf(b.className));
    return res.json({ date, attendanceDocs: docs });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load attendance.', error: error.message });
  }
});

/**
 * GET /api/director/homework
 */
router.get('/homework', async (req, res) => {
  try {
    const filter = {};
    if (req.query.className && req.query.className !== 'All') filter.className = req.query.className;
    const homework = await Homework.find(filter).sort({ createdAt: -1 }).lean();
    return res.json({ homework });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load homework feed.', error: error.message });
  }
});

/**
 * GET /api/director/academics
 */
router.get('/academics', async (_req, res) => {
  try {
    const [results, behaviourReports] = await Promise.all([
      ExamResult.find().populate('studentId', 'name admissionNo rollNo className section').sort({ createdAt: -1 }).limit(50).lean(),
      BehaviourReport.find().populate('studentId', 'name admissionNo rollNo className section').sort({ createdAt: -1 }).limit(50).lean(),
    ]);
    return res.json({ results, behaviourReports });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load academic reports.', error: error.message });
  }
});

/**
 * GET /api/director/fees
 */
router.get('/fees', async (_req, res) => {
  try {
    const [students, feeStructures, payments] = await Promise.all([
      Student.find({ status: 'Active' }).lean(),
      FeeStructure.find().lean(),
      FeePayment.find().sort({ paidDate: -1 }).lean(),
    ]);

    const structureMap = new Map(feeStructures.map((f) => [f.className, f]));
    const paymentsMap = new Map();
    for (const p of payments) {
      const key = String(p.studentId);
      if (!paymentsMap.has(key)) paymentsMap.set(key, []);
      paymentsMap.get(key).push(p);
    }

    const ledger = students
      .map((student) => {
        const feeStructure = structureMap.get(student.className) || null;
        const studentPayments = paymentsMap.get(String(student._id)) || [];
        return {
          student,
          feeStructure,
          ...computeStudentFeeSummary(student, feeStructure, studentPayments),
          payments: studentPayments,
        };
      })
      .sort((a, b) => CLASS_LIST.indexOf(a.student.className) - CLASS_LIST.indexOf(b.student.className));

    return res.json({ ledger, feeStructures, recentPayments: payments.slice(0, 30), school: SCHOOL_INFO });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load fee oversight.', error: error.message });
  }
});

/**
 * GET /api/director/directory
 */
router.get('/directory', async (_req, res) => {
  try {
    const [students, teachers, users, enquiries, notices] = await Promise.all([
      Student.find().lean(),
      Teacher.find().sort({ employeeId: 1 }).lean(),
      User.find({ role: { $in: ['student', 'teacher', 'admin', 'director'] } })
        .select('studentId teacherId email role name profilePhoto loginId designation')
        .lean(),
      AdmissionEnquiry.find().sort({ createdAt: -1 }).lean(),
      Notice.find().sort({ isPinned: -1, createdAt: -1 }).lean(),
    ]);

    const userByStudent = new Map(users.filter((u) => u.studentId).map((u) => [String(u.studentId), u]));
    const enrichedStudents = students
      .map((s) => ({
        ...s,
        accountEmail: userByStudent.get(String(s._id))?.email || '',
        profilePhoto: s.profilePhoto || userByStudent.get(String(s._id))?.profilePhoto || '',
      }))
      .sort((a, b) => {
        const cd = CLASS_LIST.indexOf(a.className) - CLASS_LIST.indexOf(b.className);
        if (cd !== 0) return cd;
        return a.rollNo - b.rollNo;
      });

    return res.json({
      students: enrichedStudents,
      teachers,
      enquiries,
      notices,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load directory.', error: error.message });
  }
});

export default router;
