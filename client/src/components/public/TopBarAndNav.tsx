import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { MapPin, Phone, LogIn, Menu, X, Sparkles } from 'lucide-react';
import { SchoolLogo } from '../common/SchoolLogo';
import { SCHOOL_META } from '../../lib/constants';
import { useAuth } from '../../context/AuthContext';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'About Us', to: '/about' },
  { label: 'Academics', to: '/academics' },
  { label: 'Facilities', to: '/facilities' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'Admissions', to: '/admissions' },
  { label: 'Contact & Map', to: '/contact' },
];

export function TopBarAndNav() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();

  const portalHref = user
    ? user.role === 'admin'
      ? '/admin'
      : user.role === 'director'
      ? '/director'
      : user.role === 'teacher'
      ? '/teacher'
      : '/login'
    : '/login';

  return (
    <header className="sticky top-0 z-40 shadow-sm">
      {/* Top Info Bar (hidden on mobile/tablet; shown on desktop) */}
      <div className="hidden lg:block bg-[#0F2152] text-slate-100 text-xs py-2 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <span className="inline-flex items-center gap-1.5 text-slate-200">
              <MapPin className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
              <span>{SCHOOL_META.topBarAddress}</span>
            </span>
            <a
              href={`tel:${SCHOOL_META.helpline.replace(/\s+/g, '')}`}
              className="inline-flex items-center gap-1.5 text-amber-300 hover:text-amber-200 font-semibold transition-colors"
            >
              <Phone className="w-3.5 h-3.5 shrink-0" />
              <span>Admission Helpline: {SCHOOL_META.helpline}</span>
            </a>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E11D48]/20 text-rose-200 border border-rose-400/30 font-medium">
              <Sparkles className="w-3 h-3 text-amber-300" />
              Session 2026-27 Open
            </span>
            <Link
              to={portalHref}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#F59E0B] hover:bg-amber-400 text-[#0F2152] font-bold transition-colors"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{user ? `Go to ${user.role.toUpperCase()} Portal` : 'ERP Portal Login'}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
          <Link to="/" className="focus:outline-none min-w-0">
            <SchoolLogo size="md" />
          </Link>

          <div className="hidden lg:flex items-center gap-6">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `text-sm font-semibold transition-colors relative py-1 after:content-[''] after:absolute after:bottom-0 after:left-0 after:h-0.5 after:bg-[#F59E0B] after:transition-all ${
                    isActive
                      ? 'text-[#1E3A8A] font-extrabold after:w-full'
                      : 'text-slate-700 hover:text-[#1E3A8A] after:w-0 hover:after:w-full'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <Link
              to="/admissions"
              className="px-4 py-2 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white text-sm font-bold shadow-sm transition-colors"
            >
              Apply Now
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-2 shadow-lg">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `block px-3 py-2 rounded-lg text-sm font-semibold ${
                    isActive
                      ? 'bg-blue-50 text-[#1E3A8A] font-extrabold'
                      : 'text-slate-700 hover:bg-blue-50 hover:text-[#1E3A8A]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <div className="pt-2 flex flex-col gap-2">
              <Link
                to="/admissions"
                onClick={() => setMobileOpen(false)}
                className="w-full text-center px-4 py-2.5 rounded-xl bg-[#F59E0B] text-[#0F2152] font-bold text-sm"
              >
                Admissions Open 2026-27
              </Link>
              <Link
                to={portalHref}
                onClick={() => setMobileOpen(false)}
                className="w-full text-center px-4 py-2.5 rounded-xl bg-[#1E3A8A] text-white font-bold text-sm"
              >
                {user ? 'Open ERP Dashboard' : 'Staff / Admin ERP Login'}
              </Link>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
