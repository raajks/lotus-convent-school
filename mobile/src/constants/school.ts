export const COLORS = {
  navy: '#1E3A8A',
  navyDark: '#0F2152',
  royalBlue: '#2563EB',
  skyCanvas: '#F3F7FE',
  skyTint: '#E5EEFF',
  blueSoft: '#EFF6FF',
  gold: '#D97706',
  goldBright: '#F59E0B',
  goldSoft: '#FEF3C7',
  rose: '#E11D48',
  white: '#FFFFFF',
  background: '#F4F7FE',
  surface: '#FFFFFF',
  border: '#E2E8F0',
  text: '#0F172A',
  textSecondary: '#334155',
  muted: '#64748B',
  success: '#15803D',
  successBg: '#DCFCE7',
  warning: '#B45309',
  warningBg: '#FEF3C7',
  danger: '#BE123C',
  dangerBg: '#FFE4E6',
} as const;

export const GALLERY_CATEGORIES = [
  'All',
  'Campus & Building',
  'Classrooms & Labs',
  'Annual Function',
  'Sports & Activities',
] as const;

export const SCHOOL_INFO = {
  name: 'Lotus Convent School',
  shortName: 'LCS',
  tagline: 'Nurturing Excellence, Values & Holistic Growth',
  address: '255, Near Pani Ki Tanki, Bambawar (Dujana), Greater Noida, Uttar Pradesh – 203207, India',
  shortAddress: '255, Near Pani Ki Tanki, Bambawar, Greater Noida (UP) - 203207',
  helpline: '+91 98110 20327',
  officeEmail: 'info@lotusconventschool.in',
  academicYear: '2026-27',
  coordinates: { lat: 28.6249, lng: 77.5374 },
};

export const CLASS_LIST = [
  'Nursery',
  'LKG',
  'UKG',
  'Class 1',
  'Class 2',
  'Class 3',
  'Class 4',
  'Class 5',
  'Class 6',
  'Class 7',
  'Class 8',
] as const;

export const SECTIONS = ['A', 'B'] as const;

export const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export const SCHEDULE_BELL_PRESETS = [
  { periodNo: 1, label: 'Period 1', start: '08:00 AM', end: '08:40 AM', timeSlot: '08:00 AM - 08:40 AM' },
  { periodNo: 2, label: 'Period 2', start: '08:40 AM', end: '09:20 AM', timeSlot: '08:40 AM - 09:20 AM' },
  { periodNo: 3, label: 'Period 3', start: '09:20 AM', end: '10:00 AM', timeSlot: '09:20 AM - 10:00 AM' },
  { periodNo: 4, label: 'Period 4', start: '10:20 AM', end: '11:00 AM', timeSlot: '10:20 AM - 11:00 AM' },
  { periodNo: 5, label: 'Period 5', start: '11:00 AM', end: '11:40 AM', timeSlot: '11:00 AM - 11:40 AM' },
  { periodNo: 6, label: 'Period 6', start: '11:40 AM', end: '12:20 PM', timeSlot: '11:40 AM - 12:20 PM' },
  { periodNo: 7, label: 'Period 7', start: '12:20 PM', end: '01:00 PM', timeSlot: '12:20 PM - 01:00 PM' },
] as const;

export const ENQUIRY_STATUSES = [
  'New',
  'Called',
  'Campus Visit Scheduled',
  'Admitted',
] as const;

export const EXAM_TYPES = ['Unit Test', 'Half-Yearly', 'Annual Exam'] as const;

export const NOTICE_CATEGORIES = ['General', 'Exam', 'Holiday', 'Event', 'Circular'] as const;

export const TARGET_AUDIENCES = ['All', 'Students', 'Teachers', 'Parents'] as const;

export const PAYMENT_MODES = ['Cash', 'UPI', 'Bank Transfer'] as const;

export const BEHAVIOUR_TERMS = [
  'Term 1 (Apr–Sep)',
  'Term 2 (Oct–Mar)',
  'Monthly Review',
] as const;

export const PUNCTUALITY_OPTIONS = ['Excellent', 'Good', 'Needs Improvement'] as const;
export const CONDUCT_OPTIONS = ['Excellent', 'Good', 'Satisfactory', 'Needs Guidance'] as const;
export const UNIFORM_OPTIONS = ['Neat & Proper', 'Satisfactory', 'Needs Attention'] as const;
export const HOMEWORK_REG_OPTIONS = ['Always Regular', 'Mostly Regular', 'Needs Follow-up'] as const;
export const PEER_OPTIONS = ['Helpful & Polite', 'Cooperative', 'Reserved', 'Needs Guidance'] as const;
export const CONDUCT_GRADES = [
  'A+ (Exemplary)',
  'A (Very Good)',
  'B+ (Good)',
  'B (Satisfactory)',
  'C (Needs Guidance)',
] as const;

export const ATTENDANCE_STATUSES = ['Present', 'Absent'] as const;

export function getDefaultSubjectsForClass(className: string): string[] {
  if (['Nursery', 'LKG', 'UKG'].includes(className)) {
    return ['English', 'Hindi', 'Mathematics', 'Drawing & Rhymes', 'General Knowledge'];
  }
  if (['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5'].includes(className)) {
    return ['English', 'Hindi', 'Mathematics', 'EVS', 'Computer'];
  }
  return ['English', 'Hindi', 'Mathematics', 'Science', 'Social Science', 'Computer'];
}

export function formatINR(amount: number | undefined | null): string {
  const num = Number(amount || 0);
  try {
    return `₹${num.toLocaleString('en-IN')}`;
  } catch {
    return `₹${num}`;
  }
}

export function getTodayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getCurrentMonthISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function calculateGradeClient(percentage: number): string {
  if (percentage >= 91) return 'A1';
  if (percentage >= 81) return 'A2';
  if (percentage >= 71) return 'B1';
  if (percentage >= 61) return 'B2';
  if (percentage >= 51) return 'C1';
  if (percentage >= 41) return 'C2';
  if (percentage >= 33) return 'D';
  return 'E (Needs Improvement)';
}

export const DEMO_ACCOUNTS = [
  {
    label: 'Principal / Admin',
    identifier: 'principal@lotusconventschool.in',
    password: 'Lotus@Admin2026',
    role: 'admin' as const,
  },
  {
    label: 'Director Desk (Read-Only)',
    identifier: 'director@lotusconventschool.in',
    password: 'Lotus@Director2026',
    role: 'director' as const,
  },
  {
    label: 'Teacher (Anita Verma)',
    identifier: 'anita.verma@lotusconventschool.in',
    password: 'Lotus@Teacher2026',
    role: 'teacher' as const,
  },
  {
    label: 'Student / Parent (Class 8)',
    identifier: 'LCS-2026-041',
    password: 'Lotus@Student2026',
    role: 'student' as const,
  },
];
