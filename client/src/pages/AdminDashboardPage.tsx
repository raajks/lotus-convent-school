import { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  GraduationCap,
  Users,
  CalendarCheck,
  Clock,
  IndianRupee,
  ImagePlus,
  UserPlus,
  UserCircle,
  BookMarked,
  BookOpenCheck,
} from 'lucide-react';
import { ErpLayout, NavItem } from '../components/erp/ErpLayout';
import { UserProfilePanel } from '../components/erp/UserProfilePanel';
import { AdminOverview, AdminDashboardData } from '../components/erp/admin/AdminOverview';
import { StudentManager } from '../components/erp/admin/StudentManager';
import { TeacherManager } from '../components/erp/admin/TeacherManager';
import { SubjectManager } from '../components/erp/admin/SubjectManager';
import { TeacherScheduleManager } from '../components/erp/admin/TeacherScheduleManager';
import { AttendanceMonitor } from '../components/erp/admin/AttendanceMonitor';
import { AcademicsControlManager } from '../components/erp/admin/AcademicsControlManager';
import { FeeManager } from '../components/erp/admin/FeeManager';
import { ContentGalleryManager } from '../components/erp/admin/ContentGalleryManager';
import { AdmissionCrm } from '../components/erp/admin/AdmissionCrm';
import { apiRequest } from '../lib/api';
import { ToastContainer, ToastMessage } from '../components/common/Toast';
import { ErpDashboardSkeleton } from '../components/common/ErpSkeleton';
import { useAuth } from '../context/AuthContext';
import { useSystemControl } from '../context/SystemControlContext';
import { ServiceUnavailableView } from '../components/common/ServiceUnavailableView';

export function AdminDashboardPage() {
  const { logout } = useAuth();
  const { getPortalBlock, getModuleBlock, refreshControl } = useSystemControl();
  const [activeTab, setActiveTab] = useState('overview');
  const [dashboardData, setDashboardData] = useState<AdminDashboardData | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((type: 'success' | 'error', text: string) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await apiRequest<AdminDashboardData>('/admin/dashboard');
      setDashboardData(res);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Failed to load dashboard');
    }
  }, [pushToast]);

  useEffect(() => {
    if (activeTab === 'overview') {
      loadDashboard();
    }
  }, [activeTab, loadDashboard]);

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Principal Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'subjects', label: 'Subjects & Assign', icon: <BookMarked className="w-4 h-4" /> },
    { id: 'teachers', label: 'Teachers & Staff', icon: <Users className="w-4 h-4" /> },
    { id: 'schedules', label: 'Timetable & Schedules', icon: <Clock className="w-4 h-4" /> },
    { id: 'students', label: 'Student Directory', icon: <GraduationCap className="w-4 h-4" /> },
    { id: 'attendance', label: 'Attendance Control', icon: <CalendarCheck className="w-4 h-4" /> },
    { id: 'academics', label: 'Academics & Marks', icon: <BookOpenCheck className="w-4 h-4" /> },
    { id: 'fees', label: 'Fee Management (₹)', icon: <IndianRupee className="w-4 h-4" /> },
    { id: 'content', label: 'Broadcasts & Gallery', icon: <ImagePlus className="w-4 h-4" /> },
    {
      id: 'enquiries',
      label: 'Admission Leads CRM',
      icon: <UserPlus className="w-4 h-4" />,
      badge: dashboardData?.kpis.newEnquiriesCount,
    },
    { id: 'profile', label: 'My Profile', icon: <UserCircle className="w-4 h-4" /> },
  ];

  const portalBlock = getPortalBlock('admin');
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

  const tabModuleMap: Record<string, Parameters<typeof getModuleBlock>[0] | undefined> = {
    students: 'studentsDirectory',
    teachers: 'teachersDirectory',
    attendance: 'attendance',
    fees: 'fees',
    content: 'noticesAndCms',
    enquiries: 'admissionsCrm',
  };
  const activeModuleKey = tabModuleMap[activeTab];
  const activeModuleBlock = activeModuleKey ? getModuleBlock(activeModuleKey) : null;

  return (
    <ErpLayout
      portalTitle="Super Admin / Principal Portal"
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
    >
      {activeModuleBlock ? (
        <ServiceUnavailableView compact block={activeModuleBlock} onRetry={refreshControl} />
      ) : (
        <>
          {activeTab === 'overview' &&
            (dashboardData ? (
              <AdminOverview data={dashboardData} onNavigateTab={setActiveTab} />
            ) : (
              <ErpDashboardSkeleton kpiCount={6} />
            ))}
          {activeTab === 'subjects' && <SubjectManager onToast={pushToast} />}
          {activeTab === 'students' && <StudentManager onToast={pushToast} />}
          {activeTab === 'teachers' && <TeacherManager onToast={pushToast} />}
          {activeTab === 'schedules' && <TeacherScheduleManager onToast={pushToast} />}
          {activeTab === 'attendance' && <AttendanceMonitor onToast={pushToast} />}
          {activeTab === 'academics' && <AcademicsControlManager onToast={pushToast} />}
          {activeTab === 'fees' && <FeeManager onToast={pushToast} />}
          {activeTab === 'content' && <ContentGalleryManager onToast={pushToast} />}
          {activeTab === 'enquiries' && <AdmissionCrm onToast={pushToast} />}
          {activeTab === 'profile' && <UserProfilePanel onToast={pushToast} />}
        </>
      )}

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </ErpLayout>
  );
}
