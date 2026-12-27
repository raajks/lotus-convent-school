import { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  CalendarCheck,
  BookOpen,
  Award,
  Bell,
  Clock,
  ShieldCheck,
  Users,
  UserCircle,
} from 'lucide-react';
import { ErpLayout, NavItem } from '../components/erp/ErpLayout';
import { UserProfilePanel } from '../components/erp/UserProfilePanel';
import { ClassStudentsDirectory } from '../components/erp/teacher/ClassStudentsDirectory';
import { TeacherOverview, TeacherDashboardData } from '../components/erp/teacher/TeacherOverview';
import { AttendanceMarking } from '../components/erp/teacher/AttendanceMarking';
import { HomeworkManager } from '../components/erp/teacher/HomeworkManager';
import { MarksEntry } from '../components/erp/teacher/MarksEntry';
import { TeacherTimetable } from '../components/erp/teacher/TeacherTimetable';
import { BehaviourManager } from '../components/erp/teacher/BehaviourManager';
import { TeacherNoticeBoard } from '../components/erp/teacher/TeacherNoticeBoard';
import { apiRequest } from '../lib/api';
import { ToastContainer, ToastMessage } from '../components/common/Toast';
import { ErpDashboardSkeleton } from '../components/common/ErpSkeleton';
import { useAuth } from '../context/AuthContext';
import { useSystemControl } from '../context/SystemControlContext';
import { ServiceUnavailableView } from '../components/common/ServiceUnavailableView';

export function TeacherDashboardPage() {
  const { user, logout, refreshUser } = useAuth();
  const { getPortalBlock, getModuleBlock, refreshControl } = useSystemControl();
  const [activeTab, setActiveTab] = useState('overview');
  const [dashboard, setDashboard] = useState<TeacherDashboardData | null>(null);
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
      const res = await apiRequest<TeacherDashboardData>('/teacher/dashboard');
      setDashboard(res);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Failed to load teacher dashboard');
    }
  }, [pushToast]);

  useEffect(() => {
    void refreshUser();
  }, []);

  useEffect(() => {
    if (activeTab === 'overview') {
      loadDashboard();
    }
  }, [activeTab, loadDashboard]);

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Teacher Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'attendance', label: 'Mark Daily Attendance', icon: <CalendarCheck className="w-4 h-4" /> },
    { id: 'homework', label: 'Homework & Assignments', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'marks', label: 'Exam Marks & Results', icon: <Award className="w-4 h-4" /> },
    { id: 'behaviour', label: 'Behaviour & Conduct', icon: <ShieldCheck className="w-4 h-4" /> },
    { id: 'timetable', label: 'Class Timetable', icon: <Clock className="w-4 h-4" /> },
    { id: 'notices', label: 'Notice Board & Messages', icon: <Bell className="w-4 h-4" /> },
    { id: 'students', label: 'Student Profiles', icon: <Users className="w-4 h-4" /> },
    { id: 'profile', label: 'My Profile', icon: <UserCircle className="w-4 h-4" /> },
  ];

  const defaultClass =
    user?.allowedClasses?.[0]?.className ||
    dashboard?.allowedClasses?.[0]?.className ||
    (dashboard?.teacher?.classTeacherOf && dashboard.teacher.classTeacherOf !== 'None'
      ? dashboard.teacher.classTeacherOf.split('-')[0]
      : 'Class 8');

  const portalBlock = getPortalBlock('teacher');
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
    attendance: 'attendance',
    homework: 'homework',
    marks: 'results',
    behaviour: 'behaviour',
    students: 'studentsDirectory',
  };
  const activeModuleKey = tabModuleMap[activeTab];
  const activeModuleBlock = activeModuleKey ? getModuleBlock(activeModuleKey) : null;

  return (
    <ErpLayout
      portalTitle="Teacher ERP Portal"
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
    >
      {activeModuleBlock ? (
        <ServiceUnavailableView compact block={activeModuleBlock} onRetry={refreshControl} />
      ) : (
        <>
          {activeTab === 'overview' &&
            (dashboard ? (
              <TeacherOverview data={dashboard} onNavigateTab={setActiveTab} />
            ) : (
              <ErpDashboardSkeleton kpiCount={4} />
            ))}
          {activeTab === 'attendance' && (
            <AttendanceMarking defaultClass={defaultClass} onToast={pushToast} />
          )}
          {activeTab === 'homework' && <HomeworkManager onToast={pushToast} />}
          {activeTab === 'marks' && <MarksEntry onToast={pushToast} />}
          {activeTab === 'behaviour' && (
            <BehaviourManager defaultClass={defaultClass} onToast={pushToast} />
          )}
          {activeTab === 'timetable' && <TeacherTimetable />}
          {activeTab === 'notices' && <TeacherNoticeBoard onToast={pushToast} />}
          {activeTab === 'students' && (
            <ClassStudentsDirectory defaultClass={defaultClass} onToast={pushToast} />
          )}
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
