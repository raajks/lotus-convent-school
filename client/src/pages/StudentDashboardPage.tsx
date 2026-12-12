import { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  CalendarCheck,
  IndianRupee,
  BookOpen,
  Award,
  TrendingUp,
  ShieldCheck,
} from 'lucide-react';
import { ErpLayout, NavItem } from '../components/erp/ErpLayout';
import { StudentOverview, StudentDashboardData } from '../components/erp/student/StudentOverview';
import { StudentAttendance } from '../components/erp/student/StudentAttendance';
import { StudentFees } from '../components/erp/student/StudentFees';
import { StudentHomeworkNotices } from '../components/erp/student/StudentHomeworkNotices';
import { StudentReportCard } from '../components/erp/student/StudentReportCard';
import { StudentAcademicReport } from '../components/erp/student/StudentAcademicReport';
import { StudentBehaviourReport } from '../components/erp/student/StudentBehaviourReport';
import { apiRequest } from '../lib/api';

export function StudentDashboardPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [dashboard, setDashboard] = useState<StudentDashboardData | null>(null);

  useEffect(() => {
    if (activeTab === 'overview') {
      apiRequest<StudentDashboardData>('/student/dashboard').then(setDashboard).catch(() => {});
    }
  }, [activeTab]);

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Parent Overview (All-in-One)', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'fees', label: 'Fee Ledger & Receipts', icon: <IndianRupee className="w-4 h-4" /> },
    { id: 'homework', label: 'Daily Homework & Notices', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'attendance', label: 'Attendance Calendar', icon: <CalendarCheck className="w-4 h-4" /> },
    { id: 'report-card', label: 'Exam Result & Report Card', icon: <Award className="w-4 h-4" /> },
    { id: 'academic-report', label: 'Academic Progress Report', icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'behaviour', label: 'Behaviour & Conduct Report', icon: <ShieldCheck className="w-4 h-4" /> },
  ];

  return (
    <ErpLayout
      portalTitle="Student / Parent Portal"
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
    >
      {activeTab === 'overview' &&
        (dashboard ? (
          <StudentOverview data={dashboard} onNavigateTab={setActiveTab} />
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
            Loading Student / Parent Portal...
          </div>
        ))}
      {activeTab === 'attendance' && <StudentAttendance />}
      {activeTab === 'fees' && <StudentFees />}
      {activeTab === 'homework' && <StudentHomeworkNotices />}
      {activeTab === 'report-card' && <StudentReportCard />}
      {activeTab === 'academic-report' && (
        <StudentAcademicReport onOpenReportCard={() => setActiveTab('report-card')} />
      )}
      {activeTab === 'behaviour' && <StudentBehaviourReport />}
    </ErpLayout>
  );
}
