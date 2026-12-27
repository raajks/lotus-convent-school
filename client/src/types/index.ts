export type UserRole = 'admin' | 'director' | 'teacher' | 'student';

export interface AttendanceClassOption {
  className: string;
  section: string;
  label: string;
  isClassTeacher?: boolean;
}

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
  bloodGroup?: string;
  profilePhoto?: string;
  status: 'Active' | 'Inactive' | 'TC Issued';
  accountEmail?: string;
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
  profilePhoto?: string;
  status: 'Active' | 'On Leave' | 'Inactive';
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  loginId?: string;
  role: UserRole;
  designation?: string;
  phone?: string;
  address?: string;
  profilePhoto?: string;
  allowedClasses?: AttendanceClassOption[];
  allowedAttendanceClasses?: AttendanceClassOption[];
  allowedSubjects?: string[];
  studentProfile?: Student;
  teacherProfile?: Teacher;
}

export interface FeeStructure {
  _id: string;
  className: string;
  academicYear: string;
  admissionFee: number;
  monthlyTuitionFee: number;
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
  breakdown: {
    tuitionBilled: number;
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
  priority?: 'Normal' | 'Important' | 'Urgent';
  isBroadcast?: boolean;
  senderRole?: 'admin' | 'teacher';
  targetClass?: string;
  eventDate?: string;
  isPinned: boolean;
  createdBy: string;
  createdAt: string;
}

export interface SubjectItem {
  _id: string;
  name: string;
  code: string;
  category: 'Core' | 'Language' | 'Science & Math' | 'Co-Curricular' | 'Activity';
  applicableClasses: string[];
  assignedTeacherIds: Array<
    string | { _id: string; name: string; employeeId: string; qualification?: string; profilePhoto?: string; status?: string; classTeacherOf?: string }
  >;
  defaultMaxMarks: number;
  description?: string;
  isActive: boolean;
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
  teacherId?: string;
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

export interface ServiceRule {
  enabled: boolean;
  title: string;
  message: string;
}

export type PageControlKey =
  | 'home'
  | 'about'
  | 'academics'
  | 'facilities'
  | 'gallery'
  | 'admissions'
  | 'contact';

export type ModuleControlKey =
  | 'studentsDirectory'
  | 'teachersDirectory'
  | 'attendance'
  | 'fees'
  | 'homework'
  | 'results'
  | 'behaviour'
  | 'noticesAndCms'
  | 'admissionsCrm';

export interface SystemControlConfig {
  globalSuspended: boolean;
  globalTitle: string;
  globalMessage: string;
  supportContact: string;
  publicWebsite: ServiceRule;
  mobileApp: ServiceRule;
  erpLogin: ServiceRule;
  adminDashboard: ServiceRule;
  directorDashboard: ServiceRule;
  teacherDashboard: ServiceRule;
  studentDashboard: ServiceRule;
  pages: Record<PageControlKey, ServiceRule>;
  modules: Record<ModuleControlKey, ServiceRule>;
  customPasscodeSet?: boolean;
  updatedAt?: string;
}

export interface ServiceBlockInfo {
  scope: string;
  title: string;
  message: string;
  supportContact?: string;
}
