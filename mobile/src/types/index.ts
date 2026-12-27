export type AttendanceStatus = 'Present' | 'Absent';
export type PaymentMode = 'Cash' | 'UPI' | 'Bank Transfer';

export interface StudentProfile {
  _id: string;
  admissionNo: string;
  rollNo: number;
  name: string;
  className: string;
  section: string;
  gender?: string;
  dob?: string;
  fatherName: string;
  motherName?: string;
  contactNo: string;
  villageOrSector: string;
  bloodGroup?: string;
  profilePhoto?: string;
  status: string;
  accountEmail?: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  loginId: string;
  role: 'student';
  designation: string;
  phone?: string;
  address?: string;
  profilePhoto?: string;
  studentProfile?: StudentProfile | null;
}

export interface NoticeItem {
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
  isPinned?: boolean;
  createdBy?: string;
  createdAt?: string;
}

export interface FeeStructureItem {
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

export interface FeePaymentItem {
  _id: string;
  receiptNo: string;
  studentId: string;
  admissionNo: string;
  studentName: string;
  fatherName?: string;
  className: string;
  section: string;
  academicYear?: string;
  monthsCovered: string;
  feeHeads: FeeHeadLine[];
  totalAmount: number;
  paymentMode: PaymentMode;
  transactionRef?: string;
  paidDate: string;
  collectedBy?: string;
  remarks?: string;
}

export interface FeeSummary {
  totalBilled: number;
  totalPaid: number;
  pendingDue: number;
  breakdown?: {
    tuitionBilled: number;
    examBilled: number;
    annualCharges: number;
    monthsElapsed: number;
  };
}

export interface HomeworkItem {
  _id: string;
  className: string;
  section: string;
  subject: string;
  title: string;
  description: string;
  dueDate: string;
  teacherName?: string;
  createdAt?: string;
}

export interface SubjectMark {
  subject: string;
  maxMarks: number;
  obtainedMarks: number;
}

export interface ExamResultItem {
  _id: string;
  studentId: string;
  className: string;
  section: string;
  examType: 'Unit Test' | 'Half-Yearly' | 'Annual Exam';
  academicYear?: string;
  subjects: SubjectMark[];
  totalMax: number;
  totalObtained: number;
  percentage: number;
  grade: string;
  remarks?: string;
  enteredBy?: string;
  createdAt?: string;
}

export interface BehaviourReportItem {
  _id: string;
  studentId: string;
  className: string;
  section: string;
  academicYear?: string;
  term: string;
  reportDate: string;
  punctuality: string;
  classroomConduct: string;
  uniformAndNeatness: string;
  homeworkRegularity: string;
  peerInteraction: string;
  coCurricular?: string;
  overallConductGrade: string;
  strengths?: string;
  improvementAreas?: string;
  teacherRemarks?: string;
  enteredBy?: string;
}

export interface StudentDashboardResponse {
  student: StudentProfile;
  attendanceSummary: {
    totalDays: number;
    present: number;
    absent: number;
    percentage: number;
  };
  recentAttendance: { date: string; status: AttendanceStatus }[];
  feeSummary: FeeSummary;
  recentPayments: FeePaymentItem[];
  recentHomework: HomeworkItem[];
  notices: NoticeItem[];
  latestResult: ExamResultItem | null;
  results: ExamResultItem[];
  latestBehaviour: BehaviourReportItem | null;
}

export interface GalleryPhotoItem {
  _id: string;
  title: string;
  category: string;
  imageUrl: string;
  description?: string;
  uploadedBy?: string;
  createdAt?: string;
}

export interface PublicHomeData {
  school: typeof import('../constants/school').SCHOOL_INFO;
  stats: {
    students: number;
    teachers: number;
    classes: string;
    villagesCovered: number;
  };
  notices: NoticeItem[];
  gallery?: GalleryPhotoItem[];
}

export interface ServiceRule {
  enabled: boolean;
  title: string;
  message: string;
}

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
  studentDashboard: ServiceRule;
  modules: Record<ModuleControlKey, ServiceRule>;
  updatedAt?: string;
}

export interface ServiceBlockInfo {
  scope: string;
  title: string;
  message: string;
  supportContact?: string;
}
