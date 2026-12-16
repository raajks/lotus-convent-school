export const SCHOOL_META = {
  name: 'Lotus Convent School',
  shortName: 'LCS',
  tagline: 'Nurturing Excellence, Values & Holistic Growth',
  heroHeadline: 'Empowering Young Minds in Greater Noida for a Brighter Tomorrow',
  topBarAddress: '255, Near Pani Ki Tanki, Bambawar, Greater Noida (UP) - 203207',
  fullAddress: '255, Lotus Convent School, Near Pani Ki Tanki, Bambawar (Dujana), Greater Noida, Uttar Pradesh – 203207, India',
  helpline: '+91 98110 20327',
  email: 'info@lotusconventschool.in',
  academicSession: '2026-27',
  coordinates: { lat: 28.6249, lng: 77.5374 },
  googleMapsUrl: 'https://www.google.com/maps/dir/?api=1&destination=28.6249,77.5374',
  googleMapsEmbedUrl: 'https://maps.google.com/maps?q=28.6249,77.5374&z=15&output=embed',
  androidApkUrl: 'https://expo.dev/artifacts/eas/X0ECAIO5ZN9nsaFKCRyJvkxs59bAZDvMgJJIbyGRkt4.apk',
  androidBuildPageUrl: 'https://expo.dev/accounts/raajk/projects/lotus-convent-school/builds/6d471c32-48fc-4fb1-81ca-c64fe2604701',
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

export const TRANSPORT_ROUTES = [
  'Self / Walk',
  'Route 1 - Bambawar & Dujana',
  'Route 2 - Badalpur & Chhapraula',
  'Route 3 - Dadri Bypass & GT Road',
  'Route 4 - Greater Noida West / Sector 16B',
] as const;

export const GALLERY_CATEGORIES = [
  'Campus & Building',
  'Classrooms & Labs',
  'Annual Function',
  'Sports & Activities',
] as const;

export const ENQUIRY_STATUSES = [
  'New',
  'Called',
  'Campus Visit Scheduled',
  'Admitted',
] as const;

export const EXAM_TYPES = ['Unit Test', 'Half-Yearly', 'Annual Exam'] as const;

export const DEFAULT_SUBJECTS = [
  'English',
  'Hindi',
  'Mathematics',
  'Science',
  'Social Studies',
  'Computer Science',
];

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

/**
 * Converts integer rupees to Indian words for official fee receipts.
 */
export function numberToIndianWords(num: number): string {
  const n = Math.floor(Math.max(0, num || 0));
  if (n === 0) return 'Zero Rupees Only';

  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const twoDigits = (x: number): string => {
    if (x < 20) return ones[x];
    return `${tens[Math.floor(x / 10)]}${x % 10 ? ' ' + ones[x % 10] : ''}`;
  };

  const parts: string[] = [];
  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const hundred = Math.floor((n % 1000) / 100);
  const rest = n % 100;

  if (crore) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (hundred) parts.push(`${ones[hundred]} Hundred`);
  if (rest) parts.push(twoDigits(rest));

  return `Rupees ${parts.join(' ').trim()} Only`;
}
