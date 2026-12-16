import React from 'react';
import {
  Award,
  Bus,
  Calendar,
  Droplets,
  GraduationCap,
  Mail,
  MapPin,
  Pencil,
  Phone,
  User,
} from 'lucide-react';
import { Student, Teacher } from '../../types';
import { Modal } from '../common/Modal';

export function StudentProfileModal({
  student,
  onClose,
  onEdit,
}: {
  student: Student | null;
  onClose: () => void;
  onEdit?: (student: Student) => void;
}) {
  return (
    <Modal
      open={Boolean(student)}
      title="Student Complete Profile"
      onClose={onClose}
      maxWidth="max-w-2xl"
    >
      {student && (
        <div className="space-y-5">
          <div className="bg-gradient-to-r from-[#0F2152] to-[#1E3A8A] rounded-2xl p-5 text-white flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-amber-400 text-[#0F2152] flex items-center justify-center font-extrabold text-lg">
                {student.name.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <h4 className="text-lg font-extrabold">{student.name}</h4>
                <p className="text-xs text-blue-100">
                  {student.className} - Section {student.section} • Roll No. #{student.rollNo}
                </p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-amber-300 font-bold">{student.admissionNo}</div>
              <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-white/15 text-xs font-bold">
                {student.status}
              </span>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <DetailCard
              icon={<User className="w-4 h-4 text-[#1E3A8A]" />}
              label="Father's Name"
              value={student.fatherName}
            />
            <DetailCard
              icon={<User className="w-4 h-4 text-[#1E3A8A]" />}
              label="Mother's Name"
              value={student.motherName || 'Not Recorded'}
            />
            <DetailCard
              icon={<Phone className="w-4 h-4 text-emerald-700" />}
              label="Parent Contact"
              value={student.contactNo}
              href={`tel:${student.contactNo.replace(/\s+/g, '')}`}
            />
            <DetailCard
              icon={<Calendar className="w-4 h-4 text-amber-600" />}
              label="Date of Birth & Gender"
              value={`${student.dob || 'Not Recorded'} • ${student.gender}`}
            />
            <DetailCard
              icon={<Droplets className="w-4 h-4 text-rose-600" />}
              label="Blood Group"
              value={student.bloodGroup || 'Not Specified'}
            />
            <DetailCard
              icon={<MapPin className="w-4 h-4 text-[#1E3A8A]" />}
              label="Village / Sector"
              value={student.villageOrSector}
            />
            <div className="sm:col-span-2">
              <DetailCard
                icon={<Bus className="w-4 h-4 text-amber-600" />}
                label="Transport Route"
                value={student.transportRoute || 'Self / Walk'}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            {onEdit && (
              <button
                type="button"
                onClick={() => {
                  const target = student;
                  onClose();
                  onEdit(target);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1E3A8A] text-white text-xs font-bold hover:bg-[#0F2152]"
              >
                <Pencil className="w-3.5 h-3.5 text-[#F59E0B]" />
                <span>Edit Student</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

export function TeacherProfileModal({
  teacher,
  onClose,
  onEdit,
}: {
  teacher: Teacher | null;
  onClose: () => void;
  onEdit?: (teacher: Teacher) => void;
}) {
  return (
    <Modal
      open={Boolean(teacher)}
      title="Faculty Complete Profile"
      onClose={onClose}
      maxWidth="max-w-2xl"
    >
      {teacher && (
        <div className="space-y-5">
          <div className="bg-gradient-to-r from-[#0F2152] to-[#1E3A8A] rounded-2xl p-5 text-white flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-amber-400 text-[#0F2152] flex items-center justify-center font-extrabold text-lg">
                {teacher.name.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <h4 className="text-lg font-extrabold">{teacher.name}</h4>
                <p className="text-xs text-blue-100">{teacher.qualification}</p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-amber-300 font-bold">{teacher.employeeId}</div>
              <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-white/15 text-xs font-bold">
                {teacher.status}
              </span>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <DetailCard
              icon={<Mail className="w-4 h-4 text-[#1E3A8A]" />}
              label="Email Address"
              value={teacher.email}
            />
            <DetailCard
              icon={<Phone className="w-4 h-4 text-emerald-700" />}
              label="Mobile Contact"
              value={teacher.phone}
              href={`tel:${teacher.phone.replace(/\s+/g, '')}`}
            />
            <DetailCard
              icon={<Award className="w-4 h-4 text-amber-600" />}
              label="Class Teacher Of"
              value={teacher.classTeacherOf || 'None'}
            />
            <DetailCard
              icon={<Calendar className="w-4 h-4 text-slate-600" />}
              label="Experience & Joining"
              value={`${teacher.experienceYears} years${teacher.joiningDate ? ` • ${teacher.joiningDate}` : ''}`}
            />
          </div>

          <div className="space-y-3">
            <div>
              <div className="text-xs font-bold uppercase text-slate-500 mb-1.5 flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5" /> Subjects Taught
              </div>
              <div className="flex flex-wrap gap-1.5">
                {teacher.subjects.map((s) => (
                  <span key={s} className="px-2.5 py-1 rounded-lg bg-blue-50 text-[#1E3A8A] text-xs font-bold">
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-bold uppercase text-slate-500 mb-1.5">Assigned Classes</div>
              <div className="flex flex-wrap gap-1.5">
                {teacher.assignedClasses.map((c) => (
                  <span key={c} className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 text-xs font-bold">
                    {c}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            {onEdit && (
              <button
                type="button"
                onClick={() => {
                  const target = teacher;
                  onClose();
                  onEdit(target);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1E3A8A] text-white text-xs font-bold hover:bg-[#0F2152]"
              >
                <Pencil className="w-3.5 h-3.5 text-[#F59E0B]" />
                <span>Edit Teacher</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

function DetailCard({
  icon,
  label,
  value,
  href,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  href?: string;
}) {
  return (
    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-slate-500">
        {icon}
        <span>{label}</span>
      </div>
      {href ? (
        <a href={href} className="mt-1 inline-block font-bold text-[#1E3A8A] hover:underline">
          {value}
        </a>
      ) : (
        <div className="mt-1 font-bold text-slate-900 break-words">{value}</div>
      )}
    </div>
  );
}
