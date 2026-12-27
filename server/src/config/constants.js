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
];

export const SECTIONS = ['A', 'B'];

export const GALLERY_CATEGORIES = [
  'Campus & Building',
  'Classrooms & Labs',
  'Annual Function',
  'Sports & Activities',
];

export const ENQUIRY_STATUSES = [
  'New',
  'Called',
  'Campus Visit Scheduled',
  'Admitted',
];

export const EXAM_TYPES = ['Unit Test', 'Half-Yearly', 'Annual Exam'];

export const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

/**
 * Calculates Indian CBSE-style grade from percentage.
 */
export function calculateGrade(percentage) {
  if (percentage >= 91) return 'A1';
  if (percentage >= 81) return 'A2';
  if (percentage >= 71) return 'B1';
  if (percentage >= 61) return 'B2';
  if (percentage >= 51) return 'C1';
  if (percentage >= 41) return 'C2';
  if (percentage >= 33) return 'D';
  return 'E (Needs Improvement)';
}

/**
 * Standardizes date string to YYYY-MM-DD in local/IST-safe format.
 */
export function toISODateString(dateInput = new Date()) {
  const d = new Date(dateInput);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Computes expected fee billed to date (9 months Apr-Dec for 2026-27 session)
 * plus one term exam fee and annual charges.
 */
export function computeStudentFeeSummary(_student, feeStructure, payments = [], monthsElapsed = 9) {
  const baseTuition = (feeStructure?.monthlyTuitionFee || 0) * monthsElapsed;
  const examBilled = feeStructure?.examFee || 0;
  const annualCharges = feeStructure?.annualCharges || 0;

  const totalBilled = baseTuition + examBilled + annualCharges;
  const totalPaid = payments.reduce((sum, p) => sum + (p.totalAmount || 0), 0);
  const pendingDue = Math.max(0, totalBilled - totalPaid);

  return {
    totalBilled,
    totalPaid,
    pendingDue,
    breakdown: {
      tuitionBilled: baseTuition,
      examBilled,
      annualCharges,
      monthsElapsed,
    },
  };
}

/**
 * Parses a "Class 8-A" or "Class 8" string into { className, section, label }.
 */
export function parseClassSectionLabel(raw) {
  const value = String(raw || '').trim();
  if (!value || value === 'None') return null;
  const lastDash = value.lastIndexOf('-');
  if (lastDash > 0) {
    const cls = value.slice(0, lastDash).trim();
    const sec = value.slice(lastDash + 1).trim() || 'A';
    if (CLASS_LIST.includes(cls) && SECTIONS.includes(sec)) {
      return { className: cls, section: sec, label: `${cls}-${sec}` };
    }
  }
  if (CLASS_LIST.includes(value)) {
    return { className: value, section: 'A', label: `${value}-A` };
  }
  return null;
}

/**
 * Resolves every class-section assigned to a teacher for attendance marking
 * (union of classTeacherOf + assignedClasses, zero unassigned classes).
 */
export function getTeacherAttendanceClasses(teacher) {
  if (!teacher) return [];
  const byLabel = new Map();

  const primary = parseClassSectionLabel(teacher.classTeacherOf);
  if (primary) {
    byLabel.set(primary.label, { ...primary, isClassTeacher: true });
  }

  for (const item of teacher.assignedClasses || []) {
    const parsed = parseClassSectionLabel(item);
    if (!parsed) continue;
    const existing = byLabel.get(parsed.label);
    byLabel.set(parsed.label, {
      ...parsed,
      isClassTeacher: existing ? existing.isClassTeacher : false,
    });
  }

  return Array.from(byLabel.values()).sort((a, b) => {
    const clsDiff = CLASS_LIST.indexOf(a.className) - CLASS_LIST.indexOf(b.className);
    if (clsDiff !== 0) return clsDiff;
    return SECTIONS.indexOf(a.section) - SECTIONS.indexOf(b.section);
  });
}
