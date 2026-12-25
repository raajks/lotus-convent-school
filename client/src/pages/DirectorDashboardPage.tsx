import { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  BookOpen,
  CalendarCheck,
  Clock,
  IndianRupee,
  LayoutDashboard,
  UserCircle,
  Users,
} from 'lucide-react';
import { ErpLayout, NavItem } from '../components/erp/ErpLayout';
import { UserProfilePanel } from '../components/erp/UserProfilePanel';
import {
  DirectorDirectoryReadOnlyTab,
  DirectorHomeworkAndAcademicsTab,
  DirectorNoticesReadOnlyTab,
  DirectorOverviewData,
  DirectorOverviewTab,
  DirectorReadOnlyBanner,
  DirectorSchedulesTab,
} from '../components/erp/director/DirectorDeskViews';
import { ServiceUnavailableView } from '../components/common/ServiceUnavailableView';
import { ErpDashboardSkeleton } from '../components/common/ErpSkeleton';
import { ToastContainer, ToastMessage } from '../components/common/Toast';
import { useAuth } from '../context/AuthContext';
import { useSystemControl } from '../context/SystemControlContext';
import { apiRequest } from '../lib/api';
import { formatINR } from '../lib/constants';
import { AdmissionEnquiry, FeePayment, Student, Teacher } from '../types';

