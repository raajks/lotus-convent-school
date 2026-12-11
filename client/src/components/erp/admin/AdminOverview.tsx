import {
  Users,
  GraduationCap,
  CalendarCheck,
  IndianRupee,
  UserPlus,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import { StatCard } from '../../common/StatCard';
import { formatINR } from '../../../lib/constants';
import { AdmissionEnquiry, FeePayment } from '../../../types';

export interface AdminDashboardData {
  kpis: {
    totalStudents: number;
    totalTeachers: number;
    todayAttendancePct: number;
    attendanceDateUsed: string;
    presentCount: number;
    absentCount: number;
    lateCount: number;
    totalMarked: number;
    totalFeeCollected: number;
    totalPendingDues: number;
    newEnquiriesCount: number;
    totalEnquiriesCount: number;
    noticesCount: number;
    galleryCount: number;
  };
  monthlyFeeCollection: { month: string; amount: number }[];
  enrollmentByWing: { wing: string; count: number }[];
  enquiryBreakdown: { status: string; count: number }[];
  recentEnquiries: AdmissionEnquiry[];
  recentPayments: FeePayment[];
}

const WING_COLORS = ['#E11D48', '#F59E0B', '#1E3A8A', '#059669'];

export function AdminOverview({
  data,
  onNavigateTab,
}: {
  data: AdminDashboardData;
  onNavigateTab: (tab: string) => void;
}) {
  const { kpis } = data;

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <StatCard
          title="Enrolled Students"
          value={kpis.totalStudents}
          subtitle="Nursery to Class 12"
          icon={<GraduationCap className="w-6 h-6" />}
          accent="navy"
        />
        <StatCard
          title="Teaching Staff"
          value={kpis.totalTeachers}
          subtitle="Active faculty members"
          icon={<Users className="w-6 h-6" />}
          accent="gold"
        />
        <StatCard
          title="Attendance Rate"
          value={`${kpis.todayAttendancePct}%`}
          subtitle={`${kpis.presentCount + kpis.lateCount}/${kpis.totalMarked} on ${kpis.attendanceDateUsed}`}
          icon={<CalendarCheck className="w-6 h-6" />}
          accent="emerald"
        />
        <StatCard
          title="Fee Collected"
          value={formatINR(kpis.totalFeeCollected)}
          subtitle={`Pending Dues: ${formatINR(kpis.totalPendingDues)}`}
          icon={<IndianRupee className="w-6 h-6" />}
          accent="gold"
        />
        <StatCard
          title="New Enquiries"
          value={kpis.newEnquiriesCount}
          subtitle={`Total Leads: ${kpis.totalEnquiriesCount}`}
          icon={<UserPlus className="w-6 h-6" />}
          accent="rose"
        />
      </div>

      {/* Analytics Charts */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-extrabold text-[#1E3A8A] flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-[#F59E0B]" />
                Monthly Fee Collection (Session 2026-27)
              </h3>
              <p className="text-xs text-slate-500">Collected tuition, transport & exam fees in INR (₹)</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('fees')}
              className="text-xs font-bold text-[#1E3A8A] hover:underline"
            >
              Open Fee Ledger →
            </button>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthlyFeeCollection}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#475569' }}
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  formatter={(value: number) => [formatINR(value), 'Collected']}
                  contentStyle={{ borderRadius: '12px', borderColor: '#cbd5e1' }}
                />
                <Bar dataKey="amount" fill="#1E3A8A" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-extrabold text-[#1E3A8A]">Enrollment by Academic Wing</h3>
              <p className="text-xs text-slate-500">Student distribution across school wings</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('students')}
              className="text-xs font-bold text-[#1E3A8A] hover:underline"
            >
              Manage →
            </button>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.enrollmentByWing} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
                <YAxis
                  type="category"
                  dataKey="wing"
                  width={130}
                  tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }}
                />
                <Tooltip contentStyle={{ borderRadius: '12px', borderColor: '#cbd5e1' }} />
                <Bar dataKey="count" radius={[0, 8, 8, 0]}>
                  {data.enrollmentByWing.map((_, i) => (
                    <Cell key={i} fill={WING_COLORS[i % WING_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Quick Panels */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent Admission Enquiries */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-extrabold text-[#1E3A8A]">Recent Admission Enquiries</h3>
            <button
              type="button"
              onClick={() => onNavigateTab('enquiries')}
              className="text-xs font-bold text-[#E11D48] hover:underline"
            >
              Open Leads CRM →
            </button>
          </div>
          <div className="space-y-3">
            {data.recentEnquiries.map((lead) => (
              <div
                key={lead._id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/70"
              >
                <div>
                  <div className="font-bold text-sm text-slate-900">
                    {lead.studentName}{' '}
                    <span className="text-xs font-semibold text-[#1E3A8A]">({lead.applyingClass})</span>
                  </div>
                  <div className="text-xs text-slate-500">
                    Parent: {lead.parentName} • {lead.villageAddress}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 shrink-0">
                  {lead.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Fee Receipts */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-extrabold text-[#1E3A8A]">Latest Fee Receipts</h3>
            <button
              type="button"
              onClick={() => onNavigateTab('fees')}
              className="text-xs font-bold text-[#1E3A8A] hover:underline"
            >
              Collect Fee →
            </button>
          </div>
          <div className="space-y-3">
            {data.recentPayments.map((p) => (
              <div
                key={p._id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/70"
              >
                <div>
                  <div className="font-bold text-sm text-slate-900">
                    {p.studentName}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      ({p.className}-{p.section})
                    </span>
                  </div>
                  <div className="text-xs text-slate-500">
                    {p.receiptNo} • {p.monthsCovered} • {p.paymentMode}
                  </div>
                </div>
                <span className="font-extrabold text-sm text-emerald-700">{formatINR(p.totalAmount)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
