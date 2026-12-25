import express from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { enforcePortalAndModule } from '../middleware/systemControl.js';
import { uploadGalleryImage } from '../middleware/upload.js';
import User from '../models/User.js';
import Student from '../models/Student.js';
import Teacher from '../models/Teacher.js';
import Attendance from '../models/Attendance.js';
import FeeStructure from '../models/FeeStructure.js';
import FeePayment from '../models/FeePayment.js';
import AdmissionEnquiry from '../models/AdmissionEnquiry.js';
import Notice from '../models/Notice.js';
import GalleryPhoto from '../models/GalleryPhoto.js';
import Timetable from '../models/Timetable.js';
import {
  CLASS_LIST,
  DAYS_OF_WEEK,
  ENQUIRY_STATUSES,
  SCHOOL_INFO,
  SECTIONS,
  computeStudentFeeSummary,
  toISODateString,
} from '../config/constants.js';

const router = express.Router();

function resolveAdminModule(req) {
  if (req.path.startsWith('/students')) return 'studentsDirectory';
  if (req.path.startsWith('/teachers')) return 'teachersDirectory';
  if (req.path.startsWith('/attendance')) return 'attendance';
  if (req.path.startsWith('/fees') || req.path.startsWith('/fee-structures')) return 'fees';
  if (req.path.startsWith('/notices') || req.path.startsWith('/gallery')) return 'noticesAndCms';
  if (req.path.startsWith('/enquiries')) return 'admissionsCrm';
  return null;
}

router.use(authenticate, authorize('admin'), enforcePortalAndModule('admin', resolveAdminModule));

/**
 * GET /api/admin/dashboard
 */
