import express from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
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
import {
  CLASS_LIST,
  ENQUIRY_STATUSES,
  SCHOOL_INFO,
  computeStudentFeeSummary,
  toISODateString,
} from '../config/constants.js';

const router = express.Router();

router.use(authenticate, authorize('admin'));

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

    return res.json({ students });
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
      fatherName,
      motherName = '',
      contactNo,
      villageOrSector,
      transportRoute = 'Self / Walk',
      status = 'Active',
    } = req.body;

    if (!admissionNo?.trim() || !name?.trim() || !className || !fatherName?.trim() || !contactNo?.trim() || !villageOrSector?.trim()) {
      return res.status(400).json({ message: 'Please fill all required student fields.' });
    }

    const exists = await Student.findOne({ admissionNo: admissionNo.trim() });
    if (exists) {
      return res.status(409).json({ message: `Admission No. ${admissionNo} already exists.` });
    }

    const student = await Student.create({
      admissionNo: admissionNo.trim(),
      rollNo: Number(rollNo) || 1,
      name: name.trim(),
      className,
      section,
      gender,
      dob,
      fatherName: fatherName.trim(),
      motherName: motherName.trim(),
      contactNo: contactNo.trim(),
      villageOrSector: villageOrSector.trim(),
      transportRoute: transportRoute.trim() || 'Self / Walk',
      status,
    });

    const studentEmail = `${student.admissionNo.toLowerCase().replace(/[^a-z0-9]/g, '')}@student.lotusconventschool.in`;
    const user = await User.create({
      name: student.name,
      email: studentEmail,
      loginId: student.admissionNo,
      password: process.env.DEFAULT_STUDENT_PASSWORD || 'Lotus@Student2026',
      role: 'student',
      designation: `${student.className}-${student.section}`,
      studentId: student._id,
    });

    student.userId = user._id;
    await student.save();

    return res.status(201).json({ message: 'Student added successfully.', student });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to create student.', error: error.message });
  }
});

router.put('/students/:id', async (req, res) => {
  try {
    const updated = await Student.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!updated) return res.status(404).json({ message: 'Student not found.' });

    if (updated.userId) {
      await User.findByIdAndUpdate(updated.userId, {
        name: updated.name,
        loginId: updated.admissionNo,
        designation: `${updated.className}-${updated.section}`,
        isActive: updated.status === 'Active',
      });
    }

    return res.json({ message: 'Student updated.', student: updated });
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
      status = 'Active',
    } = req.body;

    if (!employeeId?.trim() || !name?.trim() || !email?.trim() || !phone?.trim() || !qualification?.trim()) {
      return res.status(400).json({ message: 'Please complete all required teacher fields.' });
    }

    const existing = await Teacher.findOne({
      $or: [{ employeeId: employeeId.trim() }, { email: email.trim().toLowerCase() }],
    });
    if (existing) {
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
      employeeId: employeeId.trim(),
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      qualification: qualification.trim(),
      subjects: cleanSubjects,
      assignedClasses: cleanClasses,
      classTeacherOf: classTeacherOf || 'None',
      experienceYears: Number(experienceYears) || 1,
      joiningDate,
      status,
    });

    const user = await User.create({
      name: teacher.name,
      email: teacher.email,
      loginId: teacher.employeeId,
      password: process.env.DEFAULT_TEACHER_PASSWORD || 'Lotus@Teacher2026',
      role: 'teacher',
      designation: classTeacherOf && classTeacherOf !== 'None' ? `Class Teacher (${classTeacherOf})` : 'Subject Teacher',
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
    const payload = { ...req.body };
    if (typeof payload.subjects === 'string') {
      payload.subjects = payload.subjects
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
    if (typeof payload.assignedClasses === 'string') {
      payload.assignedClasses = payload.assignedClasses
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }

    const updated = await Teacher.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true,
    });
    if (!updated) return res.status(404).json({ message: 'Teacher not found.' });

    if (updated.userId) {
      await User.findByIdAndUpdate(updated.userId, {
        name: updated.name,
        email: updated.email,
        loginId: updated.employeeId,
        isActive: updated.status !== 'Inactive',
      });
    }

    return res.json({ message: 'Teacher updated.', teacher: updated });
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
    const { admissionFee, monthlyTuitionFee, transportFee, examFee, annualCharges } = req.body;
    const updated = await FeeStructure.findByIdAndUpdate(
      req.params.id,
      {
        admissionFee: Number(admissionFee),
        monthlyTuitionFee: Number(monthlyTuitionFee),
        transportFee: Number(transportFee),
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

    const ledger = students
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
