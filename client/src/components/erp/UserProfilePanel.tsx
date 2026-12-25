import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Building2,
  Calendar,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  IdCard,
  KeyRound,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Save,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../lib/api';
import { fileToCompressedDataUrl } from '../../lib/imageUtils';
import { CLASS_LIST, SCHOOL_META, SECTIONS } from '../../lib/constants';
import { AuthUser } from '../../types';
import { SchoolLogo } from '../common/SchoolLogo';
import { ProfileAvatar } from '../common/ProfileAvatar';

interface UserProfilePanelProps {
  onToast?: (type: 'success' | 'error', text: string) => void;
}

const CLASS_SECTION_OPTIONS = CLASS_LIST.flatMap((c) => SECTIONS.map((s) => `${c}-${s}`));

export function UserProfilePanel({ onToast }: UserProfilePanelProps) {
  const { user, updateUser } = useAuth();
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [editing, setEditing] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Profile form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [loginId, setLoginId] = useState('');
  const [designation, setDesignation] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  // Teacher-specific fields
  const [qualification, setQualification] = useState('');
  const [experienceYears, setExperienceYears] = useState(0);
  const [joiningDate, setJoiningDate] = useState('');
  const [subjects, setSubjects] = useState('');
  const [assignedClasses, setAssignedClasses] = useState('');
  const [classTeacherOf, setClassTeacherOf] = useState('None');

  // Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState({ current: false, next: false, confirm: false });

  useEffect(() => {
    if (!user) return;
    const t = user.teacherProfile;
    setName(t?.name || user.name || '');
    setEmail(t?.email || user.email || '');
    setLoginId(user.loginId || '');
    setDesignation(user.designation || '');
    setPhone(t?.phone || user.phone || '');
    setAddress(user.address || SCHOOL_META.fullAddress);
    setQualification(t?.qualification || '');
    setExperienceYears(t?.experienceYears ?? 0);
    setJoiningDate(t?.joiningDate || '');
    setSubjects(t?.subjects?.join(', ') || '');
    setAssignedClasses(t?.assignedClasses?.join(', ') || '');
    setClassTeacherOf(t?.classTeacherOf || 'None');
  }, [user]);

  if (!user) return null;

  const teacher = user.teacherProfile;
  const activePhoto = user.profilePhoto || teacher?.profilePhoto || '';

  const notify = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    onToast?.(type, text);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingPhoto(true);
    setFeedback(null);
    try {
      const dataUrl = await fileToCompressedDataUrl(file);
      const res = await apiRequest<{ message: string; user: AuthUser }>('/auth/profile-photo', {
        method: 'POST',
        body: JSON.stringify({ profilePhoto: dataUrl }),
      });
      updateUser(res.user);
      notify('success', 'Profile picture updated successfully.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to upload profile photo.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRemovePhoto = async () => {
    setUploadingPhoto(true);
    try {
      const res = await apiRequest<{ message: string; user: AuthUser }>('/auth/profile-photo', {
        method: 'POST',
        body: JSON.stringify({ profilePhoto: '' }),
      });
      updateUser(res.user);
      notify('success', 'Profile photo removed.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to remove photo.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setFeedback(null);
    try {
      const payload =
        user.role === 'teacher'
          ? {
              name,
              email,
              phone,
              qualification,
              experienceYears,
              joiningDate,
              subjects,
              assignedClasses,
              classTeacherOf,
            }
          : {
              name,
              email,
              loginId,
              designation,
              phone,
              address,
            };

      const res = await apiRequest<{ message: string; user: AuthUser }>('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      updateUser(res.user);
      setEditing(false);
      notify('success', res.message || 'Profile updated successfully.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (newPassword.trim().length < 6) {
      notify('error', 'New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      notify('error', 'New password and confirm password do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      const res = await apiRequest<{ message: string }>('/auth/password', {
        method: 'PUT',
        body: JSON.stringify({
          currentPassword,
          newPassword: newPassword.trim(),
        }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      notify('success', res.message || 'Password updated successfully.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Profile Header Card */}
      <div className="bg-gradient-to-br from-[#0F2152] via-[#1E3A8A] to-[#172554] rounded-3xl p-6 sm:p-8 text-white shadow-lg border border-blue-900">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              <ProfileAvatar name={user.name} photo={activePhoto} size="lg" />
              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => photoInputRef.current?.click()}
                className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-full bg-[#F59E0B] hover:bg-amber-400 text-[#0F2152] flex items-center justify-center shadow-md border-2 border-[#0F2152]"
                title="Upload / Change Profile Picture"
              >
                <Camera className="w-4 h-4" />
              </button>
            </div>
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>
                  {user.role === 'admin'
                    ? 'Super Admin / Principal'
                    : user.role === 'director'
                    ? 'School Director (Oversight)'
                    : 'Faculty Member'}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold mt-1.5 truncate">{user.name}</h2>
              <p className="text-xs sm:text-sm text-blue-100 mt-0.5">
                {user.designation || (user.role === 'admin' ? 'Principal Office' : user.role === 'director' ? 'Director Desk' : 'Teacher')}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={() => photoInputRef.current?.click()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-bold text-amber-200"
                >
                  <Camera className="w-3 h-3" />
                  <span>{uploadingPhoto ? 'Uploading...' : activePhoto ? 'Change Photo' : 'Upload Photo'}</span>
                </button>
                {activePhoto && (
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={handleRemovePhoto}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-[11px] font-bold text-rose-200"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="bg-white/10 border border-white/15 rounded-2xl px-4 py-3 text-xs space-y-1">
              <div className="text-blue-200 font-semibold">Login / Employee ID</div>
              <div className="text-sm font-extrabold text-amber-300 font-mono">
                {teacher?.employeeId || user.loginId || user.email}
              </div>
              <div className="text-[11px] text-emerald-300 font-bold">
                Status: {teacher?.status || 'Active'}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setEditing((v) => !v);
                setFeedback(null);
              }}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-[#F59E0B] hover:bg-amber-400 text-[#0F2152] text-sm font-extrabold shadow-md transition-colors"
            >
              {editing ? <X className="w-4 h-4" /> : <Pencil className="w-4 h-4" />}
              <span>{editing ? 'Cancel Editing' : 'Edit Profile'}</span>
            </button>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-2xl border px-4 py-3 text-sm font-semibold flex items-center gap-2.5 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Edit Profile Form */}
      {editing ? (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-base font-extrabold text-[#1E3A8A]">
                Edit Complete Account Profile
              </h3>
              <p className="text-xs text-slate-500">
                Changes sync immediately across Lotus Convent School Web ERP & Mobile App
              </p>
            </div>
            {teacher && (
              <span className="px-3 py-1 rounded-full bg-blue-50 text-[#1E3A8A] text-xs font-bold">
                Emp ID: {teacher.employeeId}
              </span>
            )}
          </div>

          {user.role === 'teacher' ? (
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Official Email *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Mobile Number *</label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Qualification *</label>
                <input
                  type="text"
                  required
                  value={qualification}
                  onChange={(e) => setQualification(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Experience (Years)</label>
                <input
                  type="number"
                  min={0}
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Joining Date</label>
                <input
                  type="date"
                  value={joiningDate}
                  onChange={(e) => setJoiningDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Teaching Subjects (comma-separated)
                </label>
                <input
                  type="text"
                  value={subjects}
                  onChange={(e) => setSubjects(e.target.value)}
                  placeholder="Mathematics, Science"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Assigned Classes (comma-separated)
                </label>
                <input
                  type="text"
                  value={assignedClasses}
                  onChange={(e) => setAssignedClasses(e.target.value)}
                  placeholder="Class 6-A, Class 7-A, Class 8-A"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Class Teacher Of</label>
                <select
                  value={classTeacherOf}
                  onChange={(e) => setClassTeacherOf(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                >
                  <option value="None">None (Subject Teacher)</option>
                  {CLASS_SECTION_OPTIONS.map((clsSec) => (
                    <option key={clsSec} value={clsSec}>
                      {clsSec}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Official Email *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Admin Login ID *</label>
                <input
                  type="text"
                  required
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Designation</label>
                <input
                  type="text"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  placeholder="Principal & Director"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Contact Phone</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98110 20327"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Office / Campus Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white text-sm font-bold disabled:opacity-60"
            >
              <Save className="w-4 h-4 text-[#F59E0B]" />
              <span>{savingProfile ? 'Saving...' : 'Save Profile Changes'}</span>
            </button>
          </div>
        </form>
      ) : (
        /* View Mode Cards */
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
                value={teacher?.phone || user.phone || SCHOOL_META.helpline}
              />
              <ProfileRow
                icon={<ShieldCheck className="w-4 h-4 text-slate-400" />}
                label="Role & Access"
                value={
                  user.role === 'admin'
                    ? 'Principal / Full School ERP'
                    : user.role === 'director'
                    ? 'Director Desk (Executive Read-Only)'
                    : 'Teacher Academic ERP'
                }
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
                  value={`${teacher.experienceYears} years${
                    teacher.joiningDate ? ` (Joined ${teacher.joiningDate})` : ''
                  }`}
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
                  label="Campus / Office Address"
                  value={user.address || SCHOOL_META.fullAddress}
                />
                <ProfileRow
                  icon={<Phone className="w-4 h-4 text-slate-400" />}
                  label="School Helpline"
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
      )}

      {/* Password Update Card */}
      <form
        onSubmit={handleChangePassword}
        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
      >
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-base font-extrabold text-[#1E3A8A] flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-[#F59E0B]" />
              <span>Change Account Password</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Update your ERP login password (works for both Web ERP & Android App)
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <PasswordInput
            label="Current Password *"
            value={currentPassword}
            onChange={setCurrentPassword}
            visible={showPwd.current}
            onToggle={() => setShowPwd((p) => ({ ...p, current: !p.current }))}
          />
          <PasswordInput
            label="New Password (min 6 chars) *"
            value={newPassword}
            onChange={setNewPassword}
            visible={showPwd.next}
            onToggle={() => setShowPwd((p) => ({ ...p, next: !p.next }))}
          />
          <PasswordInput
            label="Confirm New Password *"
            value={confirmPassword}
            onChange={setConfirmPassword}
            visible={showPwd.confirm}
            onToggle={() => setShowPwd((p) => ({ ...p, confirm: !p.confirm }))}
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={savingPassword}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F2152] hover:bg-[#1E3A8A] text-white text-sm font-bold disabled:opacity-60 transition-colors"
          >
            <KeyRound className="w-4 h-4 text-[#F59E0B]" />
            <span>{savingPassword ? 'Updating...' : 'Update Password'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

function PasswordInput({
  label,
  value,
  onChange,
  visible,
  onToggle,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  visible: boolean;
  onToggle: () => void;
}) {
  return (
    <div>
      <label className="block text-xs font-bold text-slate-600 mb-1">{label}</label>
      <div className="relative">
        <input
          type={visible ? 'text' : 'password'}
          required
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
        />
        <button
          type="button"
          onClick={onToggle}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1"
          aria-label="Toggle password visibility"
        >
          {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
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
