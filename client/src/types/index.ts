export type UserRole = 'admin' | 'teacher' | 'student';

export interface Student {
  _id: string;
  admissionNo: string;
  rollNo: number;
  name: string;
  className: string;
  section: string;
  gender: 'Male' | 'Female' | 'Other';
  dob?: string;
  fatherName: string;
  motherName?: string;
  contactNo: string;
  villageOrSector: string;
  transportRoute: string;
  bloodGroup?: string;
  status: 'Active' | 'Inactive' | 'TC Issued';
}

export interface Teacher {
  _id: string;
  employeeId: string;
  name: string;
  email: string;
  phone: string;
  qualification: string;
  subjects: string[];
  assignedClasses: string[];
  classTeacherOf: string;
  experienceYears: number;
  joiningDate?: string;
  status: 'Active' | 'On Leave' | 'Inactive';
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  loginId?: string;
  role: UserRole;
  designation?: string;
  studentProfile?: Student;
  teacherProfile?: Teacher;
}

export interface FeeStructure {
  _id: string;
  className: string;
  academicYear: string;
  admissionFee: number;
  monthlyTuitionFee: number;
  transportFee: number;
  examFee: number;
  annualCharges: number;
}

export interface FeeHeadLine {
  head: string;
  amount: number;
}

export interface FeePayment {
  _id: string;
  receiptNo: string;
  studentId: string;
  admissionNo: string;
  studentName: string;
  fatherName?: string;
  className: string;
  section: string;
  academicYear: string;
  monthsCovered: string;
  feeHeads: FeeHeadLine[];
  totalAmount: number;
  paymentMode: 'Cash' | 'UPI' | 'Bank Transfer';
  transactionRef?: string;
  paidDate: string;
  collectedBy: string;
  remarks?: string;
}

export interface FeeSummary {
  totalBilled: number;
  totalPaid: number;
  pendingDue: number;
  usesTransport: boolean;
  breakdown: {
    tuitionBilled: number;
    transportBilled: number;
    examBilled: number;
    annualCharges: number;
    monthsElapsed: number;
  };
}

export interface AdmissionEnquiry {
  _id: string;
  studentName: string;
  applyingClass: string;
  parentName: string;
  phone: string;
  villageAddress: string;
  previousSchool: string;
  status: 'New' | 'Called' | 'Campus Visit Scheduled' | 'Admitted';
  notes?: string;
  createdAt: string;
}

export interface Notice {
  _id: string;
  title: string;
  content: string;
  category: 'General' | 'Exam' | 'Holiday' | 'Event' | 'Circular';
  targetAudience: 'All' | 'Students' | 'Teachers' | 'Parents';
  eventDate?: string;
  isPinned: boolean;
  createdBy: string;
  createdAt: string;
}

export interface GalleryPhoto {
  _id: string;
  title: string;
  category: 'Campus & Building' | 'Classrooms & Labs' | 'Annual Function' | 'Sports & Activities';
  imageUrl: string;
  description?: string;
  uploadedBy?: string;
  createdAt: string;
}

export interface Homework {
  _id: string;
  className: string;
  section: string;
  subject: string;
  title: string;
  description: string;
  dueDate: string;
  teacherName: string;
  createdAt: string;
}

export interface SubjectMark {
  subject: string;
  maxMarks: number;
  obtainedMarks: number;
}

export interface ExamResult {
  _id: string;
  studentId: string;
  className: string;
  section: string;
  examType: 'Unit Test' | 'Half-Yearly' | 'Annual Exam';
  academicYear: string;
  subjects: SubjectMark[];
  totalMax: number;
  totalObtained: number;
  percentage: number;
  grade: string;
  remarks?: string;
  enteredBy?: string;
}

export interface TimetablePeriod {
  periodNo: number;
  timeSlot: string;
  subject: string;
  teacherName: string;
  room?: string;
}

export interface TimetableDay {
  _id?: string;
  className: string;
  section: string;
  day: string;
  periods: TimetablePeriod[];
}

export interface BehaviourReport {
  _id: string;
  studentId: string;
  className: string;
  section: string;
  academicYear: string;
  term: 'Term 1 (Apr–Sep)' | 'Term 2 (Oct–Mar)' | 'Monthly Review';
  reportDate: string;
  punctuality: 'Excellent' | 'Good' | 'Needs Improvement';
  classroomConduct: 'Excellent' | 'Good' | 'Satisfactory' | 'Needs Guidance';
  uniformAndNeatness: 'Neat & Proper' | 'Satisfactory' | 'Needs Attention';
  homeworkRegularity: 'Always Regular' | 'Mostly Regular' | 'Needs Follow-up';
  peerInteraction: 'Helpful & Polite' | 'Cooperative' | 'Reserved' | 'Needs Guidance';
  coCurricular: string;
  overallConductGrade:
    | 'A+ (Exemplary)'
    | 'A (Very Good)'
    | 'B+ (Good)'
    | 'B (Satisfactory)'
    | 'C (Needs Guidance)';
  strengths: string;
  improvementAreas: string;
  teacherRemarks: string;
  enteredBy: string;
}
