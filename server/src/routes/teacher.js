import express from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { enforcePortalAndModule } from '../middleware/systemControl.js';
import Student from '../models/Student.js';
import Teacher from '../models/Teacher.js';
import Attendance from '../models/Attendance.js';
import Homework from '../models/Homework.js';
import ExamResult from '../models/ExamResult.js';
import Timetable from '../models/Timetable.js';
import Notice from '../models/Notice.js';
import BehaviourReport from '../models/BehaviourReport.js';
import Subject from '../models/Subject.js';
import {
  CLASS_LIST,
  DAYS_OF_WEEK,
  calculateGrade,
  getTeacherAttendanceClasses,
  toISODateString,
} from '../config/constants.js';

const router = express.Router();

async function resolveTeacherDoc(req) {
  if (req.user.teacherId) {
    const byId = await Teacher.findById(req.user.teacherId).lean();
    if (byId) return byId;
  }
  if (req.user.loginId) {
    const byEmp = await Teacher.findOne({ employeeId: req.user.loginId }).lean();
    if (byEmp) return byEmp;
  }
  return Teacher.findOne({ email: req.user.email }).lean();
}

function resolveTeacherModule(req) {
  if (req.path.startsWith('/students')) return 'studentsDirectory';
  if (req.path.startsWith('/attendance')) return 'attendance';
  if (req.path.startsWith('/homework')) return 'homework';
  if (req.path.startsWith('/results')) return 'results';
  if (req.path.startsWith('/behaviour')) return 'behaviour';
  return null;
}

router.use(
  authenticate,
  authorize('teacher', 'admin'),
  enforcePortalAndModule('teacher', resolveTeacherModule)
);

/**
 * GET /api/teacher/dashboard
 */