router.get('/dashboard', async (_req, res) => {
  try {
    const today = toISODateString();
    const [
      students,
      teacherCount,
      todayAttendanceDocs,
      latestAttendanceDoc,
      feeStructures,
      payments,
      enquiries,
      noticesCount,
      galleryCount,
    ] = await Promise.all([
      Student.find({ status: 'Active' }).lean(),
      Teacher.countDocuments({ status: 'Active' }),
      Attendance.find({ date: today }).lean(),
      Attendance.findOne().sort({ date: -1 }).lean(),
      FeeStructure.find().lean(),
      FeePayment.find().sort({ paidDate: -1 }).lean(),
      AdmissionEnquiry.find().sort({ createdAt: -1 }).lean(),
      Notice.countDocuments(),
      GalleryPhoto.countDocuments(),
    ]);

    // Calculate today's attendance % (or most recent marked school day if today not yet marked)
    const activeAttendanceDocs =
      todayAttendanceDocs.length > 0
        ? todayAttendanceDocs
        : latestAttendanceDoc
        ? await Attendance.find({ date: latestAttendanceDoc.date }).lean()
        : [];
    const attendanceDateUsed =
      todayAttendanceDocs.length > 0 ? today : latestAttendanceDoc?.date || today;

    let presentCount = 0;
    let lateCount = 0;
    let absentCount = 0;
    let totalMarked = 0;
    for (const doc of activeAttendanceDocs) {
      for (const rec of doc.records) {
        totalMarked += 1;
        if (rec.status === 'Present') presentCount += 1;
        else if (rec.status === 'Late') lateCount += 1;
        else absentCount += 1;
      }
    }
    const todayAttendancePct =
      totalMarked > 0 ? Number((((presentCount + lateCount) / totalMarked) * 100).toFixed(1)) : 0;

    // Fee summary across all active students
    const structureMap = new Map(feeStructures.map((f) => [f.className, f]));
    const paymentsByStudent = new Map();
    for (const p of payments) {
      const key = String(p.studentId);
      if (!paymentsByStudent.has(key)) paymentsByStudent.set(key, []);
      paymentsByStudent.get(key).push(p);
    }

    let totalFeeCollected = 0;
    let totalPendingDues = 0;
    for (const st of students) {
      const stPayments = paymentsByStudent.get(String(st._id)) || [];
      const summary = computeStudentFeeSummary(st, structureMap.get(st.className), stPayments);
      totalFeeCollected += summary.totalPaid;
      totalPendingDues += summary.pendingDue;
    }

    // Monthly fee collection chart (Apr - Dec 2026)
    const monthLabels = [
      { key: '2026-04', label: 'Apr' },
      { key: '2026-05', label: 'May' },
      { key: '2026-06', label: 'Jun' },
      { key: '2026-07', label: 'Jul' },
      { key: '2026-08', label: 'Aug' },
      { key: '2026-09', label: 'Sep' },
      { key: '2026-10', label: 'Oct' },
      { key: '2026-11', label: 'Nov' },
      { key: '2026-12', label: 'Dec' },
    ];
    const monthlyTotals = new Map(monthLabels.map((m) => [m.key, 0]));
    for (const p of payments) {
      const ym = String(p.paidDate || '').slice(0, 7);
      if (monthlyTotals.has(ym)) {
        monthlyTotals.set(ym, monthlyTotals.get(ym) + (p.totalAmount || 0));
      }
    }
    const monthlyFeeCollection = monthLabels.map((m) => ({
      month: m.label,
      amount: monthlyTotals.get(m.key) || 0,
    }));

    // Enrollment by wing (Nursery to Class 8)
    const wingCounts = {
      'Pre-Primary (Nur-UKG)': 0,
      'Junior Primary (1-2)': 0,
      'Preparatory (3-5)': 0,
      'Middle (6-8)': 0,
    };
    for (const st of students) {
      if (['Nursery', 'LKG', 'UKG'].includes(st.className)) wingCounts['Pre-Primary (Nur-UKG)'] += 1;
      else if (['Class 1', 'Class 2'].includes(st.className))
        wingCounts['Junior Primary (1-2)'] += 1;
      else if (['Class 3', 'Class 4', 'Class 5'].includes(st.className))
        wingCounts['Preparatory (3-5)'] += 1;
      else wingCounts['Middle (6-8)'] += 1;
    }
    const enrollmentByWing = Object.entries(wingCounts).map(([wing, count]) => ({ wing, count }));

    // Enquiry breakdown
    const enquiryBreakdown = ENQUIRY_STATUSES.map((status) => ({
      status,
      count: enquiries.filter((e) => e.status === status).length,
    }));

    return res.json({
      kpis: {
        totalStudents: students.length,
        totalTeachers: teacherCount,
        todayAttendancePct,
        attendanceDateUsed,
        presentCount,
        absentCount,
        lateCount,
        totalMarked,
        totalFeeCollected,
        totalPendingDues,
        newEnquiriesCount: enquiries.filter((e) => e.status === 'New').length,
        totalEnquiriesCount: enquiries.length,
        noticesCount,
        galleryCount,
      },
      monthlyFeeCollection,
      enrollmentByWing,
      enquiryBreakdown,
      recentEnquiries: enquiries.slice(0, 5),
      recentPayments: payments.slice(0, 5),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load admin dashboard.', error: error.message });
  }
});

async function attachStudentAccountEmails(students) {
  if (!students.length) return students;
  const studentIds = students.map((s) => s._id);
  const linkedUsers = await User.find({ studentId: { $in: studentIds } })
    .select('studentId email profilePhoto')
    .lean();
  const userMap = new Map(linkedUsers.map((u) => [String(u.studentId), u]));
  return students.map((s) => ({
    ...s,
    accountEmail: userMap.get(String(s._id))?.email || '',
    profilePhoto: s.profilePhoto || userMap.get(String(s._id))?.profilePhoto || '',
  }));
}

// ======================== STUDENTS CRUD ========================
router.get('/students', async (req, res) => {
  try {
    const { className, section, search, status } = req.query;
    const query = {};
    if (className && className !== 'All') query.className = className;
    if (section && section !== 'All') query.section = section;
    if (status && status !== 'All') query.status = status;
    if (search?.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [
        { name: regex },
        { admissionNo: regex },
        { fatherName: regex },
        { villageOrSector: regex },
        { contactNo: regex },
      ];
    }

    const students = await Student.find(query).lean();
    students.sort((a, b) => {
      const classDiff = CLASS_LIST.indexOf(a.className) - CLASS_LIST.indexOf(b.className);
      if (classDiff !== 0) return classDiff;
      if (a.section !== b.section) return a.section.localeCompare(b.section);
      return a.rollNo - b.rollNo;
    });

    const enriched = await attachStudentAccountEmails(students);
    return res.json({ students: enriched });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load students.', error: error.message });
  }
});

router.post('/students', async (req, res) => {
  try {
    const {
      admissionNo,
      rollNo,
      name,
      className,
      section = 'A',
      gender = 'Male',
      dob = '',
      bloodGroup = 'B+',
      fatherName,
      motherName = '',
      contactNo,
      villageOrSector,
      status = 'Active',
      profilePhoto = '',
      accountEmail,
      newPassword,
    } = req.body;

    if (!admissionNo?.trim() || !name?.trim() || !className || !fatherName?.trim() || !contactNo?.trim() || !villageOrSector?.trim()) {
      return res.status(400).json({ message: 'Please fill all required student fields.' });
    }

    if (newPassword && String(newPassword).trim().length < 6) {
      return res.status(400).json({ message: 'Login password must be at least 6 characters.' });
    }

    const cleanAdmNo = admissionNo.trim();
    const exists = await Student.findOne({ admissionNo: cleanAdmNo });
    if (exists) {
      return res.status(409).json({ message: `Admission No. ${cleanAdmNo} already exists.` });
    }

    const studentEmail = accountEmail?.trim()
      ? accountEmail.trim().toLowerCase()
      : `${cleanAdmNo.toLowerCase().replace(/[^a-z0-9]/g, '')}@student.lotusconventschool.in`;

    const emailExists = await User.findOne({ email: studentEmail });
    if (emailExists) {
      return res.status(409).json({ message: `Email ${studentEmail} is already linked to another user.` });
    }

    const student = await Student.create({
      admissionNo: cleanAdmNo,
      rollNo: Number(rollNo) || 1,
      name: name.trim(),
      className,
      section,
      gender,
      dob: String(dob || '').trim(),
      bloodGroup: String(bloodGroup || 'B+').trim(),
      fatherName: fatherName.trim(),
      motherName: motherName.trim(),
      contactNo: contactNo.trim(),
      villageOrSector: villageOrSector.trim(),
      profilePhoto: String(profilePhoto || '').trim(),
      status,
    });

    const user = await User.create({
      name: student.name,
      email: studentEmail,
      loginId: student.admissionNo,
      password: newPassword?.trim() || process.env.DEFAULT_STUDENT_PASSWORD || 'Lotus@Student2026',
      role: 'student',
      designation: `${student.className}-${student.section}`,
      profilePhoto: student.profilePhoto,
      studentId: student._id,
    });

    student.userId = user._id;
    await student.save();

    return res.status(201).json({
      message: 'Student added successfully.',
      student: { ...student.toObject(), accountEmail: user.email },
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to create student.', error: error.message });
  }
});

router.put('/students/:id', async (req, res) => {
  try {
    const existingStudent = await Student.findById(req.params.id);
    if (!existingStudent) return res.status(404).json({ message: 'Student not found.' });

    const {
      admissionNo,
      rollNo,
      name,
      className,
      section,
      gender,
      dob,
      bloodGroup,
      fatherName,
      motherName,
      contactNo,
      villageOrSector,
      profilePhoto,
      status,
      accountEmail,
      email,
      newPassword,
    } = req.body || {};

    if (newPassword !== undefined && String(newPassword).trim() !== '' && String(newPassword).trim().length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters.' });
    }

    const cleanAdmNo = admissionNo !== undefined ? String(admissionNo).trim() : existingStudent.admissionNo;
    if (cleanAdmNo !== existingStudent.admissionNo) {
      const admExists = await Student.findOne({ admissionNo: cleanAdmNo, _id: { $ne: existingStudent._id } });
      if (admExists) {
        return res.status(409).json({ message: `Admission No. ${cleanAdmNo} already exists.` });
      }
    }

    const userLookupQuery = [
      ...(existingStudent.userId ? [{ _id: existingStudent.userId }] : []),
      { studentId: existingStudent._id },
      { loginId: existingStudent.admissionNo },
    ];
    let linkedUser = await User.findOne({ $or: userLookupQuery });

    const requestedEmail = accountEmail !== undefined ? accountEmail : email;
    let nextEmail = linkedUser?.email || `${cleanAdmNo.toLowerCase().replace(/[^a-z0-9]/g, '')}@student.lotusconventschool.in`;
    if (requestedEmail !== undefined && String(requestedEmail).trim()) {
      nextEmail = String(requestedEmail).trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
        return res.status(400).json({ message: 'Please enter a valid account email address.' });
      }
      const emailOwner = await User.findOne({
        email: nextEmail,
        ...(linkedUser ? { _id: { $ne: linkedUser._id } } : {}),
      });
      if (emailOwner) {
        return res.status(409).json({ message: `Email ${nextEmail} is already linked to another user.` });
      }
    }

    const prevAdmNo = existingStudent.admissionNo;
    if (admissionNo !== undefined && cleanAdmNo) existingStudent.admissionNo = cleanAdmNo;
    if (rollNo !== undefined) existingStudent.rollNo = Number(rollNo) || existingStudent.rollNo;
    if (name !== undefined && String(name).trim()) existingStudent.name = String(name).trim();
    if (className !== undefined) existingStudent.className = className;
    if (section !== undefined) existingStudent.section = section;
    if (gender !== undefined) existingStudent.gender = gender;
    if (dob !== undefined) existingStudent.dob = String(dob).trim();
    if (bloodGroup !== undefined) existingStudent.bloodGroup = String(bloodGroup).trim();
    if (fatherName !== undefined && String(fatherName).trim()) existingStudent.fatherName = String(fatherName).trim();
    if (motherName !== undefined) existingStudent.motherName = String(motherName).trim();
    if (contactNo !== undefined && String(contactNo).trim()) existingStudent.contactNo = String(contactNo).trim();
    if (villageOrSector !== undefined && String(villageOrSector).trim()) existingStudent.villageOrSector = String(villageOrSector).trim();
    if (profilePhoto !== undefined) existingStudent.profilePhoto = String(profilePhoto).trim();
    if (status !== undefined) existingStudent.status = status;

    await existingStudent.save();

    if (linkedUser) {
      linkedUser.name = existingStudent.name;
      linkedUser.loginId = existingStudent.admissionNo;
      linkedUser.designation = `${existingStudent.className}-${existingStudent.section}`;
      linkedUser.isActive = existingStudent.status === 'Active';
      linkedUser.studentId = existingStudent._id;
      linkedUser.email = nextEmail;
      if (profilePhoto !== undefined) {
        linkedUser.profilePhoto = existingStudent.profilePhoto;
      }
      if (newPassword && String(newPassword).trim()) {
        linkedUser.password = String(newPassword).trim();
      }
      await linkedUser.save();
    } else {
      linkedUser = await User.create({
        name: existingStudent.name,
        email: nextEmail,
        loginId: existingStudent.admissionNo || prevAdmNo,
        password: newPassword?.trim() || process.env.DEFAULT_STUDENT_PASSWORD || 'Lotus@Student2026',
        role: 'student',
        designation: `${existingStudent.className}-${existingStudent.section}`,
        profilePhoto: existingStudent.profilePhoto || '',
        studentId: existingStudent._id,
        isActive: existingStudent.status === 'Active',
      });
    }

    if (!existingStudent.userId || String(existingStudent.userId) !== String(linkedUser._id)) {
      existingStudent.userId = linkedUser._id;
      await existingStudent.save();
    }

    return res.json({
      message: newPassword?.trim()
        ? 'Student profile & login password updated.'
        : 'Student profile updated.',
      student: { ...existingStudent.toObject(), accountEmail: linkedUser.email },
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update student.', error: error.message });
  }
});

router.delete('/students/:id', async (req, res) => {
  try {
    const student = await Student.findByIdAndDelete(req.params.id);
    if (!student) return res.status(404).json({ message: 'Student not found.' });
    if (student.userId) {
      await User.findByIdAndDelete(student.userId);
    }
    return res.json({ message: 'Student record removed.' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to delete student.', error: error.message });
  }
});

// ======================== TEACHERS CRUD ========================
router.get('/teachers', async (_req, res) => {
  try {
    const teachers = await Teacher.find().sort({ employeeId: 1 }).lean();
    return res.json({ teachers });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load teachers.', error: error.message });
  }
});

router.post('/teachers', async (req, res) => {
  try {
    const {
      employeeId,
      name,
      email,
      phone,
      qualification,
      subjects = [],
      assignedClasses = [],
      classTeacherOf = 'None',
      experienceYears = 3,
      joiningDate = toISODateString(),
      profilePhoto = '',
      status = 'Active',
      newPassword,
    } = req.body;

    if (!employeeId?.trim() || !name?.trim() || !email?.trim() || !phone?.trim() || !qualification?.trim()) {
      return res.status(400).json({ message: 'Please complete all required teacher fields.' });
    }

    if (newPassword && String(newPassword).trim().length < 6) {
      return res.status(400).json({ message: 'Login password must be at least 6 characters.' });
    }

    const cleanEmpId = employeeId.trim();
    const cleanEmail = email.trim().toLowerCase();

    const [existingTeacher, existingUser] = await Promise.all([
      Teacher.findOne({ $or: [{ employeeId: cleanEmpId }, { email: cleanEmail }] }),
      User.findOne({ $or: [{ loginId: cleanEmpId }, { email: cleanEmail }] }),
    ]);
    if (existingTeacher || existingUser) {
      return res.status(409).json({ message: 'Employee ID or email already exists.' });
    }

    const cleanSubjects = Array.isArray(subjects)
      ? subjects.map((s) => s.trim()).filter(Boolean)
      : String(subjects)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

    const cleanClasses = Array.isArray(assignedClasses)
      ? assignedClasses.map((s) => s.trim()).filter(Boolean)
      : String(assignedClasses)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

    const teacher = await Teacher.create({
      employeeId: cleanEmpId,
      name: name.trim(),
      email: cleanEmail,
      phone: phone.trim(),
      qualification: qualification.trim(),
      subjects: cleanSubjects,
      assignedClasses: cleanClasses,
      classTeacherOf: classTeacherOf || 'None',
      experienceYears: Number(experienceYears) || 1,
      joiningDate,
      profilePhoto: String(profilePhoto || '').trim(),
      status,
    });

    const user = await User.create({
      name: teacher.name,
      email: teacher.email,
      loginId: teacher.employeeId,
      password: newPassword?.trim() || process.env.DEFAULT_TEACHER_PASSWORD || 'Lotus@Teacher2026',
      role: 'teacher',
      designation: classTeacherOf && classTeacherOf !== 'None' ? `Class Teacher (${classTeacherOf})` : 'Subject Teacher',
      profilePhoto: teacher.profilePhoto,
      teacherId: teacher._id,
    });

    teacher.userId = user._id;
    await teacher.save();

    return res.status(201).json({ message: 'Teacher added successfully.', teacher });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to create teacher.', error: error.message });
  }
});

router.put('/teachers/:id', async (req, res) => {
  try {
    const existingTeacher = await Teacher.findById(req.params.id);
    if (!existingTeacher) return res.status(404).json({ message: 'Teacher not found.' });

    const {
      employeeId,
      name,
      email,
      phone,
      qualification,
      subjects,
      assignedClasses,
      classTeacherOf,
      experienceYears,
      joiningDate,
      profilePhoto,
      status,
      newPassword,
    } = req.body || {};

    if (newPassword !== undefined && String(newPassword).trim() !== '' && String(newPassword).trim().length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters.' });
    }

    const prevEmpId = existingTeacher.employeeId;
    const prevEmail = existingTeacher.email;
    const nextEmpId = employeeId !== undefined ? String(employeeId).trim() : existingTeacher.employeeId;
    const nextEmail = email !== undefined ? String(email).trim().toLowerCase() : existingTeacher.email;

    if (nextEmpId !== prevEmpId) {
      const empTaken = await Teacher.findOne({ employeeId: nextEmpId, _id: { $ne: existingTeacher._id } });
      if (empTaken) {
        return res.status(409).json({ message: `Employee ID ${nextEmpId} already exists.` });
      }
    }
    if (nextEmail !== prevEmail) {
      const emailTaken = await Teacher.findOne({ email: nextEmail, _id: { $ne: existingTeacher._id } });
      if (emailTaken) {
        return res.status(409).json({ message: `Email ${nextEmail} already belongs to another teacher.` });
      }
    }

    const userLookup = [
      ...(existingTeacher.userId ? [{ _id: existingTeacher.userId }] : []),
      { teacherId: existingTeacher._id },
      { loginId: prevEmpId },
      { email: prevEmail },
    ];
    let linkedUser = await User.findOne({ $or: userLookup });

    if (nextEmail !== prevEmail || nextEmpId !== prevEmpId) {
      const conflictUser = await User.findOne({
        $or: [{ email: nextEmail }, { loginId: nextEmpId }],
        ...(linkedUser ? { _id: { $ne: linkedUser._id } } : {}),
      });
      if (conflictUser) {
        return res.status(409).json({ message: 'Email or Employee ID already belongs to another ERP account.' });
      }
    }

    if (employeeId !== undefined && nextEmpId) existingTeacher.employeeId = nextEmpId;
    if (name !== undefined && String(name).trim()) existingTeacher.name = String(name).trim();
    if (email !== undefined && nextEmail) existingTeacher.email = nextEmail;
    if (phone !== undefined && String(phone).trim()) existingTeacher.phone = String(phone).trim();
    if (qualification !== undefined && String(qualification).trim()) {
      existingTeacher.qualification = String(qualification).trim();
    }
    if (subjects !== undefined) {
      existingTeacher.subjects = Array.isArray(subjects)
        ? subjects.map((s) => String(s).trim()).filter(Boolean)
        : String(subjects).split(',').map((s) => s.trim()).filter(Boolean);
    }
    if (assignedClasses !== undefined) {
      existingTeacher.assignedClasses = Array.isArray(assignedClasses)
        ? assignedClasses.map((s) => String(s).trim()).filter(Boolean)
        : String(assignedClasses).split(',').map((s) => s.trim()).filter(Boolean);
    }
    if (classTeacherOf !== undefined) {
      existingTeacher.classTeacherOf = String(classTeacherOf).trim() || 'None';
    }
    if (experienceYears !== undefined && experienceYears !== '') {
      existingTeacher.experienceYears = Math.max(0, Number(experienceYears) || 0);
    }
    if (joiningDate !== undefined) existingTeacher.joiningDate = String(joiningDate).trim();
    if (profilePhoto !== undefined) existingTeacher.profilePhoto = String(profilePhoto).trim();
    if (status !== undefined) existingTeacher.status = status;

    await existingTeacher.save();

    const nextDesignation =
      existingTeacher.classTeacherOf && existingTeacher.classTeacherOf !== 'None'
        ? `Class Teacher (${existingTeacher.classTeacherOf})`
        : 'Subject Teacher';

    if (linkedUser) {
      linkedUser.name = existingTeacher.name;
      linkedUser.email = existingTeacher.email;
      linkedUser.loginId = existingTeacher.employeeId;
      linkedUser.designation = nextDesignation;
      linkedUser.isActive = existingTeacher.status !== 'Inactive';
      linkedUser.teacherId = existingTeacher._id;
      if (profilePhoto !== undefined) {
        linkedUser.profilePhoto = existingTeacher.profilePhoto;
      }
      if (newPassword && String(newPassword).trim()) {
        linkedUser.password = String(newPassword).trim();
      }
      await linkedUser.save();
    } else {
      linkedUser = await User.create({
        name: existingTeacher.name,
        email: existingTeacher.email,
        loginId: existingTeacher.employeeId,
        password: newPassword?.trim() || process.env.DEFAULT_TEACHER_PASSWORD || 'Lotus@Teacher2026',
        role: 'teacher',
        designation: nextDesignation,
        profilePhoto: existingTeacher.profilePhoto || '',
        teacherId: existingTeacher._id,
        isActive: existingTeacher.status !== 'Inactive',
      });
    }

    if (!existingTeacher.userId || String(existingTeacher.userId) !== String(linkedUser._id)) {
      existingTeacher.userId = linkedUser._id;
      await existingTeacher.save();
    }

    return res.json({
      message: newPassword?.trim()
        ? 'Teacher profile & login password updated.'
        : 'Teacher profile updated.',
      teacher: existingTeacher,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update teacher.', error: error.message });
  }
});

router.delete('/teachers/:id', async (req, res) => {
  try {
    const teacher = await Teacher.findByIdAndDelete(req.params.id);
    if (!teacher) return res.status(404).json({ message: 'Teacher not found.' });
    if (teacher.userId) {
      await User.findByIdAndDelete(teacher.userId);
    }
    return res.json({ message: 'Teacher removed.' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to delete teacher.', error: error.message });
  }
});

// ======================== PROFILE PHOTO UPLOADS (ADMIN) ========================
router.post('/students/:id/photo', uploadGalleryImage.single('image'), async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) return res.status(404).json({ message: 'Student not found.' });

    const photoValue = req.file
      ? req.file.buffer
        ? `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`
        : `/uploads/${req.file.filename}`
      : String(req.body?.profilePhoto || '').trim();

    student.profilePhoto = photoValue;
    await student.save();
    if (student.userId) {
      await User.findByIdAndUpdate(student.userId, { profilePhoto: photoValue });
    }
    return res.json({ message: 'Student profile photo updated.', student });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to upload student photo.', error: error.message });
  }
});

router.post('/teachers/:id/photo', uploadGalleryImage.single('image'), async (req, res) => {
  try {
    const teacher = await Teacher.findById(req.params.id);
    if (!teacher) return res.status(404).json({ message: 'Teacher not found.' });

    const photoValue = req.file
      ? req.file.buffer
        ? `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`
        : `/uploads/${req.file.filename}`
      : String(req.body?.profilePhoto || '').trim();

    teacher.profilePhoto = photoValue;
    await teacher.save();
    if (teacher.userId) {
      await User.findByIdAndUpdate(teacher.userId, { profilePhoto: photoValue });
    }
    return res.json({ message: 'Teacher profile photo updated.', teacher });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to upload teacher photo.', error: error.message });
  }
});

// ======================== TEACHER SCHEDULE & TIMETABLE MANAGER ========================
router.get('/schedules', async (req, res) => {
  try {
    const [teachers, timetables] = await Promise.all([
      Teacher.find().sort({ employeeId: 1 }).lean(),
      Timetable.find().lean(),
    ]);
    timetables.sort((a, b) => {
      const cd = CLASS_LIST.indexOf(a.className) - CLASS_LIST.indexOf(b.className);
      if (cd !== 0) return cd;
      if (a.section !== b.section) return a.section.localeCompare(b.section);
      return DAYS_OF_WEEK.indexOf(a.day) - DAYS_OF_WEEK.indexOf(b.day);
    });
    return res.json({ teachers, timetables });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load schedules.', error: error.message });
  }
});

router.post('/schedules/slot', async (req, res) => {
  try {
    const {
      teacherId,
      days,
      className,
      section = 'A',
      periodNo,
      timeSlot,
      subject,
      room = '',
    } = req.body || {};

    if (!teacherId || !className || !periodNo || !timeSlot?.trim() || !subject?.trim()) {
      return res.status(400).json({
        message: 'Teacher, class, period number, time slot, and subject are required.',
      });
    }

    if (!CLASS_LIST.includes(className) || !SECTIONS.includes(section)) {
      return res.status(400).json({ message: 'Invalid class or section selected.' });
    }

    const teacher = await Teacher.findById(teacherId).lean();
    if (!teacher) return res.status(404).json({ message: 'Selected teacher not found.' });

    const validDays = (Array.isArray(days) && days.length > 0 ? days : ['Monday'])
      .filter((d) => DAYS_OF_WEEK.includes(d));
    if (validDays.length === 0) {
      return res.status(400).json({ message: 'Please choose at least one valid school day.' });
    }

    const pNum = Math.max(1, Number(periodNo) || 1);
    const slotData = {
      periodNo: pNum,
      timeSlot: String(timeSlot).trim(),
      subject: String(subject).trim(),
      teacherId: teacher._id,
      teacherName: teacher.name,
      room: String(room || '').trim(),
    };

    for (const day of validDays) {
      let doc = await Timetable.findOne({ className, section, day });
      if (!doc) {
        doc = new Timetable({ className, section, day, periods: [slotData] });
      } else {
        const filtered = (doc.periods || []).filter((p) => Number(p.periodNo) !== pNum);
        filtered.push(slotData);
        filtered.sort((a, b) => a.periodNo - b.periodNo);
        doc.periods = filtered;
      }
      await doc.save();
    }

    return res.json({
      message: `Scheduled ${teacher.name} for ${className}-${section} (${validDays.length} day${validDays.length > 1 ? 's' : ''}, Period ${pNum}).`,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to save schedule slot.', error: error.message });
  }
});

router.delete('/schedules/slot', async (req, res) => {
  try {
    const className = req.body?.className || req.query.className;
    const section = req.body?.section || req.query.section || 'A';
    const day = req.body?.day || req.query.day;
    const periodNo = Number(req.body?.periodNo || req.query.periodNo);

    if (!className || !day || !periodNo) {
      return res.status(400).json({ message: 'className, day, and periodNo are required.' });
    }

    const doc = await Timetable.findOne({ className, section, day });
    if (!doc) return res.status(404).json({ message: 'Schedule day record not found.' });

    doc.periods = (doc.periods || []).filter((p) => Number(p.periodNo) !== periodNo);
    await doc.save();

    return res.json({ message: `Removed Period ${periodNo} on ${day} (${className}-${section}).` });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to remove schedule slot.', error: error.message });
  }
});

// ======================== ATTENDANCE MONITOR ========================
router.get('/attendance/monitor', async (req, res) => {
  try {
    const date = req.query.date || toISODateString();
    const monthPrefix = req.query.month || date.slice(0, 7);

    const [dayDocs, monthDocs, students] = await Promise.all([
      Attendance.find({ date }).populate('records.studentId', 'name admissionNo rollNo fatherName contactNo').lean(),
      Attendance.find({ date: new RegExp(`^${monthPrefix}`) }).lean(),
      Student.find({ status: 'Active' }).lean(),
    ]);

    const classWiseToday = [];
    const absentAlerts = [];

    for (const doc of dayDocs) {
      let present = 0;
      let absent = 0;
      let late = 0;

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
              remarks: rec.remarks || 'Uninformed absence',
            });
          }
        }
      }
      const total = doc.records.length;
      classWiseToday.push({
        className: doc.className,
        section: doc.section,
        total,
        present,
        late,
        absent,
        percentage: total > 0 ? Number((((present + late) / total) * 100).toFixed(1)) : 0,
        markedByName: doc.markedByName || 'Staff',
      });
    }

    classWiseToday.sort((a, b) => CLASS_LIST.indexOf(a.className) - CLASS_LIST.indexOf(b.className));

    // Monthly class-wise aggregate
    const monthlyAgg = new Map();
    for (const doc of monthDocs) {
      const key = `${doc.className}-${doc.section}`;
      if (!monthlyAgg.has(key)) {
        monthlyAgg.set(key, {
          className: doc.className,
          section: doc.section,
          daysMarked: 0,
          presentSlots: 0,
          totalSlots: 0,
        });
      }
      const entry = monthlyAgg.get(key);
      entry.daysMarked += 1;
      for (const rec of doc.records) {
        entry.totalSlots += 1;
        if (rec.status === 'Present' || rec.status === 'Late') entry.presentSlots += 1;
      }
    }

    const monthlyReport = Array.from(monthlyAgg.values())
      .map((item) => ({
        ...item,
        avgPercentage:
          item.totalSlots > 0 ? Number(((item.presentSlots / item.totalSlots) * 100).toFixed(1)) : 0,
      }))
      .sort((a, b) => CLASS_LIST.indexOf(a.className) - CLASS_LIST.indexOf(b.className));

    return res.json({
      date,
      month: monthPrefix,
      totalActiveStudents: students.length,
      classWiseToday,
      absentAlerts,
      monthlyReport,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load attendance monitor.', error: error.message });
  }
});

// ======================== FEE STRUCTURES & COLLECTION ========================
router.get('/fee-structures', async (_req, res) => {
  try {
    const structures = await FeeStructure.find().lean();
    structures.sort((a, b) => CLASS_LIST.indexOf(a.className) - CLASS_LIST.indexOf(b.className));
    return res.json({ feeStructures: structures });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load fee structures.', error: error.message });
  }
});

router.put('/fee-structures/:id', async (req, res) => {
  try {
    const { admissionFee, monthlyTuitionFee, examFee, annualCharges } = req.body;
    const updated = await FeeStructure.findByIdAndUpdate(
      req.params.id,
      {
        admissionFee: Number(admissionFee),
        monthlyTuitionFee: Number(monthlyTuitionFee),
        examFee: Number(examFee),
        annualCharges: Number(annualCharges || 0),
      },
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ message: 'Fee structure not found.' });
    return res.json({ message: `Updated fee structure for ${updated.className}.`, feeStructure: updated });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update fee structure.', error: error.message });
  }
});

router.get('/fees/ledger', async (req, res) => {
  try {
    const { className, search } = req.query;
    const studentQuery = { status: 'Active' };
    if (className && className !== 'All') studentQuery.className = className;
    if (search?.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      studentQuery.$or = [{ name: regex }, { admissionNo: regex }, { fatherName: regex }];
    }

    const [students, feeStructures, payments] = await Promise.all([
      Student.find(studentQuery).lean(),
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

    const enrichedStudents = await attachStudentAccountEmails(students);

    const ledger = enrichedStudents
      .map((student) => {
        const feeStructure = structureMap.get(student.className) || null;
        const studentPayments = paymentsMap.get(String(student._id)) || [];
        const summary = computeStudentFeeSummary(student, feeStructure, studentPayments);
        return {
          student,
          feeStructure,
          ...summary,
          payments: studentPayments,
        };
      })
      .sort((a, b) => CLASS_LIST.indexOf(a.student.className) - CLASS_LIST.indexOf(b.student.className));

    return res.json({ ledger, recentPayments: payments.slice(0, 20), school: SCHOOL_INFO });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load fee ledger.', error: error.message });
  }
});

router.post('/fees/collect', async (req, res) => {
  try {
    const {
      studentId,
      monthsCovered,
      feeHeads,
      paymentMode,
      transactionRef = '',
      paidDate = toISODateString(),
      remarks = '',
    } = req.body;

    if (!studentId || !monthsCovered?.trim() || !Array.isArray(feeHeads) || feeHeads.length === 0 || !paymentMode) {
      return res.status(400).json({ message: 'Student, fee heads, months covered, and payment mode are required.' });
    }

    const student = await Student.findById(studentId).lean();
    if (!student) return res.status(404).json({ message: 'Student not found.' });

    const validHeads = feeHeads
      .map((h) => ({ head: String(h.head).trim(), amount: Number(h.amount) || 0 }))
      .filter((h) => h.head && h.amount > 0);

    if (validHeads.length === 0) {
      return res.status(400).json({ message: 'At least one fee head with amount > ₹0 is required.' });
    }

    const totalAmount = validHeads.reduce((sum, h) => sum + h.amount, 0);
    const totalPaymentsCount = await FeePayment.countDocuments();
    const receiptNo = `LCS/2026-27/${String(totalPaymentsCount + 101).padStart(4, '0')}`;

    const payment = await FeePayment.create({
      receiptNo,
      studentId: student._id,
      admissionNo: student.admissionNo,
      studentName: student.name,
      fatherName: student.fatherName,
      className: student.className,
      section: student.section,
      academicYear: SCHOOL_INFO.academicYear,
      monthsCovered: monthsCovered.trim(),
      feeHeads: validHeads,
      totalAmount,
      paymentMode,
      transactionRef: transactionRef.trim(),
      paidDate,
      collectedBy: req.user.name,
      remarks: remarks.trim(),
    });

    return res.status(201).json({
      message: `Fee collected (Receipt ${receiptNo}).`,
      receipt: payment,
      student,
      school: SCHOOL_INFO,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to collect fee.', error: error.message });
  }
});

router.get('/fees/receipt/:id', async (req, res) => {
  try {
    const receipt = await FeePayment.findById(req.params.id).lean();
    if (!receipt) return res.status(404).json({ message: 'Receipt not found.' });
    const student = await Student.findById(receipt.studentId).lean();
    return res.json({ receipt, student, school: SCHOOL_INFO });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch receipt.', error: error.message });
  }
});

// ======================== ADMISSION ENQUIRIES CRM ========================
router.get('/enquiries', async (req, res) => {
  try {
    const filter = req.query.status && req.query.status !== 'All' ? { status: req.query.status } : {};
    const enquiries = await AdmissionEnquiry.find(filter).sort({ createdAt: -1 }).lean();
    return res.json({ enquiries });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load admission enquiries.', error: error.message });
  }
});

router.patch('/enquiries/:id', async (req, res) => {
  try {
    const { status, notes } = req.body;
    const update = {};
    if (status) update.status = status;
    if (notes !== undefined) update.notes = notes;

    const updated = await AdmissionEnquiry.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });
    if (!updated) return res.status(404).json({ message: 'Enquiry not found.' });
    return res.json({ message: 'Enquiry status updated.', enquiry: updated });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update enquiry.', error: error.message });
  }
});

router.delete('/enquiries/:id', async (req, res) => {
  try {
    await AdmissionEnquiry.findByIdAndDelete(req.params.id);
    return res.json({ message: 'Enquiry deleted.' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to delete enquiry.', error: error.message });
  }
});

// ======================== NOTICES & EVENTS ========================
router.get('/notices', async (_req, res) => {
  try {
    const notices = await Notice.find().sort({ isPinned: -1, createdAt: -1 }).lean();
    return res.json({ notices });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch notices.', error: error.message });
  }
});

router.post('/notices', async (req, res) => {
  try {
    const { title, content, category = 'General', targetAudience = 'All', eventDate = '', isPinned = false } = req.body;
    if (!title?.trim() || !content?.trim()) {
      return res.status(400).json({ message: 'Notice title and content are required.' });
    }
    const notice = await Notice.create({
      title: title.trim(),
      content: content.trim(),
      category,
      targetAudience,
      eventDate,
      isPinned: Boolean(isPinned),
      createdBy: req.user.name,
    });
    return res.status(201).json({ message: 'Notice published.', notice });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to publish notice.', error: error.message });
  }
});

router.put('/notices/:id', async (req, res) => {
  try {
    const updated = await Notice.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!updated) return res.status(404).json({ message: 'Notice not found.' });
    return res.json({ message: 'Notice updated.', notice: updated });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update notice.', error: error.message });
  }
});

router.delete('/notices/:id', async (req, res) => {
  try {
    await Notice.findByIdAndDelete(req.params.id);
    return res.json({ message: 'Notice deleted.' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to delete notice.', error: error.message });
  }
});

// ======================== GALLERY PHOTO MANAGER (URL + UPLOAD) ========================
router.get('/gallery', async (_req, res) => {
  try {
    const photos = await GalleryPhoto.find().sort({ createdAt: -1 }).lean();
    return res.json({ photos });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch gallery.', error: error.message });
  }
});

router.post('/gallery', async (req, res) => {
  try {
    const { title, category, imageUrl, description = '' } = req.body;
    if (!title?.trim() || !category || !imageUrl?.trim()) {
      return res.status(400).json({ message: 'Title, category, and image URL are required.' });
    }
    const photo = await GalleryPhoto.create({
      title: title.trim(),
      category,
      imageUrl: imageUrl.trim(),
      description: description.trim(),
      uploadedBy: req.user.name,
    });
    return res.status(201).json({ message: 'Photo added to campus gallery.', photo });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to add photo.', error: error.message });
  }
});

router.post('/gallery/upload', uploadGalleryImage.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please select a valid JPG, PNG, or WEBP image file.' });
    }
    const { title, category, description = '' } = req.body;
    if (!title?.trim() || !category) {
      return res.status(400).json({ message: 'Photo title and category are required.' });
    }

    const imageUrl = req.file.buffer
      ? `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`
      : `/uploads/${req.file.filename}`;

    const photo = await GalleryPhoto.create({
      title: title.trim(),
      category,
      imageUrl,
      description: description.trim(),
      uploadedBy: req.user.name,
    });

    return res.status(201).json({ message: 'Image uploaded to gallery.', photo });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to upload photo.', error: error.message });
  }
});

router.delete('/gallery/:id', async (req, res) => {
  try {
    await GalleryPhoto.findByIdAndDelete(req.params.id);
    return res.json({ message: 'Gallery photo removed.' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to remove photo.', error: error.message });
  }
});

export default router;
