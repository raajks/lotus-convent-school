import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { CLASS_LIST, calculateGrade, toISODateString } from './config/constants.js';
import User from './models/User.js';
import Student from './models/Student.js';
import Teacher from './models/Teacher.js';
import Attendance from './models/Attendance.js';
import FeeStructure from './models/FeeStructure.js';
import FeePayment from './models/FeePayment.js';
import AdmissionEnquiry from './models/AdmissionEnquiry.js';
import Notice from './models/Notice.js';
import GalleryPhoto from './models/GalleryPhoto.js';
import Homework from './models/Homework.js';
import ExamResult from './models/ExamResult.js';
import Timetable from './models/Timetable.js';
import BehaviourReport from './models/BehaviourReport.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const TRANSPORT_ROUTES = [
  'Route 1 - Bambawar & Dujana',
  'Route 2 - Badalpur & Chhapraula',
  'Route 3 - Dadri Bypass & GT Road',
  'Route 4 - Greater Noida West / Sector 16B',
  'Self / Walk',
];

const DEMO_STUDENTS = [
  // Highlighted Demo Student (Class 8-A)
  {
    admissionNo: 'LCS-2026-041',
    rollNo: 1,
    name: 'Aarav Nagar',
    className: 'Class 8',
    section: 'A',
    gender: 'Male',
    dob: '2013-07-14',
    fatherName: 'Shri Mahendra Singh Nagar',
    motherName: 'Smt. Sunita Nagar',
    contactNo: '9811445521',
    villageOrSector: 'Bambawar, Greater Noida',
    transportRoute: 'Self / Walk',
    bloodGroup: 'B+',
  },
  {
    admissionNo: 'LCS-2026-042',
    rollNo: 2,
    name: 'Ananya Bhati',
    className: 'Class 8',
    section: 'A',
    gender: 'Female',
    dob: '2013-09-22',
    fatherName: 'Shri Rajeev Bhati',
    motherName: 'Smt. Kavita Bhati',
    contactNo: '9818223344',
    villageOrSector: 'Dujana, Greater Noida',
    transportRoute: 'Route 1 - Bambawar & Dujana',
    bloodGroup: 'O+',
  },
  {
    admissionNo: 'LCS-2026-043',
    rollNo: 3,
    name: 'Devansh Rawal',
    className: 'Class 8',
    section: 'A',
    gender: 'Male',
    dob: '2013-04-08',
    fatherName: 'Shri Pradeep Rawal',
    motherName: 'Smt. Meena Rawal',
    contactNo: '9717884412',
    villageOrSector: 'Badalpur, GT Road',
    transportRoute: 'Route 2 - Badalpur & Chhapraula',
    bloodGroup: 'A+',
  },
  {
    admissionNo: 'LCS-2026-044',
    rollNo: 4,
    name: 'Priya Tongar',
    className: 'Class 8',
    section: 'A',
    gender: 'Female',
    dob: '2013-11-18',
    fatherName: 'Shri Harish Tongar',
    motherName: 'Smt. Rekha Tongar',
    contactNo: '9899661123',
    villageOrSector: 'Dadri, Gautam Buddha Nagar',
    transportRoute: 'Route 3 - Dadri Bypass & GT Road',
    bloodGroup: 'AB+',
  },
  {
    admissionNo: 'LCS-2026-045',
    rollNo: 5,
    name: 'Kartikeya Kasana',
    className: 'Class 8',
    section: 'A',
    gender: 'Male',
    dob: '2013-02-27',
    fatherName: 'Shri Lokesh Kasana',
    motherName: 'Smt. Pooja Kasana',
    contactNo: '9910557788',
    villageOrSector: 'Chhapraula, Greater Noida',
    transportRoute: 'Route 2 - Badalpur & Chhapraula',
    bloodGroup: 'B+',
  },
  {
    admissionNo: 'LCS-2026-046',
    rollNo: 6,
    name: 'Muskan Verma',
    className: 'Class 8',
    section: 'A',
    gender: 'Female',
    dob: '2013-06-05',
    fatherName: 'Shri Dinesh Verma',
    motherName: 'Smt. Suman Verma',
    contactNo: '9871332211',
    villageOrSector: 'Bambawar, Near Shiv Mandir',
    transportRoute: 'Self / Walk',
    bloodGroup: 'O+',
  },
  // Pre-Primary (Nursery, LKG, UKG)
  {
    admissionNo: 'LCS-2026-001',
    rollNo: 1,
    name: 'Vihaan Sharma',
    className: 'Nursery',
    section: 'A',
    gender: 'Male',
    dob: '2022-05-12',
    fatherName: 'Shri Amit Sharma',
    motherName: 'Smt. Neha Sharma',
    contactNo: '9811901122',
    villageOrSector: 'Bambawar, Greater Noida',
    transportRoute: 'Self / Walk',
    bloodGroup: 'O+',
  },
  {
    admissionNo: 'LCS-2026-002',
    rollNo: 2,
    name: 'Myra Chaudhary',
    className: 'Nursery',
    section: 'A',
    gender: 'Female',
    dob: '2022-08-19',
    fatherName: 'Shri Kapil Chaudhary',
    motherName: 'Smt. Ritu Chaudhary',
    contactNo: '9811776655',
    villageOrSector: 'Dujana, Greater Noida',
    transportRoute: 'Route 1 - Bambawar & Dujana',
    bloodGroup: 'A+',
  },
  {
    admissionNo: 'LCS-2026-005',
    rollNo: 1,
    name: 'Reyansh Yadav',
    className: 'LKG',
    section: 'A',
    gender: 'Male',
    dob: '2021-03-10',
    fatherName: 'Shri Manoj Yadav',
    motherName: 'Smt. Anju Yadav',
    contactNo: '9958112233',
    villageOrSector: 'Badalpur, Greater Noida',
    transportRoute: 'Route 2 - Badalpur & Chhapraula',
    bloodGroup: 'B+',
  },
  {
    admissionNo: 'LCS-2026-008',
    rollNo: 1,
    name: 'Kiara Rajput',
    className: 'UKG',
    section: 'A',
    gender: 'Female',
    dob: '2020-10-04',
    fatherName: 'Shri Vivek Rajput',
    motherName: 'Smt. Shashi Rajput',
    contactNo: '9873221144',
    villageOrSector: 'Sector 16B, Greater Noida West',
    transportRoute: 'Route 4 - Greater Noida West / Sector 16B',
    bloodGroup: 'O+',
  },
  // Primary (Classes 1 - 5)
  {
    admissionNo: 'LCS-2026-011',
    rollNo: 1,
    name: 'Aditya Singh',
    className: 'Class 1',
    section: 'A',
    gender: 'Male',
    dob: '2019-12-01',
    fatherName: 'Shri Satish Singh',
    motherName: 'Smt. Babita Singh',
    contactNo: '9810998877',
    villageOrSector: 'Dujana, Greater Noida',
    transportRoute: 'Route 1 - Bambawar & Dujana',
    bloodGroup: 'A+',
  },
  {
    admissionNo: 'LCS-2026-014',
    rollNo: 1,
    name: 'Saanvi Solanki',
    className: 'Class 2',
    section: 'A',
    gender: 'Female',
    dob: '2019-01-25',
    fatherName: 'Shri Pankaj Solanki',
    motherName: 'Smt. Geeta Solanki',
    contactNo: '9891445566',
    villageOrSector: 'Dadri, Gautam Buddha Nagar',
    transportRoute: 'Route 3 - Dadri Bypass & GT Road',
    bloodGroup: 'B+',
  },
  {
    admissionNo: 'LCS-2026-018',
    rollNo: 1,
    name: 'Ishaan Tyagi',
    className: 'Class 3',
    section: 'A',
    gender: 'Male',
    dob: '2018-04-17',
    fatherName: 'Shri Rohit Tyagi',
    motherName: 'Smt. Seema Tyagi',
    contactNo: '9818554433',
    villageOrSector: 'Bisrakh, Greater Noida',
    transportRoute: 'Route 4 - Greater Noida West / Sector 16B',
    bloodGroup: 'AB+',
  },
  {
    admissionNo: 'LCS-2026-022',
    rollNo: 1,
    name: 'Kriti Dedha',
    className: 'Class 4',
    section: 'A',
    gender: 'Female',
    dob: '2017-07-09',
    fatherName: 'Shri Jitendra Dedha',
    motherName: 'Smt. Mamta Dedha',
    contactNo: '9711223399',
    villageOrSector: 'Bambawar, Greater Noida',
    transportRoute: 'Self / Walk',
    bloodGroup: 'O+',
  },
  {
    admissionNo: 'LCS-2026-026',
    rollNo: 1,
    name: 'Arjun Gupta',
    className: 'Class 5',
    section: 'A',
    gender: 'Male',
    dob: '2016-09-14',
    fatherName: 'Shri Naveen Gupta',
    motherName: 'Smt. Shalini Gupta',
    contactNo: '9871887766',
    villageOrSector: 'Dadri Main Market',
    transportRoute: 'Route 3 - Dadri Bypass & GT Road',
    bloodGroup: 'B+',
  },
  {
    admissionNo: 'LCS-2026-027',
    rollNo: 2,
    name: 'Pari Chauhan',
    className: 'Class 5',
    section: 'B',
    gender: 'Female',
    dob: '2016-11-30',
    fatherName: 'Shri Manoj Chauhan',
    motherName: 'Smt. Vandana Chauhan',
    contactNo: '9811334477',
    villageOrSector: 'Badalpur, Greater Noida',
    transportRoute: 'Route 2 - Badalpur & Chhapraula',
    bloodGroup: 'A+',
  },
  // Middle (Classes 6 - 7)
  {
    admissionNo: 'LCS-2026-031',
    rollNo: 1,
    name: 'Ritik Sharma',
    className: 'Class 6',
    section: 'A',
    gender: 'Male',
    dob: '2015-03-21',
    fatherName: 'Shri Mukesh Sharma',
    motherName: 'Smt. Kamlesh Sharma',
    contactNo: '9911667722',
    villageOrSector: 'Dujana, Greater Noida',
    transportRoute: 'Route 1 - Bambawar & Dujana',
    bloodGroup: 'O+',
  },
  {
    admissionNo: 'LCS-2026-035',
    rollNo: 1,
    name: 'Nandini Gurjar',
    className: 'Class 7',
    section: 'A',
    gender: 'Female',
    dob: '2014-08-11',
    fatherName: 'Shri Surender Gurjar',
    motherName: 'Smt. Pushpa Gurjar',
    contactNo: '9810224488',
    villageOrSector: 'Bambawar, Greater Noida',
    transportRoute: 'Self / Walk',
    bloodGroup: 'B+',
  },
  // Middle Wing Extra Scholars (Classes 6 - 8)
  {
    admissionNo: 'LCS-2026-032',
    rollNo: 2,
    name: 'Kabir Tomar',
    className: 'Class 6',
    section: 'A',
    gender: 'Male',
    dob: '2015-05-06',
    fatherName: 'Shri Ravinder Tomar',
    motherName: 'Smt. Kusum Tomar',
    contactNo: '9873445599',
    villageOrSector: 'Chhapraula, GT Road',
    transportRoute: 'Route 2 - Badalpur & Chhapraula',
    bloodGroup: 'A+',
  },
  {
    admissionNo: 'LCS-2026-036',
    rollNo: 2,
    name: 'Sneha Mishra',
    className: 'Class 7',
    section: 'A',
    gender: 'Female',
    dob: '2014-10-16',
    fatherName: 'Shri Alok Mishra',
    motherName: 'Smt. Rashmi Mishra',
    contactNo: '9818669900',
    villageOrSector: 'Dadri, Greater Noida',
    transportRoute: 'Route 3 - Dadri Bypass & GT Road',
    bloodGroup: 'AB+',
  },
  {
    admissionNo: 'LCS-2026-037',
    rollNo: 3,
    name: 'Siddharth Bansal',
    className: 'Class 7',
    section: 'A',
    gender: 'Male',
    dob: '2014-01-29',
    fatherName: 'Shri Rakesh Bansal',
    motherName: 'Smt. Neeru Bansal',
    contactNo: '9811552200',
    villageOrSector: 'Sector Zeta, Greater Noida',
    transportRoute: 'Route 4 - Greater Noida West / Sector 16B',
    bloodGroup: 'O+',
  },
  {
    admissionNo: 'LCS-2026-047',
    rollNo: 7,
    name: 'Tanvi Tiwari',
    className: 'Class 8',
    section: 'A',
    gender: 'Female',
    dob: '2013-06-15',
    fatherName: 'Shri Akhilesh Tiwari',
    motherName: 'Smt. Preeti Tiwari',
    contactNo: '9717334455',
    villageOrSector: 'Dujana, Greater Noida',
    transportRoute: 'Route 1 - Bambawar & Dujana',
    bloodGroup: 'B+',
  },
];

