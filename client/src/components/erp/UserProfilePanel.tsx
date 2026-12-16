import React from 'react';
import {
  Award,
  BookOpen,
  Building2,
  Calendar,
  GraduationCap,
  IdCard,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  UserCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { SCHOOL_META } from '../../lib/constants';
import { SchoolLogo } from '../common/SchoolLogo';

export function UserProfilePanel() {
  const { user } = useAuth();
  if (!user) return null;

  const teacher = user.teacherProfile;
  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <div className="space-y-6">
      {/* Top Profile Header Card */}
      <div className="bg-gradient-to-br from-[#0F2152] via-[#1E3A8A] to-[#172554] rounded-3xl p-6 sm:p-8 text-white shadow-lg border border-blue-900">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-amber-400 text-[#0F2152] flex items-center justify-center text-2xl sm:text-3xl font-extrabold shadow-md shrink-0">
              {initials || <UserCircle className="w-9 h-9" />}
            </div>
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{user.role === 'admin' ? 'Super Admin / Principal' : 'Faculty Member'}</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold mt-1.5 truncate">{user.name}</h2>
              <p className="text-xs sm:text-sm text-blue-100 mt-0.5">
                {user.designation || (user.role === 'admin' ? 'Principal Office' : 'Teacher')}
              </p>
            </div>
          </div>

          <div className="bg-white/10 border border-white/15 rounded-2xl px-4 py-3 text-xs space-y-1 shrink-0">
            <div className="text-blue-200 font-semibold">Login / Employee ID</div>
            <div className="text-sm font-extrabold text-amber-300 font-mono">
              {teacher?.employeeId || user.loginId || user.email}
            </div>
            <div className="text-[11px] text-emerald-300 font-bold">
              Status: {teacher?.status || 'Active'}
            </div>
          </div>
        </div>
      </div>

      {/* Account & Contact Details */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h3 className="text-base font-extrabold text-[#1E3A8A] flex items-center gap-2">
            <IdCard className="w-5 h-5 text-[#F59E0B]" />
            <span>Official Account Profile</span>
          </h3>
          <div className="divide-y divide-slate-100 text-sm">
            <ProfileRow
              icon={<Mail className="w-4 h-4 text-slate-400" />}
              label="Official Email"
              value={teacher?.email || user.email}
            />
            <ProfileRow
              icon={<Phone className="w-4 h-4 text-slate-400" />}
              label="Contact Number"
              value={teacher?.phone || SCHOOL_META.helpline}
            />
            <ProfileRow
              icon={<ShieldCheck className="w-4 h-4 text-slate-400" />}
              label="Role & Access"
              value={user.role === 'admin' ? 'Principal / Full School ERP' : 'Teacher Academic ERP'}
            />
            <ProfileRow
              icon={<Calendar className="w-4 h-4 text-slate-400" />}
              label="Academic Session"
              value={SCHOOL_META.academicSession}
            />
          </div>
        </div>

        {teacher ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="text-base font-extrabold text-[#1E3A8A] flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-[#F59E0B]" />
              <span>Academic & Faculty Assignment</span>
            </h3>
            <div className="divide-y divide-slate-100 text-sm">
              <ProfileRow
                icon={<Award className="w-4 h-4 text-slate-400" />}
                label="Qualification"
                value={teacher.qualification}
              />
              <ProfileRow
                icon={<Calendar className="w-4 h-4 text-slate-400" />}
                label="Experience & Joining"
                value={`${teacher.experienceYears} years${teacher.joiningDate ? ` (Joined ${teacher.joiningDate})` : ''}`}
              />
              <ProfileRow
                icon={<BookOpen className="w-4 h-4 text-slate-400" />}
                label="Class Teacher Of"
                value={teacher.classTeacherOf || 'None'}
              />
            </div>

            <div className="pt-2 space-y-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Teaching Subjects
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {teacher.subjects.map((sub) => (
                    <span
                      key={sub}
                      className="px-2.5 py-1 rounded-lg bg-blue-50 text-[#1E3A8A] text-xs font-bold"
                    >
                      {sub}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Assigned Classes
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {teacher.assignedClasses.map((cls) => (
                    <span
                      key={cls}
                      className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 text-xs font-bold"
                    >
                      {cls}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="text-base font-extrabold text-[#1E3A8A] flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#F59E0B]" />
              <span>Institution & Campus Profile</span>
            </h3>
            <SchoolLogo size="sm" />
            <div className="divide-y divide-slate-100 text-sm">
              <ProfileRow
                icon={<MapPin className="w-4 h-4 text-slate-400" />}
                label="Campus Address"
                value={SCHOOL_META.fullAddress}
              />
              <ProfileRow
                icon={<Phone className="w-4 h-4 text-slate-400" />}
                label="Helpline"
                value={SCHOOL_META.helpline}
              />
              <ProfileRow
                icon={<BookOpen className="w-4 h-4 text-slate-400" />}
                label="Classes Offered"
                value="Nursery to Class 8 (English Medium)"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ProfileRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="py-2.5 flex items-start justify-between gap-4">
      <span className="inline-flex items-center gap-2 text-slate-500 shrink-0">
        {icon}
        <span>{label}</span>
      </span>
      <span className="font-bold text-slate-900 text-right break-words">{value}</span>
    </div>
  );
}
