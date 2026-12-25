import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  KeyRound,
  ShieldCheck,
  Smartphone,
  Users,
  Sparkles,
  LogIn,
  Download,
} from 'lucide-react';
import { SchoolLogo } from '../components/common/SchoolLogo';
import { SCHOOL_META } from '../lib/constants';
import { useAuth } from '../context/AuthContext';
import { useSystemControl } from '../context/SystemControlContext';
import { ServiceUnavailableView } from '../components/common/ServiceUnavailableView';
import { UserRole } from '../types';

interface DemoAccount {
  role: UserRole;
  buttonLabel: string;
  subtitle: string;
  identifier: string;
  password: string;
  badgeColor: string;
  icon: React.ReactNode;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    role: 'admin',
    buttonLabel: 'Login as Principal/Admin',
    subtitle: 'Dr. Rajeshwari Sharma • Full ERP, Schedules, Fees & CMS',
    identifier: 'principal@lotusconventschool.in',
    password: 'Lotus@Admin2026',
    badgeColor: 'border-[#1E3A8A] bg-blue-50/70 hover:bg-blue-100/70 text-[#1E3A8A]',
    icon: <ShieldCheck className="w-5 h-5 text-[#1E3A8A]" />,
  },
  {
    role: 'director',
    buttonLabel: 'Login as Director Desk',
    subtitle: 'Shri Devender Sharma • Executive Read-Only School Oversight',
    identifier: 'director@lotusconventschool.in',
    password: 'Lotus@Director2026',
    badgeColor: 'border-emerald-400 bg-emerald-50/70 hover:bg-emerald-100/80 text-emerald-950',
    icon: <Eye className="w-5 h-5 text-emerald-700" />,
  },
  {
    role: 'teacher',
    buttonLabel: 'Login as Teacher',
    subtitle: 'Mrs. Anita Verma • Class 8-A Attendance, Homework & Marks',
    identifier: 'anita.verma@lotusconventschool.in',
    password: 'Lotus@Teacher2026',
    badgeColor: 'border-amber-400 bg-amber-50/70 hover:bg-amber-100/80 text-amber-900',
    icon: <Users className="w-5 h-5 text-amber-600" />,
  },
];