export function DirectorDashboardPage() {
  const { logout } = useAuth();
  const { getPortalBlock, refreshControl } = useSystemControl();
  const [activeTab, setActiveTab] = useState('overview');
  const [targetDate, setTargetDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [overview, setOverview] = useState<DirectorOverviewData | null>(null);
  const [directory, setDirectory] = useState<{
    students: Student[];
    teachers: Teacher[];
    enquiries: AdmissionEnquiry[];
  } | null>(null);
  const [feeRows, setFeeRows] = useState<{
    ledger: Array<{ student: Student; totalBilled: number; totalPaid: number; pendingDue: number }>;
    recentPayments: FeePayment[];
  } | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((type: 'success' | 'error', text: string) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  }, []);

  const loadAll = useCallback(async () => {
    try {
      const [ov, dir, fee] = await Promise.all([
        apiRequest<DirectorOverviewData>(`/director/overview?date=${targetDate}`),
        apiRequest<{ students: Student[]; teachers: Teacher[]; enquiries: AdmissionEnquiry[] }>('/director/directory'),
        apiRequest<{
          ledger: Array<{ student: Student; totalBilled: number; totalPaid: number; pendingDue: number }>;
          recentPayments: FeePayment[];
        }>('/director/fees'),
      ]);
      setOverview(ov);
      setDirectory(dir);
      setFeeRows(fee);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Failed to load Director Desk');
    }
  }, [pushToast, targetDate]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const portalBlock = getPortalBlock('director');
  if (portalBlock) {
    return (
      <ServiceUnavailableView
        block={portalBlock}
        onRetry={refreshControl}
        onSignOut={logout}
        showHomeLink
      />
    );
  }

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Director Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'schedules', label: 'Teacher Schedules', icon: <Clock className="w-4 h-4" /> },
    { id: 'attendance', label: 'Daily Attendance', icon: <CalendarCheck className="w-4 h-4" /> },
    { id: 'homework', label: 'Homework & Academics', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'fees', label: 'Fees & Enquiries', icon: <IndianRupee className="w-4 h-4" /> },
    { id: 'notices', label: 'Notice Board', icon: <Bell className="w-4 h-4" /> },
    { id: 'directory', label: 'Students & Staff', icon: <Users className="w-4 h-4" /> },
    { id: 'profile', label: 'My Profile', icon: <UserCircle className="w-4 h-4" /> },
  ];

  return (
    <ErpLayout
      portalTitle="Director Desk (Read-Only)"
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
    >
      <div className="space-y-6">
        <DirectorReadOnlyBanner targetDate={targetDate} onChangeDate={setTargetDate} />

        {!overview ? (
          <ErpDashboardSkeleton kpiCount={6} />
        ) : (
          <>
            {activeTab === 'overview' && (
              <DirectorOverviewTab data={overview} onNavigateTab={setActiveTab} />
            )}
            {activeTab === 'schedules' && (
              <DirectorSchedulesTab
                teacherSchedules={overview.teacherSchedules}
                activeDay={overview.activeDay}
              />
            )}
            {activeTab === 'attendance' && (
              <div className="space-y-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm overflow-x-auto">
                  <h3 className="text-base font-extrabold text-[#1E3A8A] mb-3">
                    Class-wise Attendance ({overview.targetDate}) — Read-Only
                  </h3>
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600 font-bold">
                      <tr>
                        <th className="py-3 px-4">Class & Sec</th>
                        <th className="py-3 px-4">Enrolled</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Present</th>
                        <th className="py-3 px-4">Absent</th>
                        <th className="py-3 px-4">Marked By</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {overview.attendanceStatusByClass.map((row) => (
                        <tr key={`${row.className}-${row.section}`}>
                          <td className="py-3 px-4 font-bold text-[#1E3A8A]">
                            {row.className}-{row.section}
                          </td>
                          <td className="py-3 px-4">{row.enrolled}</td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                row.marked
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {row.marked ? 'Marked' : 'Pending'}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-bold text-emerald-700">{row.present}</td>
                          <td className="py-3 px-4 font-bold text-[#E11D48]">{row.absent}</td>
                          <td className="py-3 px-4 text-xs text-slate-600">{row.markedByName}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            {activeTab === 'homework' && (
              <DirectorHomeworkAndAcademicsTab
                homework={overview.recentHomework}
                results={overview.recentResults}
                behaviour={overview.recentBehaviour}
              />
            )}
            {activeTab === 'notices' && (
              <DirectorNoticesReadOnlyTab notices={overview.notices} />
            )}
            {activeTab === 'fees' && feeRows && (
              <div className="grid lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm overflow-x-auto">
                  <h3 className="text-base font-extrabold text-[#1E3A8A] mb-3">
                    Fee Ledger Overview (Read-Only)
                  </h3>
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600 font-bold">
                      <tr>
                        <th className="py-3 px-3">Student</th>
                        <th className="py-3 px-3">Class</th>
                        <th className="py-3 px-3">Billed</th>
                        <th className="py-3 px-3">Paid</th>
                        <th className="py-3 px-3">Due</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {feeRows.ledger.map((r) => (
                        <tr key={r.student._id}>
                          <td className="py-2.5 px-3 font-bold text-slate-900">{r.student.name}</td>
                          <td className="py-2.5 px-3 text-xs text-[#1E3A8A] font-semibold">
                            {r.student.className}-{r.student.section}
                          </td>
                          <td className="py-2.5 px-3">{formatINR(r.totalBilled)}</td>
                          <td className="py-2.5 px-3 font-bold text-emerald-700">{formatINR(r.totalPaid)}</td>
                          <td className="py-2.5 px-3 font-bold text-[#E11D48]">{formatINR(r.pendingDue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
                  <h3 className="text-base font-extrabold text-[#1E3A8A]">
                    Admission Enquiries ({directory?.enquiries.length || 0})
                  </h3>
                  <div className="space-y-2.5 max-h-[420px] overflow-y-auto">
                    {(directory?.enquiries || []).map((enq) => (
                      <div key={enq._id} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-sm text-slate-900">
                            {enq.studentName} ({enq.applyingClass})
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                            {enq.status}
                          </span>
                        </div>
                        <div className="text-xs text-slate-600 mt-1">
                          Parent: {enq.parentName} • {enq.phone} • {enq.villageAddress}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
            {activeTab === 'directory' && directory && (
              <DirectorDirectoryReadOnlyTab
                students={directory.students}
                teachers={directory.teachers}
              />
            )}
            {activeTab === 'profile' && <UserProfilePanel onToast={pushToast} />}
          </>
        )}
      </div>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </ErpLayout>
  );
}