router.get('/dashboard', async (req, res) => {
  try {
    const teacher = await resolveTeacherDoc(req);
    const allowedAttendanceClasses = getTeacherAttendanceClasses(teacher);

    const today = toISODateString();
    const [homeworkCount, todayAttendanceDocs, notices, timetables] = await Promise.all([
      teacher ? Homework.countDocuments({ teacherId: teacher._id }) : Homework.countDocuments(),
      Attendance.find({ date: today }).lean(),
      Notice.find({ targetAudience: { $in: ['All', 'Teachers'] } })
        .sort({ isPinned: -1, createdAt: -1 })
        .limit(5)
        .lean(),
      Timetable.find().lean(),
    ]);

    let myClassesStudentCount = 0;
    if (teacher?.classTeacherOf && teacher.classTeacherOf !== 'None') {
      const [cls, sec] = teacher.classTeacherOf.split('-');
      myClassesStudentCount = await Student.countDocuments({
        className: cls,
        section: sec || 'A',
        status: 'Active',
      });
    } else {
      myClassesStudentCount = await Student.countDocuments({ status: 'Active' });
    }

    const markedClassesToday = todayAttendanceDocs.map((d) => `${d.className}-${d.section}`);

    // Extract teacher's today lectures across timetables
    const dayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    const activeDay = DAYS_OF_WEEK.includes(dayName) ? dayName : 'Monday';
    const todayLectures = [];
    for (const tt of timetables.filter((t) => t.day === activeDay)) {
      for (const p of tt.periods) {
        if (!teacher || p.teacherName === teacher.name || (p.teacherId && String(p.teacherId) === String(teacher._id))) {
          todayLectures.push({
            className: tt.className,
            section: tt.section,
            ...p,
          });
        }
      }
    }

    return res.json({
      teacher,
      allowedAttendanceClasses,
      stats: {
        classTeacherStudents: myClassesStudentCount,
        homeworkPosted: homeworkCount,
        markedClassesTodayCount: markedClassesToday.length,
        todayLecturesCount: todayLectures.length,
      },
      markedClassesToday,
      todayLectures: todayLectures.sort((a, b) => a.periodNo - b.periodNo),
      notices,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load teacher dashboard.', error: error.message });
  }
});

/**
 * GET /api/teacher/students?className=Class 8&section=A
 */
router.get('/students', async (req, res) => {
  try {
    const query = { status: 'Active' };
    if (req.query.className) query.className = req.query.className;
    if (req.query.section) query.section = req.query.section;

    const students = await Student.find(query).sort({ rollNo: 1, name: 1 }).lean();
    return res.json({ students });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch class roster.', error: error.message });
  }
});

/**
 * GET /api/teacher/attendance?className=Class 8&section=A&date=2026-12-11
 */
router.get('/attendance', async (req, res) => {
  try {
    const teacher = await resolveTeacherDoc(req);
    const allowedAttendanceClasses =
      req.user.role === 'teacher' ? getTeacherAttendanceClasses(teacher) : [];

    let className = req.query.className;
    let section = req.query.section || 'A';

    if (req.user.role === 'teacher') {
      if (allowedAttendanceClasses.length === 0) {
        return res.status(403).json({
          message: 'No class has been assigned to your profile for marking attendance.',
        });
      }
      if (!className) {
        className = allowedAttendanceClasses[0].className;
        section = allowedAttendanceClasses[0].section;
      } else {
        const isAllowed = allowedAttendanceClasses.some(
          (a) => a.className === className && a.section === section
        );
        if (!isAllowed) {
          return res.status(403).json({
            message: `You can only view & mark attendance for your assigned class (${allowedAttendanceClasses
              .map((a) => a.label)
              .join(', ')}).`,
          });
        }
      }
    }

    const date = req.query.date || toISODateString();
    if (!className) {
      return res.status(400).json({ message: 'className is required.' });
    }

    const [students, existing] = await Promise.all([
      Student.find({ className, section, status: 'Active' }).sort({ rollNo: 1 }).lean(),
      Attendance.findOne({ className, section, date }).lean(),
    ]);

    const statusMap = new Map();
    if (existing) {
      for (const rec of existing.records) {
        statusMap.set(String(rec.studentId), { status: rec.status, remarks: rec.remarks || '' });
      }
    }

    const roster = students.map((student) => {
      const saved = statusMap.get(String(student._id));
      return {
        studentId: student._id,
        admissionNo: student.admissionNo,
        rollNo: student.rollNo,
        name: student.name,
        fatherName: student.fatherName,
        profilePhoto: student.profilePhoto || '',
        status: saved ? (saved.status === 'Absent' ? 'Absent' : 'Present') : 'Present',
        remarks: saved ? saved.remarks : '',
      };
    });

    return res.json({
      date,
      className,
      section,
      allowedAttendanceClasses,
      alreadyMarked: Boolean(existing),
      markedByName: existing?.markedByName || null,
      roster,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load attendance sheet.', error: error.message });
  }
});

/**
 * POST /api/teacher/attendance
 */
router.post('/attendance', async (req, res) => {
  try {
    const { date, className, section = 'A', records } = req.body;
    if (!date || !className || !Array.isArray(records) || records.length === 0) {
      return res.status(400).json({ message: 'Date, class, and attendance records are required.' });
    }

    if (req.user.role === 'teacher') {
      const teacher = await resolveTeacherDoc(req);
      const allowedAttendanceClasses = getTeacherAttendanceClasses(teacher);
      const isAllowed = allowedAttendanceClasses.some(
        (a) => a.className === className && a.section === section
      );
      if (!isAllowed) {
        return res.status(403).json({
          message: `Access denied: You are only authorized to mark attendance for ${
            allowedAttendanceClasses.map((a) => a.label).join(', ') || 'your assigned class'
          }.`,
        });
      }
    }

    const doc = await Attendance.findOneAndUpdate(
      { date, className, section },
      {
        date,
        className,
        section,
        records: records.map((r) => ({
          studentId: r.studentId,
          status: r.status === 'Absent' ? 'Absent' : 'Present',
          remarks: r.remarks || '',
        })),
        markedBy: req.user._id,
        markedByName: req.user.name,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return res.json({ message: `Attendance saved for ${className}-${section} (${date}).`, attendance: doc });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to save attendance.', error: error.message });
  }
});

/**
 * GET /api/teacher/homework
 */
router.get('/homework', async (req, res) => {
  try {
    const filter = {};
    if (req.query.className) filter.className = req.query.className;
    if (req.query.section) filter.section = req.query.section;
    const items = await Homework.find(filter).sort({ createdAt: -1 }).lean();
    return res.json({ homework: items });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load homework.', error: error.message });
  }
});

/**
 * POST /api/teacher/homework
 */
router.post('/homework', async (req, res) => {
  try {
    const { className, section = 'A', subject, title, description, dueDate } = req.body;
    if (!className || !subject?.trim() || !title?.trim() || !description?.trim() || !dueDate) {
      return res.status(400).json({ message: 'All homework fields are required.' });
    }

    const hw = await Homework.create({
      className,
      section,
      subject: subject.trim(),
      title: title.trim(),
      description: description.trim(),
      dueDate,
      teacherId: req.user.teacherId || undefined,
      teacherName: req.user.name,
    });

    return res.status(201).json({ message: 'Homework posted successfully.', homework: hw });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to post homework.', error: error.message });
  }
});

/**
 * DELETE /api/teacher/homework/:id
 */
router.delete('/homework/:id', async (req, res) => {
  try {
    await Homework.findByIdAndDelete(req.params.id);
    return res.json({ message: 'Homework removed.' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to delete homework.', error: error.message });
  }
});

/**
 * GET /api/teacher/results?className=Class 8&section=A&examType=Half-Yearly
 */
router.get('/results', async (req, res) => {
  try {
    const { className, section = 'A', examType = 'Half-Yearly' } = req.query;
    if (!className) {
      return res.status(400).json({ message: 'className is required.' });
    }

    const [students, results] = await Promise.all([
      Student.find({ className, section, status: 'Active' }).sort({ rollNo: 1 }).lean(),
      ExamResult.find({ className, section, examType }).lean(),
    ]);

    const resultMap = new Map(results.map((r) => [String(r.studentId), r]));
    const rows = students.map((s) => ({
      student: s,
      result: resultMap.get(String(s._id)) || null,
    }));

    return res.json({ className, section, examType, rows, classList: CLASS_LIST });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load exam results.', error: error.message });
  }
});

/**
 * POST /api/teacher/results
 * Upserts marks for a student and calculates total, percentage, and grade.
 */
router.post('/results', async (req, res) => {
  try {
    const { studentId, className, section = 'A', examType, subjects, remarks } = req.body;
    if (!studentId || !className || !examType || !Array.isArray(subjects) || subjects.length === 0) {
      return res.status(400).json({ message: 'Student, exam type, and subject marks are required.' });
    }

    let totalMax = 0;
    let totalObtained = 0;
    const cleanSubjects = subjects.map((sub) => {
      const maxMarks = Math.max(1, Number(sub.maxMarks) || 100);
      const obtainedMarks = Math.min(maxMarks, Math.max(0, Number(sub.obtainedMarks) || 0));
      totalMax += maxMarks;
      totalObtained += obtainedMarks;
      return {
        subject: String(sub.subject).trim(),
        maxMarks,
        obtainedMarks,
      };
    });

    const percentage = Number(((totalObtained / totalMax) * 100).toFixed(2));
    const grade = calculateGrade(percentage);

    const saved = await ExamResult.findOneAndUpdate(
      { studentId, examType, academicYear: '2026-27' },
      {
        studentId,
        className,
        section,
        examType,
        academicYear: '2026-27',
        subjects: cleanSubjects,
        totalMax,
        totalObtained,
        percentage,
        grade,
        remarks: remarks?.trim() || 'Consistent performance.',
        enteredBy: req.user.name,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return res.json({ message: 'Exam marks saved & grade calculated.', result: saved });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to save exam result.', error: error.message });
  }
});

/**
 * GET /api/teacher/timetable
 */
router.get('/timetable', async (req, res) => {
  try {
    const teacher = req.user.teacherId
      ? await Teacher.findById(req.user.teacherId).lean()
      : await Teacher.findOne({ email: req.user.email }).lean();

    const filter = {};
    if (req.query.className) filter.className = req.query.className;
    if (req.query.section) filter.section = req.query.section;

    const allTimetables = await Timetable.find(filter).lean();

    // Also build a teacher-specific schedule grouped by day
    const mySchedule = DAYS_OF_WEEK.map((day) => {
      const lectures = [];
      for (const tt of allTimetables.filter((t) => t.day === day)) {
        for (const p of tt.periods) {
          if (!teacher || p.teacherName === teacher.name || (p.teacherId && String(p.teacherId) === String(teacher._id))) {
            lectures.push({
              className: tt.className,
              section: tt.section,
              ...p,
            });
          }
        }
      }
      return { day, lectures: lectures.sort((a, b) => a.periodNo - b.periodNo) };
    });

    return res.json({
      teacher,
      mySchedule,
      classTimetables: allTimetables,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch timetable.', error: error.message });
  }
});

/**
 * GET /api/teacher/behaviour?className=Class 8&section=A&term=Term 2 (Oct–Mar)
 */
router.get('/behaviour', async (req, res) => {
  try {
    const { className, section = 'A', term = 'Term 2 (Oct–Mar)' } = req.query;
    if (!className) {
      return res.status(400).json({ message: 'className is required.' });
    }

    const [students, reports] = await Promise.all([
      Student.find({ className, section, status: 'Active' }).sort({ rollNo: 1 }).lean(),
      BehaviourReport.find({ className, section, term }).lean(),
    ]);

    const reportMap = new Map(reports.map((r) => [String(r.studentId), r]));
    const rows = students.map((s) => ({
      student: s,
      report: reportMap.get(String(s._id)) || null,
    }));

    return res.json({ className, section, term, rows });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load behaviour reports.', error: error.message });
  }
});

/**
 * POST /api/teacher/behaviour
 */
router.post('/behaviour', async (req, res) => {
  try {
    const {
      studentId,
      className,
      section = 'A',
      term = 'Term 2 (Oct–Mar)',
      punctuality,
      classroomConduct,
      uniformAndNeatness,
      homeworkRegularity,
      peerInteraction,
      coCurricular,
      overallConductGrade,
      strengths,
      improvementAreas,
      teacherRemarks,
    } = req.body;

    if (!studentId || !className) {
      return res.status(400).json({ message: 'Student and class are required.' });
    }

    const saved = await BehaviourReport.findOneAndUpdate(
      { studentId, term, academicYear: '2026-27' },
      {
        studentId,
        className,
        section,
        academicYear: '2026-27',
        term,
        reportDate: toISODateString(),
        punctuality,
        classroomConduct,
        uniformAndNeatness,
        homeworkRegularity,
        peerInteraction,
        coCurricular: coCurricular?.trim() || '',
        overallConductGrade,
        strengths: strengths?.trim() || '',
        improvementAreas: improvementAreas?.trim() || '',
        teacherRemarks: teacherRemarks?.trim() || '',
        enteredBy: req.user.name,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return res.json({ message: 'Student behaviour & conduct report saved.', report: saved });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to save behaviour report.', error: error.message });
  }
});

/**
 * GET /api/teacher/subjects
 */
router.get('/subjects', async (_req, res) => {
  try {
    const subjects = await Subject.find({ isActive: true })
      .populate('assignedTeacherIds', 'name employeeId')
      .sort({ name: 1 })
      .lean();
    return res.json({ subjects });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch subjects.', error: error.message });
  }
});

/**
 * GET /api/teacher/notices
 * Returns Principal/School faculty notices and student/parent notices posted by teachers.
 */
router.get('/notices', async (_req, res) => {
  try {
    const [facultyNotices, studentNotices] = await Promise.all([
      Notice.find({ targetAudience: { $in: ['All', 'Teachers'] } })
        .sort({ isPinned: -1, createdAt: -1 })
        .lean(),
      Notice.find({ senderRole: 'teacher' })
        .sort({ createdAt: -1 })
        .lean(),
    ]);
    return res.json({ facultyNotices, studentNotices });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load notices.', error: error.message });
  }
});

/**
 * POST /api/teacher/notices
 * Allows Teachers to send messages / notices to Students, Parents, or All.
 */
router.post('/notices', async (req, res) => {
  try {
    const {
      title,
      content,
      category = 'Circular',
      targetAudience = 'Students',
      priority = 'Normal',
      targetClass = '',
      eventDate = toISODateString(),
    } = req.body || {};

    if (!title?.trim() || !content?.trim()) {
      return res.status(400).json({ message: 'Notice title and message are required.' });
    }

    const allowedAudience = ['All', 'Students', 'Parents'].includes(targetAudience)
      ? targetAudience
      : 'Students';

    const notice = await Notice.create({
      title: title.trim(),
      content: content.trim(),
      category,
      targetAudience: allowedAudience,
      priority,
      isBroadcast: true,
      senderRole: 'teacher',
      targetClass: String(targetClass || '').trim(),
      eventDate,
      isPinned: priority === 'Urgent',
      createdBy: req.user.name,
    });

    return res.status(201).json({ message: 'Message sent to students & parents.', notice });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to publish message.', error: error.message });
  }
});

/**
 * DELETE /api/teacher/notices/:id
 */
router.delete('/notices/:id', async (req, res) => {
  try {
    const notice = await Notice.findById(req.params.id);
    if (!notice) return res.status(404).json({ message: 'Notice not found.' });
    if (notice.senderRole !== 'teacher' || (req.user.role === 'teacher' && notice.createdBy !== req.user.name)) {
      return res.status(403).json({ message: 'You can only delete notices you sent.' });
    }
    await Notice.findByIdAndDelete(req.params.id);
    return res.json({ message: 'Message removed.' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to delete message.', error: error.message });
  }
});

export default router;
