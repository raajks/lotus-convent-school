export type UserRole = 'admin' | 'director' | 'teacher' | 'student';
export type AttendanceStatus = 'Present' | 'Absent';
export type EnquiryStatus = 'New' | 'Called' | 'Campus Visit Scheduled' | 'Admitted';
export type PaymentMode = 'Cash' | 'UPI' | 'Bank Transfer';

export interface AttendanceClassOption {
  className: string;
  section: string;
  label: string;
  isClassTeacher?: boolean;
}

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

export interface TeacherProfile {
  _id: string;
  employeeId: string;
  name: string;
  email: string;
  phone: string;
  qualification: string;
  subjects: string[];
  assignedClasses: string[];
  classTeacherOf?: string;
  experienceYears?: number;
  joiningDate?: string;
  profilePhoto?: string;
  status: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  loginId: string;
  role: UserRole;
  designation: string;
  phone?: string;
  address?: string;
  profilePhoto?: string;
  allowedAttendanceClasses?: AttendanceClassOption[];
  studentProfile?: StudentProfile | null;
  teacherProfile?: TeacherProfile | null;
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

export interface SubjectItem {
  _id: string;
  name: string;
  code: string;
  category: 'Core' | 'Language' | 'Science & Math' | 'Co-Curricular' | 'Activity';
  applicableClasses: string[];
  assignedTeacherIds: Array<string | { _id: string; name: string; employeeId: string; profilePhoto?: string }>;
  defaultMaxMarks: number;
  description?: string;
  isActive: boolean;
}

export interface EnquiryItem {
  _id: string;
  studentName: string;
  applyingClass: string;
  parentName: string;
  phone: string;
  villageAddress: string;
  previousSchool?: string;
  status: EnquiryStatus;
  notes?: string;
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

export interface AdminLedgerRow {
  student: StudentProfile;
  feeStructure: FeeStructureItem | null;
  totalBilled: number;
  totalPaid: number;
  pendingDue: number;
  payments: FeePaymentItem[];
}

export interface AdminDashboardResponse {
  kpis: {
    totalStudents: number;
    totalTeachers: number;
    todayAttendancePct: number;
    attendanceDateUsed: string;
    presentCount: number;
    absentCount: number;
    totalMarked: number;
    totalFeeCollected: number;
    totalPendingDues: number;
    newEnquiriesCount: number;
    totalEnquiriesCount: number;
    noticesCount: number;
    galleryCount: number;
  };
  monthlyFeeCollection: { month: string; amount: number }[];
  enrollmentByWing: { wing: string; count: number }[];
  enquiryBreakdown: { status: string; count: number }[];
  recentEnquiries: EnquiryItem[];
  recentPayments: FeePaymentItem[];
}

export interface TeacherLecture {
  className: string;
  section: string;
  periodNo: number;
  timeSlot: string;
  subject: string;
  teacherName?: string;
}

export interface TeacherDashboardResponse {
  teacher: TeacherProfile | null;
  allowedAttendanceClasses?: AttendanceClassOption[];
  stats: {
    classTeacherStudents: number;
    homeworkPosted: number;
    markedClassesTodayCount: number;
    todayLecturesCount: number;
  };
  markedClassesToday: string[];
  todayLectures: TeacherLecture[];
  notices: NoticeItem[];
}

export interface AttendanceRosterItem {
  studentId: string;
  admissionNo: string;
  rollNo: number;
  name: string;
  fatherName: string;
  profilePhoto?: string;
  status: AttendanceStatus;
  remarks?: string;
}

export interface TimetablePeriodItem {
  periodNo: number;
  timeSlot: string;
  subject: string;
  teacherId?: string;
  teacherName: string;
  room?: string;
}

export interface TimetableDayItem {
  _id?: string;
  className: string;
  section: string;
  day: string;
  periods: TimetablePeriodItem[];
}

export interface DirectorScheduleLecture {
  day: string;
  className: string;
  section: string;
  periodNo: number;
  timeSlot: string;
  subject: string;
  room: string;
}

export interface DirectorOverviewResponse {
  targetDate: string;
  activeDay: string;
  kpis: {
    totalStudents: number;
    totalTeachers: number;
    todayAttendancePct: number;
    attendanceDateUsed: string;
    totalFeeCollected: number;
    totalPendingDues: number;
    newEnquiriesCount: number;
    totalEnquiriesCount: number;
    noticesCount: number;
    galleryCount: number;
    classesMarkedOnDate: number;
    totalActiveClasses: number;
    homeworkCount: number;
  };
  teacherSchedules: Array<{
    teacher: TeacherProfile;
    todayLectures: DirectorScheduleLecture[];
    weeklyLectures: DirectorScheduleLecture[];
  }>;
  attendanceStatusByClass: Array<{
    className: string;
    section: string;
    enrolled: number;
    marked: boolean;
    present: number;
    absent: number;
    markedByName: string;
  }>;
  absentAlerts: Array<{
    studentId: string;
    name: string;
    admissionNo: string;
    className: string;
    section: string;
    fatherName: string;
    contactNo: string;
    remarks: string;
  }>;
  recentHomework: HomeworkItem[];
  recentResults: Array<Omit<ExamResultItem, 'studentId'> & { studentId: StudentProfile | string }>;
  recentBehaviour: Array<Omit<BehaviourReportItem, 'studentId'> & { studentId: StudentProfile | string }>;
  recentPayments: FeePaymentItem[];
  recentEnquiries: EnquiryItem[];
  notices: NoticeItem[];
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
  directorDashboard?: ServiceRule;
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
