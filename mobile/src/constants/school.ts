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

export function formatINR(amount: number | undefined | null): string {
  const num = Number(amount || 0);
  try {
    return `₹${num.toLocaleString('en-IN')}`;
  } catch {
    return `₹${num}`;
  }
}

export function getCurrentMonthISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export const DEMO_STUDENT_ACCOUNT = {
  label: 'Demo Student / Parent (Class 8)',
  identifier: 'LCS-2026-041',
  password: 'Lotus@Student2026',
};
