import { Link } from 'react-router-dom';
import {
  Award,
  BookOpen,
  CalendarCheck,
  Download,
  ExternalLink,
  FileSpreadsheet,
  IndianRupee,
  LogIn,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { PublicLayout } from '../components/public/PublicLayout';
import { SCHOOL_META } from '../lib/constants';

const APP_FEATURES = [
  {
    title: 'Fee Ledger & Receipts',
    desc: 'View paid installments, pending dues, and share official fee receipts directly.',
    icon: <IndianRupee className="w-5 h-5 text-emerald-700" />,
  },
  {
    title: 'Monthly Attendance',
    desc: 'Track overall attendance percentage and date-wise Present / Absent / Late logs.',
    icon: <CalendarCheck className="w-5 h-5 text-[#1E3A8A]" />,
  },
  {
    title: 'Daily Homework & Notices',
    desc: 'Check subject-wise daily homework assignments and circular updates in real time.',
    icon: <BookOpen className="w-5 h-5 text-amber-600" />,
  },
  {
    title: 'Exam Results & Report Cards',
    desc: 'Access Unit Test, Half-Yearly, and Annual Exam marks, percentage & grades.',
    icon: <Award className="w-5 h-5 text-purple-700" />,
  },
  {
    title: 'Academic Progress Report',
    desc: 'Complete subject-wise performance summary for Nursery to Class 8.',
    icon: <FileSpreadsheet className="w-5 h-5 text-sky-700" />,
  },
  {
    title: 'Behaviour & Conduct Report',
    desc: 'Term-wise discipline, punctuality, uniform neatness, and teacher remarks.',
    icon: <ShieldCheck className="w-5 h-5 text-[#E11D48]" />,
  },
];

export function StudentDashboardPage() {
  return (
    <PublicLayout>
      <section className="py-12 sm:py-16 px-4 bg-gradient-to-b from-[#F8FAFC] to-white">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="rounded-3xl bg-gradient-to-br from-[#0F2152] via-[#1E3A8A] to-[#172554] text-white p-6 sm:p-10 shadow-xl border border-blue-900">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-xs font-extrabold mb-4">
              <Smartphone className="w-3.5 h-3.5 text-amber-300" />
              <span>OFFICIAL ANDROID MOBILE APP • STUDENTS & PARENTS</span>
            </div>

            <h1 className="font-serif text-2xl sm:text-4xl font-extrabold leading-tight">
              Student & Parent Portal is Available Exclusively on Our Mobile App
            </h1>
            <p className="mt-3 text-sm sm:text-base text-blue-100/90 max-w-2xl leading-relaxed">
              The Website ERP is reserved strictly for <strong>Principal / Super Admin</strong> and{' '}
              <strong>Teachers</strong>. Students and parents can log in using their{' '}
              <strong>Admission No.</strong> (e.g. <code className="text-amber-300">LCS-2026-041</code>) directly inside the{' '}
              <strong>{SCHOOL_META.name}</strong> Android Mobile App.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={SCHOOL_META.androidApkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#F59E0B] hover:bg-amber-400 text-[#0F2152] font-extrabold text-sm sm:text-base shadow-lg transition-colors"
              >
                <Download className="w-5 h-5" />
                <span>Download Official Android App (.apk)</span>
              </a>

              <a
                href={SCHOOL_META.androidBuildPageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/25 font-bold text-sm transition-colors"
              >
                <ExternalLink className="w-4 h-4 text-amber-300" />
                <span>Open QR / Expo Install Link</span>
              </a>
            </div>
          </div>

          <div>
            <h2 className="font-serif text-xl sm:text-2xl font-extrabold text-[#1E3A8A] mb-4">
              Included Inside the Student & Parent App
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {APP_FEATURES.map((item) => (
                <div
                  key={item.title}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2"
                >
                  <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center">
                    {item.icon}
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm">{item.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="font-bold text-slate-900 text-sm">
                Are you a Principal or Teacher at {SCHOOL_META.name}?
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                Access the full Website ERP dashboard with your official staff credentials.
              </p>
            </div>
            <Link
              to="/login"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white font-bold text-sm transition-colors shrink-0"
            >
              <LogIn className="w-4 h-4 text-[#F59E0B]" />
              <span>Staff / Admin Login</span>
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