const DEMO_TEACHERS = [
  {
    employeeId: 'LCS-EMP-101',
    name: 'Mrs. Anita Verma',
    email: 'anita.verma@lotusconventschool.in',
    phone: '9811220011',
    qualification: 'M.Sc. (Mathematics), B.Ed.',
    subjects: ['Mathematics', 'Mental Ability'],
    assignedClasses: ['Class 6-A', 'Class 7-A', 'Class 8-A'],
    classTeacherOf: 'Class 8-A',
    experienceYears: 11,
    joiningDate: '2017-04-01',
  },
  {
    employeeId: 'LCS-EMP-102',
    name: 'Mr. Sandeep Kumar Tiwari',
    email: 'sandeep.tiwari@lotusconventschool.in',
    phone: '9811220022',
    qualification: 'M.Sc. (Science), B.Ed.',
    subjects: ['Science', 'General Science'],
    assignedClasses: ['Class 6-A', 'Class 7-A', 'Class 8-A'],
    classTeacherOf: 'Class 7-A',
    experienceYears: 9,
    joiningDate: '2019-07-05',
  },
  {
    employeeId: 'LCS-EMP-103',
    name: 'Ms. Priya Chauhan',
    email: 'priya.chauhan@lotusconventschool.in',
    phone: '9811220033',
    qualification: 'M.A. (English), B.Ed.',
    subjects: ['English', 'Spoken English'],
    assignedClasses: ['Class 5-A', 'Class 6-A', 'Class 7-A', 'Class 8-A'],
    classTeacherOf: 'Class 6-A',
    experienceYears: 7,
    joiningDate: '2020-04-10',
  },
  {
    employeeId: 'LCS-EMP-104',
    name: 'Mr. Vivek Nagar',
    email: 'vivek.nagar@lotusconventschool.in',
    phone: '9811220044',
    qualification: 'MCA, B.Ed.',
    subjects: ['Computer Science', 'Information Technology'],
    assignedClasses: ['Class 3-A', 'Class 4-A', 'Class 5-A', 'Class 6-A', 'Class 8-A'],
    classTeacherOf: 'Class 4-A',
    experienceYears: 6,
    joiningDate: '2021-07-01',
  },
  {
    employeeId: 'LCS-EMP-105',
    name: 'Mrs. Sunita Sharma',
    email: 'sunita.sharma@lotusconventschool.in',
    phone: '9811220055',
    qualification: 'M.A. (Hindi & Sanskrit), B.Ed.',
    subjects: ['Hindi', 'Social Studies', 'Moral Values'],
    assignedClasses: ['Class 4-A', 'Class 5-A', 'Class 8-A'],
    classTeacherOf: 'Class 5-A',
    experienceYears: 12,
    joiningDate: '2016-04-01',
  },
  {
    employeeId: 'LCS-EMP-106',
    name: 'Mrs. Pooja Bhati',
    email: 'pooja.bhati@lotusconventschool.in',
    phone: '9811220066',
    qualification: 'B.A., NTT (Nursery Teacher Training)',
    subjects: ['English Phonics', 'Activity Learning', 'EVS'],
    assignedClasses: ['Nursery-A', 'LKG-A', 'UKG-A', 'Class 1-A'],
    classTeacherOf: 'Nursery-A',
    experienceYears: 8,
    joiningDate: '2018-04-15',
  },
  {
    employeeId: 'LCS-EMP-107',
    name: 'Mr. Rohit Rawal',
    email: 'rohit.rawal@lotusconventschool.in',
    phone: '9811220077',
    qualification: 'M.A. (History), B.P.Ed.',
    subjects: ['Social Science', 'Physical Education'],
    assignedClasses: ['Class 3-A', 'Class 6-A', 'Class 7-A', 'Class 8-A'],
    classTeacherOf: 'Class 3-A',
    experienceYears: 5,
    joiningDate: '2022-04-01',
  },
];

