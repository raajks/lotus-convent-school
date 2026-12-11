import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  KeyRound,
  ShieldCheck,
  GraduationCap,
  Users,
  Sparkles,
  LogIn,
} from 'lucide-react';
import { SchoolLogo } from '../components/common/SchoolLogo';
import { useAuth } from '../context/AuthContext';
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
    subtitle: 'Dr. Rajeshwari Sharma • Full ERP, Fees, CRM & Website CMS',
    identifier: 'principal@lotusconventschool.in',
    password: 'Lotus@Admin2026',
    badgeColor: 'border-[#1E3A8A] bg-blue-50/70 hover:bg-blue-100/70 text-[#1E3A8A]',
    icon: <ShieldCheck className="w-5 h-5 text-[#1E3A8A]" />,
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
  {
    role: 'student',
    buttonLabel: 'Login as Student/Parent',
    subtitle: 'Aarav Nagar (LCS-2026-041) • Attendance, Fees & Report Card',
    identifier: 'LCS-2026-041',
    password: 'Lotus@Student2026',
    badgeColor: 'border-rose-300 bg-rose-50/70 hover:bg-rose-100/70 text-rose-900',
    icon: <GraduationCap className="w-5 h-5 text-[#E11D48]" />,
  },
];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const navigateByRole = (role: UserRole) => {
    if (role === 'admin') navigate('/admin');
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
    <div className="min-h-screen bg-gradient-to-br from-[#0F2152] via-[#1E3A8A] to-[#172554] flex items-center justify-center p-4 sm:p-6 overflow-x-hidden">
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-5xl grid lg:grid-cols-12 rounded-3xl overflow-hidden bg-white shadow-2xl border border-white/20"
      >
        {/* Left Brand & Demo Login Switcher */}
        <motion.div
          initial={{ opacity: 0, x: -28 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-6 bg-[#F8FAFC] p-7 sm:p-9 border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col justify-between space-y-6"
        >
          <div>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E3A8A] hover:text-[#E11D48] transition-colors mb-6"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Lotus Convent School Website</span>
            </Link>

            <SchoolLogo size="md" />
            <p className="mt-3 text-xs text-slate-500">
              255, Near Pani Ki Tanki, Bambawar (Dujana), Greater Noida, UP - 203207
            </p>
          </div>

          {/* One-Click Demo Login Switcher */}
          <div className="space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-extrabold">
              <Sparkles className="w-3.5 h-3.5 text-[#E11D48]" />
              <span>One-Click Demo Login Switcher</span>
            </div>
            <p className="text-xs text-slate-600">
              Instantly sign into any ERP portal below to demonstrate Principal, Teacher, and Student/Parent views:
            </p>

            <div className="space-y-2.5 pt-1">
              {DEMO_ACCOUNTS.map((demo, idx) => (
                <motion.button
                  key={demo.role}
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemoQuickLogin(demo)}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -2, scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  transition={{ duration: 0.4, delay: 0.14 + idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                  className={`w-full text-left p-3.5 rounded-2xl border-2 transition-colors flex items-start gap-3 disabled:opacity-60 ${demo.badgeColor}`}
                >
                  <div className="mt-0.5 shrink-0">{demo.icon}</div>
                  <div className="min-w-0 flex-1">
                    <div className="font-extrabold text-sm">{demo.buttonLabel}</div>
                    <div className="text-xs opacity-85 mt-0.5">{demo.subtitle}</div>
                    <div className="text-[11px] font-mono opacity-75 mt-1 truncate">
                      ID: {demo.identifier} • Pass: {demo.password}
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Right Standard Login Form */}
        <motion.div
          initial={{ opacity: 0, x: 28 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.55, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-center"
        >
          <div className="mb-6">
            <div className="w-11 h-11 rounded-2xl bg-blue-50 text-[#1E3A8A] flex items-center justify-center mb-4">
              <KeyRound className="w-6 h-6" />
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-extrabold text-[#1E3A8A]">
              ERP Portal Sign In
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Enter your School Email, Admission No. (e.g. LCS-2026-041), or Employee ID.
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm font-medium text-rose-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Email / Admission No. / Employee ID
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="principal@lotusconventschool.in or LCS-2026-041"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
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
                className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] disabled:opacity-60 text-white font-bold text-sm shadow-md transition-colors"
            >
              <LogIn className="w-4 h-4 text-[#F59E0B]" />
              <span>{loading ? 'Signing In...' : 'Sign In to ERP Portal'}</span>
            </button>
          </form>

          <p className="mt-6 text-xs text-slate-400 text-center">
            Secured with JWT Role-Based Access Control • Lotus Convent School ERP
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
}
