import express from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { enforcePortalAndModule } from '../middleware/systemControl.js';
import Student from '../models/Student.js';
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
  toISODateString,
} from '../config/constants.js';
import {
  buildScopedClassQuery,
  isClassAllowed,
  isSubjectAllowed,
  projectResultForTeacher,
  resolveTeacherDocForRequest,
  resolveTeacherScope,
} from '../utils/teacherScope.js';

const router = express.Router();

function escapeRegex(str) {
  return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesTargetClass(targetClassRaw, allowedLabels) {
  const raw = String(targetClassRaw || '').trim();
  if (!raw) return true;
  const targets = raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  for (const lbl of allowedLabels) {
    if (targets.includes(lbl.toLowerCase())) return true;
  }
  return false;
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
    const teacher = await resolveTeacherDocForRequest(req.user);
    const scope = await resolveTeacherScope(teacher);
    const isTeacher = req.user.role === 'teacher';

    const today = toISODateString();

    const homeworkFilter = {};
    if (isTeacher) {
      if (scope.allowedClasses.length > 0 && scope.allowedSubjects.length > 0) {
        homeworkFilter.$or = scope.allowedClasses.map((c) => ({
          className: c.className,
          section: c.section,
        }));
        homeworkFilter.subject = {
          $in: scope.allowedSubjects.map((s) => new RegExp(`^${escapeRegex(s)}$`, 'i')),
        };
      } else {
        homeworkFilter._id = null;
      }
    }

    const attendanceFilter = { date: today };
    if (isTeacher) {
      if (scope.allowedAttendanceClasses.length > 0) {
        attendanceFilter.$or = scope.allowedAttendanceClasses.map((c) => ({
          className: c.className,
          section: c.section,
        }));
      } else {
        attendanceFilter._id = null;
      }
    }

    const timetableFilter = {};
    if (isTeacher && scope.allowedClasses.length > 0) {
      timetableFilter.$or = scope.allowedClasses.map((c) => ({
        className: c.className,
        section: c.section,
      }));
    } else if (isTeacher) {
      timetableFilter._id = null;
    }

    const [homeworkCount, todayAttendanceDocs, rawNotices, timetables] = await Promise.all([
      Homework.countDocuments(homeworkFilter),
      Attendance.find(attendanceFilter).lean(),
      Notice.find({
        targetAudience: { $in: ['All', 'Teachers'] },
        ...(isTeacher
          ? { $or: [{ senderRole: { $ne: 'teacher' } }, { createdBy: req.user.name }] }
          : {}),
      })
        .sort({ isPinned: -1, createdAt: -1 })
        .limit(12)
        .lean(),
      Timetable.find(timetableFilter).lean(),
    ]);

    const notices = rawNotices
      .filter((n) => !isTeacher || matchesTargetClass(n.targetClass, scope.allowedClassLabels))
      .slice(0, 5);

    let myClassesStudentCount = 0;
    if (teacher?.classTeacherOf && teacher.classTeacherOf !== 'None') {
      const [cls, sec] = teacher.classTeacherOf.split('-');
      myClassesStudentCount = await Student.countDocuments({
        className: cls,
        section: sec || 'A',
        status: 'Active',
      });
    } else if (scope.allowedClasses.length > 0) {
      myClassesStudentCount = await Student.countDocuments({
        status: 'Active',
        $or: scope.allowedClasses.map((c) => ({ className: c.className, section: c.section })),
      });
    } else if (!isTeacher) {
      myClassesStudentCount = await Student.countDocuments({ status: 'Active' });
    }

    const markedClassesToday = todayAttendanceDocs.map((d) => `${d.className}-${d.section}`);

    // Extract teacher's today lectures strictly within their assigned classes
    const dayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    const activeDay = DAYS_OF_WEEK.includes(dayName) ? dayName : 'Monday';
    const todayLectures = [];
    for (const tt of timetables.filter((t) => t.day === activeDay)) {
      for (const p of tt.periods || []) {
        const matchesTeacher =
          !teacher ||
          p.teacherName === teacher.name ||
          (p.teacherId && String(p.teacherId) === String(teacher._id));
        if (matchesTeacher) {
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
      allowedClasses: scope.allowedClasses,
      allowedAttendanceClasses: scope.allowedAttendanceClasses,
      allowedSubjects: scope.allowedSubjects,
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
 * Strictly returns only students from classes assigned to this teacher.
 */
router.get('/students', async (req, res) => {
  try {
    const query = { status: 'Active' };

    if (req.user.role === 'teacher') {
      const teacher = await resolveTeacherDocForRequest(req.user);
      const scope = await resolveTeacherScope(teacher);
      if (scope.allowedClasses.length === 0) {
        return res.json({ students: [], allowedClasses: [] });
      }
      const check = buildScopedClassQuery(scope, req.query.className, req.query.section);
      if (!check.ok) {
        return res.status(check.status).json({ message: check.message });
      }
      query.$or = check.pairs;

      const students = await Student.find(query).sort({ className: 1, section: 1, rollNo: 1, name: 1 }).lean();
      return res.json({ students, allowedClasses: scope.allowedClasses });
    }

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
    const teacher = await resolveTeacherDocForRequest(req.user);
    const scope = await resolveTeacherScope(teacher);
    const allowedAttendanceClasses =
      req.user.role === 'teacher' ? scope.allowedAttendanceClasses : [];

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
      allowedClasses: allowedAttendanceClasses,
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
      const teacher = await resolveTeacherDocForRequest(req.user);
      const scope = await resolveTeacherScope(teacher);
      const isAllowed = scope.allowedAttendanceClasses.some(
        (a) => a.className === className && a.section === section
      );
      if (!isAllowed) {
        return res.status(403).json({
          message: `Access denied: You are only authorized to mark attendance for ${
            scope.allowedAttendanceClasses.map((a) => a.label).join(', ') || 'your assigned class'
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
 * Strictly returns only homework matching teacher's assigned classes & assigned subjects.
 */
router.get('/homework', async (req, res) => {
  try {
    const filter = {};

    if (req.user.role === 'teacher') {
      const teacher = await resolveTeacherDocForRequest(req.user);
      const scope = await resolveTeacherScope(teacher);

      if (scope.allowedClasses.length === 0 || scope.allowedSubjects.length === 0) {
        return res.json({
          homework: [],
          allowedClasses: scope.allowedClasses,
          allowedSubjects: scope.allowedSubjects,
        });
      }

      const check = buildScopedClassQuery(scope, req.query.className, req.query.section);
      if (!check.ok) {
        return res.status(check.status).json({ message: check.message });
      }
      filter.$or = check.pairs;

      if (req.query.subject) {
        if (!isSubjectAllowed(scope, req.query.subject)) {
          return res.status(403).json({
            message: `Access denied: "${req.query.subject}" is not assigned to your profile.`,
          });
        }
        filter.subject = new RegExp(`^${escapeRegex(String(req.query.subject).trim())}$`, 'i');
      } else {
        filter.subject = {
          $in: scope.allowedSubjects.map((s) => new RegExp(`^${escapeRegex(s)}$`, 'i')),
        };
      }

      const items = await Homework.find(filter).sort({ createdAt: -1 }).lean();
      return res.json({
        homework: items,
        allowedClasses: scope.allowedClasses,
        allowedSubjects: scope.allowedSubjects,
      });
    }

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

    const teacher = await resolveTeacherDocForRequest(req.user);

    if (req.user.role === 'teacher') {
      const scope = await resolveTeacherScope(teacher);
      if (!isClassAllowed(scope, className, section)) {
        return res.status(403).json({
          message: `Access denied: You can only assign homework to your assigned classes (${
            scope.allowedClasses.map((c) => c.label).join(', ') || 'None'
          }).`,
        });
      }
      if (!isSubjectAllowed(scope, subject)) {
        return res.status(403).json({
          message: `Access denied: "${subject.trim()}" is not assigned to you. Assigned subjects: ${
            scope.allowedSubjects.join(', ') || 'None'
          }.`,
        });
      }
    }

    const hw = await Homework.create({
      className,
      section,
      subject: subject.trim(),
      title: title.trim(),
      description: description.trim(),
      dueDate,
      teacherId: teacher?._id || req.user.teacherId || undefined,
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
    const existing = await Homework.findById(req.params.id).lean();
    if (!existing) return res.status(404).json({ message: 'Homework not found.' });

    if (req.user.role === 'teacher') {
      const teacher = await resolveTeacherDocForRequest(req.user);
      const scope = await resolveTeacherScope(teacher);
      const allowedOwner =
        existing.teacherId && teacher?._id
          ? String(existing.teacherId) === String(teacher._id)
          : existing.teacherName === req.user.name;

      if (
        !isClassAllowed(scope, existing.className, existing.section) ||
        !isSubjectAllowed(scope, existing.subject) ||
        !allowedOwner
      ) {
        return res.status(403).json({
          message: 'Access denied: You can only delete your own homework for assigned classes and subjects.',
        });
      }
    }

    await Homework.findByIdAndDelete(req.params.id);
    return res.json({ message: 'Homework removed.' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to delete homework.', error: error.message });
  }
});

/**
 * GET /api/teacher/results?className=Class 8&section=A&examType=Half-Yearly
 * Strictly scopes rows to assigned class AND projects only subjects assigned to this teacher.
 */
router.get('/results', async (req, res) => {
  try {
    let className = req.query.className;
    let section = req.query.section || 'A';
    const examType = req.query.examType || 'Half-Yearly';

    if (req.user.role === 'teacher') {
      const teacher = await resolveTeacherDocForRequest(req.user);
      const scope = await resolveTeacherScope(teacher);

      if (scope.allowedClasses.length === 0) {
        return res.status(403).json({
          message: 'No classes are assigned to your profile for exam marks.',
        });
      }
      if (!className) {
        className = scope.allowedClasses[0].className;
        section = scope.allowedClasses[0].section;
      } else if (!isClassAllowed(scope, className, section)) {
        return res.status(403).json({
          message: `Access denied: You can only view exam marks for your assigned classes (${scope.allowedClasses
            .map((c) => c.label)
            .join(', ')}).`,
        });
      }

      const [students, results] = await Promise.all([
        Student.find({ className, section, status: 'Active' }).sort({ rollNo: 1 }).lean(),
        ExamResult.find({ className, section, examType }).lean(),
      ]);

      const resultMap = new Map(results.map((r) => [String(r.studentId), r]));
      const rows = students.map((s) => {
        const rawResult = resultMap.get(String(s._id)) || null;
        return {
          student: s,
          result: projectResultForTeacher(rawResult, scope),
        };
      });

      return res.json({
        className,
        section,
        examType,
        rows,
        allowedClasses: scope.allowedClasses,
        allowedSubjects: scope.allowedSubjects,
      });
    }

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
 * For Teachers: validates assigned class + subjects, and merges updates into existing ExamResult
 * without erasing other teachers' subjects, returning only the teacher's scoped view.
 */
router.post('/results', async (req, res) => {
  try {
    const { studentId, className, section = 'A', examType, subjects, remarks } = req.body;
    if (!studentId || !className || !examType || !Array.isArray(subjects) || subjects.length === 0) {
      return res.status(400).json({ message: 'Student, exam type, and subject marks are required.' });
    }

    const student = await Student.findById(studentId).lean();
    if (!student) {
      return res.status(404).json({ message: 'Student not found.' });
    }

    const targetClassName = student.className;
    const targetSection = student.section;
    let scope = null;

    if (req.user.role === 'teacher') {
      const teacher = await resolveTeacherDocForRequest(req.user);
      scope = await resolveTeacherScope(teacher);

      if (!isClassAllowed(scope, targetClassName, targetSection) || !isClassAllowed(scope, className, section)) {
        return res.status(403).json({
          message: `Access denied: You can only enter marks for students in your assigned classes (${
            scope.allowedClasses.map((c) => c.label).join(', ') || 'None'
          }).`,
        });
      }

      if (scope.allowedSubjects.length === 0) {
        return res.status(403).json({
          message: 'No subjects are assigned to your profile for marks entry.',
        });
      }

      for (const sub of subjects) {
        if (!isSubjectAllowed(scope, sub?.subject)) {
          return res.status(403).json({
            message: `Access denied: Subject "${String(sub?.subject || '').trim()}" is not assigned to your profile.`,
          });
        }
      }
    }

    const cleanSubmitted = subjects.map((sub) => {
      const maxMarks = Math.max(1, Number(sub.maxMarks) || 100);
      const obtainedMarks = Math.min(maxMarks, Math.max(0, Number(sub.obtainedMarks) || 0));
      return {
        subject: String(sub.subject).trim(),
        maxMarks,
        obtainedMarks,
      };
    });

    let finalSubjects = cleanSubmitted;
    if (req.user.role === 'teacher' && scope) {
      const existingResult = await ExamResult.findOne({
        studentId,
        examType,
        academicYear: '2026-27',
      }).lean();

      if (existingResult && Array.isArray(existingResult.subjects)) {
        const submittedMap = new Map(
          cleanSubmitted.map((s) => [s.subject.toLowerCase(), s])
        );
        const keptOtherSubjects = existingResult.subjects.filter(
          (s) => !isSubjectAllowed(scope, s.subject) && !submittedMap.has(String(s.subject || '').toLowerCase())
        );
        finalSubjects = [...keptOtherSubjects, ...cleanSubmitted];
      }
    }

    const totalMax = finalSubjects.reduce((sum, s) => sum + s.maxMarks, 0);
    const totalObtained = finalSubjects.reduce((sum, s) => sum + s.obtainedMarks, 0);
    const percentage = totalMax > 0 ? Number(((totalObtained / totalMax) * 100).toFixed(2)) : 0;
    const grade = calculateGrade(percentage);

    const saved = await ExamResult.findOneAndUpdate(
      { studentId, examType, academicYear: '2026-27' },
      {
        studentId,
        className: targetClassName,
        section: targetSection,
        examType,
        academicYear: '2026-27',
        subjects: finalSubjects,
        totalMax,
        totalObtained,
        percentage,
        grade,
        remarks: remarks?.trim() || 'Consistent performance.',
        enteredBy: req.user.name,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const responseResult =
      req.user.role === 'teacher' && scope
        ? projectResultForTeacher(saved.toObject(), scope)
        : saved;

    return res.json({ message: 'Exam marks saved & grade calculated.', result: responseResult });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to save exam result.', error: error.message });
  }
});

/**
 * GET /api/teacher/timetable
 * Strictly returns ONLY this teacher's scheduled lectures within their assigned classes.
 */
router.get('/timetable', async (req, res) => {
  try {
    const teacher = await resolveTeacherDocForRequest(req.user);
    const scope = await resolveTeacherScope(teacher);
    const isTeacher = req.user.role === 'teacher';

    const filter = {};
    if (isTeacher) {
      if (scope.allowedClasses.length === 0) {
        return res.json({
          teacher,
          allowedClasses: [],
          mySchedule: DAYS_OF_WEEK.map((day) => ({ day, lectures: [] })),
          classTimetables: [],
        });
      }
      const check = buildScopedClassQuery(scope, req.query.className, req.query.section);
      if (!check.ok) {
        return res.status(check.status).json({ message: check.message });
      }
      filter.$or = check.pairs;
    } else {
      if (req.query.className) filter.className = req.query.className;
      if (req.query.section) filter.section = req.query.section;
    }

    const allTimetables = await Timetable.find(filter).lean();

    const matchesPeriodTeacher = (p) =>
      !teacher ||
      p.teacherName === teacher.name ||
      (p.teacherId && String(p.teacherId) === String(teacher._id));

    const mySchedule = DAYS_OF_WEEK.map((day) => {
      const lectures = [];
      for (const tt of allTimetables.filter((t) => t.day === day)) {
        for (const p of tt.periods || []) {
          if (matchesPeriodTeacher(p)) {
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

    // For teachers, strip out periods taught by other faculty members
    const scopedClassTimetables = isTeacher
      ? allTimetables
          .map((tt) => ({
            ...tt,
            periods: (tt.periods || []).filter(matchesPeriodTeacher),
          }))
          .filter((tt) => tt.periods.length > 0)
      : allTimetables;

    return res.json({
      teacher,
      allowedClasses: scope.allowedClasses,
      allowedSubjects: scope.allowedSubjects,
      mySchedule,
      classTimetables: scopedClassTimetables,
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
    let className = req.query.className;
    let section = req.query.section || 'A';
    const term = req.query.term || 'Term 2 (Oct–Mar)';

    let allowedClassesPayload = undefined;
    if (req.user.role === 'teacher') {
      const teacher = await resolveTeacherDocForRequest(req.user);
      const scope = await resolveTeacherScope(teacher);
      allowedClassesPayload = scope.allowedClasses;
      if (scope.allowedClasses.length === 0) {
        return res.status(403).json({
          message: 'No classes are assigned to your profile for behaviour evaluations.',
        });
      }
      if (!className) {
        className = scope.allowedClasses[0].className;
        section = scope.allowedClasses[0].section;
      } else if (!isClassAllowed(scope, className, section)) {
        return res.status(403).json({
          message: `Access denied: You can only view conduct reports for your assigned classes (${scope.allowedClasses
            .map((c) => c.label)
            .join(', ')}).`,
        });
      }
    }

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

    return res.json({
      className,
      section,
      term,
      rows,
      ...(allowedClassesPayload ? { allowedClasses: allowedClassesPayload } : {}),
    });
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

    const student = await Student.findById(studentId).lean();
    if (!student) {
      return res.status(404).json({ message: 'Student not found.' });
    }

    if (req.user.role === 'teacher') {
      const teacher = await resolveTeacherDocForRequest(req.user);
      const scope = await resolveTeacherScope(teacher);
      if (!isClassAllowed(scope, student.className, student.section) || !isClassAllowed(scope, className, section)) {
        return res.status(403).json({
          message: `Access denied: You can only evaluate conduct for students in your assigned classes (${
            scope.allowedClasses.map((c) => c.label).join(', ') || 'None'
          }).`,
        });
      }
    }

    const saved = await BehaviourReport.findOneAndUpdate(
      { studentId, term, academicYear: '2026-27' },
      {
        studentId,
        className: student.className,
        section: student.section,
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
 * Strictly returns ONLY subjects assigned to the logged-in teacher.
 */
router.get('/subjects', async (req, res) => {
  try {
    if (req.user.role === 'teacher') {
      const teacher = await resolveTeacherDocForRequest(req.user);
      const scope = await resolveTeacherScope(teacher);
      return res.json({
        subjects: scope.subjectDocs,
        allowedSubjects: scope.allowedSubjects,
        allowedClasses: scope.allowedClasses,
      });
    }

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
 * Returns Principal/School faculty notices and ONLY this teacher's sent student/parent messages.
 */
router.get('/notices', async (req, res) => {
  try {
    const isTeacher = req.user.role === 'teacher';
    const teacher = isTeacher ? await resolveTeacherDocForRequest(req.user) : null;
    const scope = isTeacher ? await resolveTeacherScope(teacher) : null;

    const [rawFacultyNotices, studentNotices] = await Promise.all([
      Notice.find({
        targetAudience: { $in: ['All', 'Teachers'] },
        senderRole: { $ne: 'teacher' },
      })
        .sort({ isPinned: -1, createdAt: -1 })
        .lean(),
      Notice.find({
        senderRole: 'teacher',
        ...(isTeacher ? { createdBy: req.user.name } : {}),
      })
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const facultyNotices =
      isTeacher && scope
        ? rawFacultyNotices.filter((n) => matchesTargetClass(n.targetClass, scope.allowedClassLabels))
        : rawFacultyNotices;

    return res.json({
      facultyNotices,
      studentNotices,
      ...(scope ? { allowedClasses: scope.allowedClasses } : {}),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load notices.', error: error.message });
  }
});

/**
 * POST /api/teacher/notices
 * Allows Teachers to send messages / notices strictly to Students / Parents in their assigned classes.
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

    let finalTargetClass = String(targetClass || '').trim();

    if (req.user.role === 'teacher') {
      const teacher = await resolveTeacherDocForRequest(req.user);
      const scope = await resolveTeacherScope(teacher);
      if (scope.allowedClasses.length === 0) {
        return res.status(403).json({
          message: 'No classes are assigned to your profile to send class notices.',
        });
      }

      if (finalTargetClass && finalTargetClass !== 'All My Classes') {
        if (!scope.allowedClassLabels.has(finalTargetClass)) {
          return res.status(403).json({
            message: `Access denied: You can only send notices to your assigned classes (${scope.allowedClasses
              .map((c) => c.label)
              .join(', ')}).`,
          });
        }
      } else {
        finalTargetClass = scope.allowedClasses.map((c) => c.label).join(', ');
      }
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
      targetClass: finalTargetClass,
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