function buildFeeStructureForClass(className) {
  if (['Nursery', 'LKG', 'UKG'].includes(className)) {
    return {
      className,
      academicYear: '2026-27',
      admissionFee: 3000,
      monthlyTuitionFee: 1100,
      transportFee: 700,
      examFee: 600,
      annualCharges: 1200,
    };
  }
  if (['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5'].includes(className)) {
    return {
      className,
      academicYear: '2026-27',
      admissionFee: 3500,
      monthlyTuitionFee: 1350,
      transportFee: 750,
      examFee: 750,
      annualCharges: 1500,
    };
  }
  if (['Class 6', 'Class 7', 'Class 8'].includes(className)) {
    return {
      className,
      academicYear: '2026-27',
      admissionFee: 4000,
      monthlyTuitionFee: 1650,
      transportFee: 800,
      examFee: 900,
      annualCharges: 1800,
    };
  }
  return {
    className,
    academicYear: '2026-27',
    admissionFee: 5000,
    monthlyTuitionFee: 2100,
    transportFee: 850,
    examFee: 1100,
    annualCharges: 2200,
  };
}

async function seed() {
  await connectDB();
  console.log('Connected to MongoDB. Clearing existing collections...');

  await Promise.all([
    User.deleteMany({}),
    Student.deleteMany({}),
    Teacher.deleteMany({}),
    Attendance.deleteMany({}),
    FeeStructure.deleteMany({}),
    FeePayment.deleteMany({}),
    AdmissionEnquiry.deleteMany({}),
    Notice.deleteMany({}),
    GalleryPhoto.deleteMany({}),
    Homework.deleteMany({}),
    ExamResult.deleteMany({}),
    Timetable.deleteMany({}),
    BehaviourReport.deleteMany({}),
  ]);

  // 1. Principal / Super Admin Account
  await User.create({
    name: 'Dr. Rajeshwari Sharma',
    email: 'principal@lotusconventschool.in',
    loginId: 'ADMIN-001',
    password: process.env.DEFAULT_ADMIN_PASSWORD || 'Lotus@Admin2026',
    role: 'admin',
    designation: 'Principal & Director',
  });

  // 2. Fee Structures for Nursery to Class 8
  const feeStructures = await FeeStructure.insertMany(CLASS_LIST.map(buildFeeStructureForClass));
  const structureMap = new Map(feeStructures.map((f) => [f.className, f]));

  // 3. Teachers + User Accounts
  const createdTeachers = [];
  for (const t of DEMO_TEACHERS) {
    const teacherDoc = await Teacher.create(t);
    const userDoc = await User.create({
      name: teacherDoc.name,
      email: teacherDoc.email,
      loginId: teacherDoc.employeeId,
      password: process.env.DEFAULT_TEACHER_PASSWORD || 'Lotus@Teacher2026',
      role: 'teacher',
      designation: teacherDoc.classTeacherOf !== 'None' ? `Class Teacher (${teacherDoc.classTeacherOf})` : 'Faculty',
      teacherId: teacherDoc._id,
    });
    teacherDoc.userId = userDoc._id;
    await teacherDoc.save();
    createdTeachers.push(teacherDoc);
  }

  // 4. Students + User Accounts
  const createdStudents = [];
  for (const s of DEMO_STUDENTS) {
    const studentDoc = await Student.create(s);
    const email =
      s.admissionNo === 'LCS-2026-041'
        ? 'aarav.parent@lotusconventschool.in'
        : `${s.admissionNo.toLowerCase().replace(/[^a-z0-9]/g, '')}@student.lotusconventschool.in`;

    const userDoc = await User.create({
      name: studentDoc.name,
      email,
      loginId: studentDoc.admissionNo,
      password: process.env.DEFAULT_STUDENT_PASSWORD || 'Lotus@Student2026',
      role: 'student',
      designation: `${studentDoc.className}-${studentDoc.section}`,
      studentId: studentDoc._id,
    });
    studentDoc.userId = userDoc._id;
    await studentDoc.save();
    createdStudents.push(studentDoc);
  }

  // 5. Realistic Fee Payments across Apr - Dec 2026
  const paymentMonths = [
    { month: 'Apr-May 2026', date: '2026-04-12', count: 2 },
    { month: 'Jun-Jul 2026', date: '2026-07-08', count: 2 },
    { month: 'Aug-Sep 2026', date: '2026-09-10', count: 2 },
    { month: 'Oct-Nov 2026', date: '2026-11-11', count: 2 },
  ];
  let receiptSeq = 101;
  const paymentDocs = [];

  for (let idx = 0; idx < createdStudents.length; idx++) {
    const st = createdStudents[idx];
    const fs = structureMap.get(st.className);
    const usesBus = st.transportRoute !== 'Self / Walk';

    // Give first 3 quarters to most students; leave Dec dues pending so Pending Dues Tracker shines
    const quartersToPay = idx % 4 === 0 ? 3 : idx % 3 === 0 ? 2 : 3;
    for (let q = 0; q < quartersToPay; q++) {
      const pm = paymentMonths[q];
      const feeHeads = [
        { head: `Tuition Fee (${pm.month})`, amount: fs.monthlyTuitionFee * pm.count },
      ];
      if (usesBus) {
        feeHeads.push({ head: `Transport Fee (${pm.month})`, amount: fs.transportFee * pm.count });
      }
      if (q === 0) {
        feeHeads.push({ head: 'Annual Charges (2026-27)', amount: fs.annualCharges });
      }
      if (q === 2) {
        feeHeads.push({ head: 'Half-Yearly Exam Fee', amount: fs.examFee });
      }
      const totalAmount = feeHeads.reduce((sum, h) => sum + h.amount, 0);
      const mode = idx % 3 === 0 ? 'UPI' : idx % 2 === 0 ? 'Cash' : 'Bank Transfer';

      paymentDocs.push({
        receiptNo: `LCS/2026-27/${String(receiptSeq++).padStart(4, '0')}`,
        studentId: st._id,
        admissionNo: st.admissionNo,
        studentName: st.name,
        fatherName: st.fatherName,
        className: st.className,
        section: st.section,
        academicYear: '2026-27',
        monthsCovered: pm.month,
        feeHeads,
        totalAmount,
        paymentMode: mode,
        transactionRef: mode === 'Cash' ? '' : `TXN${20260400 + receiptSeq}`,
        paidDate: pm.date,
        collectedBy: 'Dr. Rajeshwari Sharma',
        remarks: 'Received with thanks.',
      });
    }
  }
  await FeePayment.insertMany(paymentDocs);

  // 6. Attendance History (last 14 school days + today)
  const today = new Date();
  const schoolDays = [];
  for (let offset = 18; offset >= 0; offset--) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    if (d.getDay() !== 0) {
      schoolDays.push(toISODateString(d));
    }
  }

  const class8Students = createdStudents.filter((s) => s.className === 'Class 8' && s.section === 'A');
  const class7Students = createdStudents.filter((s) => s.className === 'Class 7' && s.section === 'A');
  const class5Students = createdStudents.filter((s) => s.className === 'Class 5' && s.section === 'A');

  const attendanceInserts = [];
  for (let dIdx = 0; dIdx < schoolDays.length; dIdx++) {
    const dateStr = schoolDays[dIdx];
    attendanceInserts.push({
      date: dateStr,
      className: 'Class 8',
      section: 'A',
      markedBy: createdTeachers[0].userId,
      markedByName: createdTeachers[0].name,
      records: class8Students.map((st, sIdx) => {
        let status = 'Present';
        if (dIdx === schoolDays.length - 1 && sIdx === 4) status = 'Absent';
        else if (dIdx === schoolDays.length - 2 && sIdx === 0) status = 'Late';
        else if (dIdx === 3 && sIdx === 0) status = 'Absent';
        else if (dIdx === 7 && sIdx === 2) status = 'Absent';
        return {
          studentId: st._id,
          status,
          remarks: status === 'Absent' ? 'Parent informed by call' : '',
        };
      }),
    });

    if (dIdx >= schoolDays.length - 5) {
      attendanceInserts.push({
        date: dateStr,
        className: 'Class 7',
        section: 'A',
        markedBy: createdTeachers[1].userId,
        markedByName: createdTeachers[1].name,
        records: class7Students.map((st, sIdx) => ({
          studentId: st._id,
          status: dIdx === schoolDays.length - 1 && sIdx === 1 ? 'Absent' : 'Present',
          remarks: '',
        })),
      });

      attendanceInserts.push({
        date: dateStr,
        className: 'Class 5',
        section: 'A',
        markedBy: createdTeachers[4].userId,
        markedByName: createdTeachers[4].name,
        records: class5Students.map((st) => ({
          studentId: st._id,
          status: 'Present',
          remarks: '',
        })),
      });
    }
  }
  await Attendance.insertMany(attendanceInserts);

  // 7. Homework Assignments
  await Homework.insertMany([
    {
      className: 'Class 8',
      section: 'A',
      subject: 'Mathematics',
      title: 'Linear Equations in One Variable - Ex 2.4',
      description: 'Solve Questions 1 to 8 from NCERT Chapter 2 in your fair homework notebook. Show all verification steps.',
      dueDate: toISODateString(new Date(Date.now() + 2 * 86400000)),
      teacherId: createdTeachers[0]._id,
      teacherName: createdTeachers[0].name,
    },
    {
      className: 'Class 8',
      section: 'A',
      subject: 'Science',
      title: 'Force & Pressure Lab Diagram',
      description: 'Draw neat labelled diagrams illustrating atmospheric pressure and Pascal’s law experiment on A4 sheet.',
      dueDate: toISODateString(new Date(Date.now() + 3 * 86400000)),
      teacherId: createdTeachers[1]._id,
      teacherName: createdTeachers[1].name,
    },
    {
      className: 'Class 8',
      section: 'A',
      subject: 'English',
      title: 'Formal Letter to the Principal',
      description: 'Write a formal application requesting an educational science trip to National Science Centre, Delhi.',
      dueDate: toISODateString(new Date(Date.now() + 1 * 86400000)),
      teacherId: createdTeachers[2]._id,
      teacherName: createdTeachers[2].name,
    },
    {
      className: 'Class 8',
      section: 'A',
      subject: 'Computer Science',
      title: 'HTML Table & CSS Styling Assignment',
      description: 'Create a clean timetable webpage using semantic HTML tables and submit printout in practical file.',
      dueDate: toISODateString(new Date(Date.now() + 4 * 86400000)),
      teacherId: createdTeachers[3]._id,
      teacherName: createdTeachers[3].name,
    },
    {
      className: 'Class 7',
      section: 'A',
      subject: 'Science',
      title: 'Light & Reflection Lab Worksheet',
      description: 'Complete concave/convex mirror diagram sheet Q1–Q10.',
      dueDate: toISODateString(new Date(Date.now() + 2 * 86400000)),
      teacherId: createdTeachers[1]._id,
      teacherName: createdTeachers[1].name,
    },
  ]);

  // 8. Exam Results (Unit Test & Half-Yearly for Class 8-A)
  const resultEntries = [];
  for (let i = 0; i < class8Students.length; i++) {
    const st = class8Students[i];
    const base = i === 0 ? 89 : 76 + ((i * 5) % 18);
    const halfYearlySubjects = [
      { subject: 'English', maxMarks: 100, obtainedMarks: Math.min(98, base + 2) },
      { subject: 'Hindi', maxMarks: 100, obtainedMarks: Math.min(97, base) },
      { subject: 'Mathematics', maxMarks: 100, obtainedMarks: Math.min(99, base + 5) },
      { subject: 'Science', maxMarks: 100, obtainedMarks: Math.min(96, base + 3) },
      { subject: 'Social Studies', maxMarks: 100, obtainedMarks: Math.min(95, base - 2) },
      { subject: 'Computer Science', maxMarks: 100, obtainedMarks: Math.min(99, base + 6) },
    ];
    const totalMax = 600;
    const totalObtained = halfYearlySubjects.reduce((s, x) => s + x.obtainedMarks, 0);
    const pct = Number(((totalObtained / totalMax) * 100).toFixed(2));
    resultEntries.push({
      studentId: st._id,
      className: st.className,
      section: st.section,
      examType: 'Half-Yearly',
      academicYear: '2026-27',
      subjects: halfYearlySubjects,
      totalMax,
      totalObtained,
      percentage: pct,
      grade: calculateGrade(pct),
      remarks: pct >= 85 ? 'Outstanding academic performance and disciplined conduct.' : 'Very good progress; keep practicing regularly.',
      enteredBy: 'Mrs. Anita Verma',
    });

    const utSubjects = halfYearlySubjects.map((sub) => ({
      subject: sub.subject,
      maxMarks: 25,
      obtainedMarks: Math.min(25, Math.round((sub.obtainedMarks / 100) * 24)),
    }));
    const utMax = utSubjects.reduce((s, x) => s + x.maxMarks, 0);
    const utObtained = utSubjects.reduce((s, x) => s + x.obtainedMarks, 0);
    const utPct = Number(((utObtained / utMax) * 100).toFixed(2));
    resultEntries.push({
      studentId: st._id,
      className: st.className,
      section: st.section,
      examType: 'Unit Test',
      academicYear: '2026-27',
      subjects: utSubjects,
      totalMax: utMax,
      totalObtained: utObtained,
      percentage: utPct,
      grade: calculateGrade(utPct),
      remarks: 'Strong start to the 2026-27 academic session.',
      enteredBy: 'Mrs. Anita Verma',
    });
  }
  await ExamResult.insertMany(resultEntries);

  // 9. Class 8-A Weekly Timetable (Monday to Saturday)
  const weeklyPeriods = [
    [
      { periodNo: 1, timeSlot: '08:15 - 08:55', subject: 'Mathematics', teacherId: createdTeachers[0]._id, teacherName: createdTeachers[0].name, room: 'Room 204' },
      { periodNo: 2, timeSlot: '08:55 - 09:35', subject: 'English', teacherId: createdTeachers[2]._id, teacherName: createdTeachers[2].name, room: 'Room 204' },
      { periodNo: 3, timeSlot: '09:35 - 10:15', subject: 'Science', teacherId: createdTeachers[1]._id, teacherName: createdTeachers[1].name, room: 'Science Lab' },
      { periodNo: 4, timeSlot: '10:35 - 11:15', subject: 'Hindi', teacherId: createdTeachers[4]._id, teacherName: createdTeachers[4].name, room: 'Room 204' },
      { periodNo: 5, timeSlot: '11:15 - 11:55', subject: 'Social Studies', teacherId: createdTeachers[6]._id, teacherName: createdTeachers[6].name, room: 'Room 204' },
      { periodNo: 6, timeSlot: '11:55 - 12:35', subject: 'Computer Science', teacherId: createdTeachers[3]._id, teacherName: createdTeachers[3].name, room: 'Computer Lab' },
    ],
    [
      { periodNo: 1, timeSlot: '08:15 - 08:55', subject: 'Science', teacherId: createdTeachers[1]._id, teacherName: createdTeachers[1].name, room: 'Room 204' },
      { periodNo: 2, timeSlot: '08:55 - 09:35', subject: 'Mathematics', teacherId: createdTeachers[0]._id, teacherName: createdTeachers[0].name, room: 'Room 204' },
      { periodNo: 3, timeSlot: '09:35 - 10:15', subject: 'Social Studies', teacherId: createdTeachers[6]._id, teacherName: createdTeachers[6].name, room: 'Room 204' },
      { periodNo: 4, timeSlot: '10:35 - 11:15', subject: 'English', teacherId: createdTeachers[2]._id, teacherName: createdTeachers[2].name, room: 'Room 204' },
      { periodNo: 5, timeSlot: '11:15 - 11:55', subject: 'Computer Science', teacherId: createdTeachers[3]._id, teacherName: createdTeachers[3].name, room: 'Computer Lab' },
      { periodNo: 6, timeSlot: '11:55 - 12:35', subject: 'Hindi', teacherId: createdTeachers[4]._id, teacherName: createdTeachers[4].name, room: 'Room 204' },
    ],
  ];

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  await Timetable.insertMany(
    days.map((day, idx) => ({
      className: 'Class 8',
      section: 'A',
      day,
      periods: weeklyPeriods[idx % 2],
    }))
  );

  // 10. Notices & Events
  await Notice.insertMany([
    {
      title: 'Admissions Open for Session 2026-27 (Nursery to Class 8)',
      content:
        'Registration forms for the new academic session 2026-27 are available at the School Reception (Bambawar Campus) and online via our website. Scholarship merit test for Classes 4–8 is scheduled on Saturday.',
      category: 'General',
      targetAudience: 'All',
      eventDate: '2026-12-20',
      isPinned: true,
      createdBy: 'Dr. Rajeshwari Sharma',
    },
    {
      title: 'Parent-Teacher Meeting (PTM) & Half-Yearly Progress Review',
      content:
        'Parents of Nursery to Class 8 are cordially invited to review Half-Yearly answer scripts, academic reports, and behaviour feedback on Saturday from 9:00 AM to 1:00 PM in respective classrooms.',
      category: 'Circular',
      targetAudience: 'Parents',
      eventDate: '2026-12-19',
      isPinned: true,
      createdBy: 'Dr. Rajeshwari Sharma',
    },
    {
      title: 'Annual Sports Meet & Cultural Fest — "Lotus Utsav 2026"',
      content:
        'Practice schedules for track events, Kho-Kho, Kabaddi, and cultural performances are live. Students must wear house uniforms during practice hours.',
      category: 'Event',
      targetAudience: 'Students',
      eventDate: '2026-12-28',
      isPinned: false,
      createdBy: 'Sports & Cultural Committee',
    },
    {
      title: 'Winter Uniform & Morning Timing Circular',
      content:
        'All students must report in proper winter uniform (Navy blazer with Lotus crest, grey trousers/skirt, school tie) by 8:15 AM sharp.',
      category: 'Circular',
      targetAudience: 'All',
      eventDate: '2026-12-14',
      isPinned: false,
      createdBy: 'Principal Office',
    },
    {
      title: 'Unit Test-II & Annual Exam Preparation Datesheet Released',
      content:
        'Unit Test-II for Classes 1 to 8 will commence from January 12, 2027. Syllabus copies have been shared by Class Teachers.',
      category: 'Exam',
      targetAudience: 'Students',
      eventDate: '2027-01-12',
      isPinned: false,
      createdBy: 'Examination Cell',
    },
  ]);

  // 11. Admission Enquiries CRM Leads
  await AdmissionEnquiry.insertMany([
    {
      studentName: 'Kabir Bhati',
      applyingClass: 'Class 6',
      parentName: 'Shri Satendra Bhati',
      phone: '9818776611',
      villageAddress: 'Bambawar, Near Main Chauraha',
      previousSchool: 'Delhi Public Academy, Dadri',
      status: 'New',
      notes: 'Interested in school bus from Bambawar',
    },
    {
      studentName: 'Avni Sharma',
      applyingClass: 'Nursery',
      parentName: 'Shri Deepak Sharma',
      phone: '9871554422',
      villageAddress: 'Dujana, Greater Noida',
      previousSchool: 'N/A (Fresh Admission)',
      status: 'Campus Visit Scheduled',
      notes: 'Visit scheduled on Friday 10:30 AM with parents',
    },
    {
      studentName: 'Yashvardhan Nagar',
      applyingClass: 'Class 8',
      parentName: 'Shri Brijesh Nagar',
      phone: '9910332244',
      villageAddress: 'Badalpur, GT Road',
      previousSchool: 'St. Xavier High School',
      status: 'Called',
      notes: 'Asked about transport route & Class 8 syllabus',
    },
    {
      studentName: 'Navya Tongar',
      applyingClass: 'Class 3',
      parentName: 'Shri Rinku Tongar',
      phone: '9899441100',
      villageAddress: 'Dadri Bypass, Greater Noida',
      previousSchool: 'Modern Public School',
      status: 'Admitted',
      notes: 'Documents verified and admission confirmed',
    },
  ]);

  // 11B. Student Behaviour & Conduct Reports
  const behaviourInserts = [];
  for (let i = 0; i < class8Students.length; i++) {
    const st = class8Students[i];
    behaviourInserts.push(
      {
        studentId: st._id,
        className: st.className,
        section: st.section,
        academicYear: '2026-27',
        term: 'Term 2 (Oct–Mar)',
        reportDate: toISODateString(),
        punctuality: i % 3 === 0 ? 'Excellent' : 'Good',
        classroomConduct: 'Excellent',
        uniformAndNeatness: 'Neat & Proper',
        homeworkRegularity: i % 4 === 2 ? 'Mostly Regular' : 'Always Regular',
        peerInteraction: i === 0 ? 'Helpful & Polite' : 'Cooperative',
        coCurricular:
          i === 0
            ? 'House Captain nominee; active in Science Quiz & Morning Assembly anchoring.'
            : 'Active participation in Sports Meet & Art Exhibition.',
        overallConductGrade: i === 0 ? 'A+ (Exemplary)' : 'A (Very Good)',
        strengths:
          i === 0
            ? 'Highly respectful towards teachers, neat notebook presentation, and helps classmates.'
            : 'Attentive listener, polite conduct, and punctual in class.',
        improvementAreas:
          i === 0
            ? 'Encourage continued leadership in inter-house debate competitions.'
            : 'Keep improving speed in written classwork.',
        teacherRemarks:
          i === 0
            ? 'Aarav is a role-model student in Class 8-A. Parents are appreciated for strong support.'
            : 'Consistent discipline and positive attitude in class.',
        enteredBy: 'Mrs. Anita Verma',
      },
      {
        studentId: st._id,
        className: st.className,
        section: st.section,
        academicYear: '2026-27',
        term: 'Term 1 (Apr–Sep)',
        reportDate: '2026-09-25',
        punctuality: 'Excellent',
        classroomConduct: 'Excellent',
        uniformAndNeatness: 'Neat & Proper',
        homeworkRegularity: 'Always Regular',
        peerInteraction: 'Helpful & Polite',
        coCurricular: 'Participated in Independence Day cultural programme.',
        overallConductGrade: 'A+ (Exemplary)',
        strengths: 'Polite behaviour, clean uniform, and active participation in group activities.',
        improvementAreas: 'Keep practicing spoken English daily.',
        teacherRemarks: 'Very good start to Session 2026-27.',
        enteredBy: 'Mrs. Anita Verma',
      }
    );
  }
  await BehaviourReport.insertMany(behaviourInserts);

  // 12. Campus Photo Gallery (Custom local generated imagery)
  await GalleryPhoto.insertMany([
    {
      title: 'Lotus Convent School Main Academic Block',
      category: 'Campus & Building',
      imageUrl: '/images/campus-building.jpg',
      description: 'Our spacious, gated academic campus situated at Bambawar, Greater Noida with lush green lawns.',
      uploadedBy: 'Admin',
    },
    {
      title: 'Interactive Smart Classroom Session',
      category: 'Classrooms & Labs',
      imageUrl: '/images/smart-classroom.jpg',
      description: 'Digital smart-board classrooms fostering conceptual clarity and interactive learning.',
      uploadedBy: 'Admin',
    },
    {
      title: 'Modern Computer & Science Laboratories',
      category: 'Classrooms & Labs',
      imageUrl: '/images/science-computer-lab.jpg',
      description: 'Hands-on Physics, Chemistry, Biology, and high-speed Computer Labs for practical excellence.',
      uploadedBy: 'Admin',
    },
    {
      title: 'Annual Cultural Function — Lotus Utsav',
      category: 'Annual Function',
      imageUrl: '/images/annual-function.jpg',
      description: 'Students showcasing classical dance, drama, and academic awards on our Annual Day stage.',
      uploadedBy: 'Admin',
    },
    {
      title: 'Sports Ground & Morning PT Assembly',
      category: 'Sports & Activities',
      imageUrl: '/images/sports-ground.jpg',
      description: 'Dedicated cricket pitch, athletics track, Kho-Kho court, and morning yoga & sports training.',
      uploadedBy: 'Admin',
    },
  ]);

  console.log('Seed completed successfully!');
  console.log('Demo Accounts:');
  console.log('  Principal/Admin -> principal@lotusconventschool.in / Lotus@Admin2026');
  console.log('  Teacher         -> anita.verma@lotusconventschool.in / Lotus@Teacher2026');
  console.log('  Student/Parent  -> LCS-2026-041 (or aarav.parent@lotusconventschool.in) / Lotus@Student2026');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
