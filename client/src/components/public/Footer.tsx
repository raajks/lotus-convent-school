import { Link } from 'react-router-dom';
import { SchoolLogo } from '../common/SchoolLogo';
import { SCHOOL_META } from '../../lib/constants';

export function Footer() {
  return (
    <footer className="bg-[#0F2152] text-slate-300 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="lg:col-span-2 space-y-4">
            <SchoolLogo size="md" lightText />
            <p className="text-sm text-blue-100/80 max-w-md leading-relaxed">
              "{SCHOOL_META.tagline}" — Providing quality English-medium education from Nursery to Class 8 at
              Bambawar (Dujana), Greater Noida.
            </p>
            <p className="text-xs text-slate-400">{SCHOOL_META.fullAddress}</p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-amber-300 uppercase tracking-wider mb-3">Quick Links</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/about" className="hover:text-white transition-colors">About & Principal</Link></li>
              <li><Link to="/academics" className="hover:text-white transition-colors">Academic Wings</Link></li>
              <li><Link to="/facilities" className="hover:text-white transition-colors">Campus Facilities</Link></li>
              <li><Link to="/gallery" className="hover:text-white transition-colors">Photo Gallery</Link></li>
              <li><Link to="/admissions" className="hover:text-white transition-colors">Admissions 2026-27</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-amber-300 uppercase tracking-wider mb-3">ERP Portals</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/login" className="hover:text-white transition-colors">Principal / Admin Login</Link></li>
              <li><Link to="/login" className="hover:text-white transition-colors">Teacher ERP Portal</Link></li>
              <li><Link to="/student" className="hover:text-white transition-colors">Student / Parent Android App</Link></li>
              <li><Link to="/contact" className="hover:text-white transition-colors">Route Map & Directions</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} Lotus Convent School, Bambawar, Greater Noida. All rights reserved.</p>
          <p>School ERP & Website Platform • Session {SCHOOL_META.academicSession}</p>
        </div>
      </div>
    </footer>
  );
}