export function LoginPage() {
  const { login } = useAuth();
  const { getPortalBlock, refreshControl } = useSystemControl();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loginBlock = getPortalBlock('login');
  if (loginBlock) {
    return <ServiceUnavailableView block={loginBlock} onRetry={refreshControl} showHomeLink />;
  }

  const navigateByRole = (role: UserRole) => {
    if (role === 'admin') navigate('/admin');
    else if (role === 'director') navigate('/director');
    else if (role === 'teacher') navigate('/teacher');
    else navigate('/student');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(identifier, password);
      navigateByRole(user.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed. Check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoQuickLogin = async (demo: DemoAccount) => {
    setIdentifier(demo.identifier);
    setPassword(demo.password);
    setError('');
    setLoading(true);
    try {
      const user = await login(demo.identifier, demo.password);
      navigateByRole(user.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed. Ensure database is seeded.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-[#0F2152] via-[#1E3A8A] to-[#172554] flex items-start lg:items-center justify-center px-3 py-4 sm:p-6 overflow-x-hidden">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 rounded-2xl sm:rounded-3xl overflow-hidden bg-white shadow-2xl border border-white/20">
        {/* Block 1: Brand Header (Top on Mobile, Left-Top on Laptop/Desktop) */}
        <div className="min-w-0 lg:col-start-1 lg:row-start-1 bg-[#F8FAFC] px-4 pt-4 pb-3 sm:px-8 sm:pt-7 sm:pb-4 border-b lg:border-b-0 lg:border-r border-slate-200">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E3A8A] hover:text-[#E11D48] transition-colors mb-3 sm:mb-4"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Back to Lotus Convent School Website</span>
          </Link>

          <SchoolLogo size="md" />
          <p className="mt-2 text-xs text-slate-500 leading-relaxed">
            255, Near Pani Ki Tanki, Bambawar (Dujana), Greater Noida, UP - 203207
          </p>
        </div>

        {/* Block 2: Standard Sign In Form (Right below Header on Mobile, Full Right Column on Laptop/Desktop) */}
        <div className="min-w-0 lg:col-start-2 lg:row-start-1 lg:row-span-2 p-5 sm:p-8 lg:p-9 flex flex-col justify-center bg-white border-b lg:border-b-0 border-slate-200">
          <div className="mb-5">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-blue-50 text-[#1E3A8A] flex items-center justify-center mb-3">
              <KeyRound className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <h1 className="font-serif text-xl sm:text-3xl font-extrabold text-[#1E3A8A]">
              Staff & Admin ERP Sign In
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Website ERP is for Principal / Admin, Director & Teachers only. Enter your School Email or ID.
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs sm:text-sm font-medium text-rose-800 break-words">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Staff / Admin Email or Employee ID
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="principal@lotusconventschool.in or LCS-EMP-101"
                className="w-full px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-xl border border-slate-300 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-xl border border-slate-300 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] disabled:opacity-60 text-white font-bold text-sm shadow-md transition-colors"
            >
              <LogIn className="w-4 h-4 text-[#F59E0B]" />
              <span>{loading ? 'Signing In...' : 'Sign In to ERP Portal'}</span>
            </button>
          </form>

          <p className="mt-5 text-[11px] sm:text-xs text-slate-400 text-center">
            Secured with JWT Role-Based Access Control • Lotus Convent School ERP
          </p>
        </div>

        {/* Block 3: One-Click Demo Login Switcher (Below Form on Mobile, Left-Bottom on Laptop/Desktop) */}
        <div className="min-w-0 lg:col-start-1 lg:row-start-2 bg-[#F8FAFC] px-4 py-4 sm:px-8 sm:pb-7 sm:pt-2 lg:border-r border-slate-200 flex flex-col justify-end space-y-2.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-extrabold w-fit">
            <Sparkles className="w-3.5 h-3.5 text-[#E11D48] shrink-0" />
            <span>One-Click Demo Login Switcher</span>
          </div>
          <p className="text-xs text-slate-600">
            Instantly sign into the Principal or Teacher web portal below:
          </p>

          <div className="space-y-2 pt-0.5">
            {DEMO_ACCOUNTS.map((demo) => (
              <button
                key={demo.role}
                type="button"
                disabled={loading}
                onClick={() => handleDemoQuickLogin(demo)}
                className={`w-full text-left p-3 rounded-2xl border-2 transition-colors flex items-start gap-3 disabled:opacity-60 ${demo.badgeColor}`}
              >
                <div className="mt-0.5 shrink-0">{demo.icon}</div>
                <div className="min-w-0 flex-1">
                  <div className="font-extrabold text-sm">{demo.buttonLabel}</div>
                  <div className="text-xs opacity-85 mt-0.5 leading-snug">{demo.subtitle}</div>
                  <div className="text-[11px] font-mono opacity-80 mt-1 flex flex-wrap gap-x-2 gap-y-0.5 break-all">
                    <span>ID: {demo.identifier}</span>
                    <span>• Pass: {demo.password}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>

          <div className="mt-2 p-3.5 rounded-2xl border border-emerald-200 bg-emerald-50/80 space-y-2">
            <div className="flex items-center gap-2 text-emerald-950 font-extrabold text-xs sm:text-sm">
              <Smartphone className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>Students & Parents: Use Official Android App</span>
            </div>
            <p className="text-xs text-emerald-900/85 leading-relaxed">
              Fee Receipts, Attendance, Homework, Results & Behaviour Reports are available exclusively on our mobile app.
            </p>
            <div className="flex flex-wrap gap-2 pt-0.5">
              <a
                href={SCHOOL_META.androidApkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Android App (.apk)</span>
              </a>
              <Link
                to="/student"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-emerald-300 bg-white text-emerald-900 font-bold text-xs hover:bg-emerald-100 transition-colors"
              >
                <span>App Details</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
