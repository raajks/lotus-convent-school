import { useEffect, useState } from 'react';
import { Award, TrendingUp, BookOpenCheck, CheckCircle2 } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { apiRequest } from '../../../lib/api';
import { ExamResult, Student } from '../../../types';

interface StudentResultsResponse {
  student: Student;
  results: ExamResult[];
}

export function StudentAcademicReport({ onOpenReportCard }: { onOpenReportCard: () => void }) {
  const [data, setData] = useState<StudentResultsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<StudentResultsResponse>('/student/results')
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
        Loading academic progress report...
      </div>
    );
  }

  if (!data || data.results.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
        <Award className="w-10 h-10 text-amber-500 mx-auto" />
        <h3 className="font-bold text-slate-900">Academic Report Pending</h3>
        <p className="text-sm text-slate-500">
          Subject-wise academic insights will appear once exam marks are published.
        </p>
      </div>
    );
  }

  const latest = data.results[0];
  const allSubjectsMap = new Map<string, Record<string, string | number>>();

  for (const res of data.results) {
    for (const sub of res.subjects) {
      if (!allSubjectsMap.has(sub.subject)) {
        allSubjectsMap.set(sub.subject, { subject: sub.subject });
      }
      const pct = Math.round((sub.obtainedMarks / sub.maxMarks) * 100);
      allSubjectsMap.get(sub.subject)![res.examType] = pct;
    }
  }
  const chartData = Array.from(allSubjectsMap.values());
  const sortedLatestSubjects = [...latest.subjects].sort(
    (a, b) => b.obtainedMarks / b.maxMarks - a.obtainedMarks / a.maxMarks
  );
  const topSubject = sortedLatestSubjects[0];
  const focusSubject = sortedLatestSubjects[sortedLatestSubjects.length - 1];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-extrabold text-[#1E3A8A] flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#F59E0B]" />
            Academic Progress & Subject Analysis — {data.student.name}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {data.student.className}-{data.student.section} • Comparing Unit Test, Half-Yearly & Annual Exam performance
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenReportCard}
          className="px-4 py-2 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white text-xs font-bold shadow-sm"
        >
          Print Official Report Card →
        </button>
      </div>

      {/* Top Insights */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase">Latest Aggregate</div>
          <div className="text-2xl font-extrabold text-[#1E3A8A] mt-1">{latest.percentage}%</div>
          <div className="text-xs text-slate-500 mt-1">
            {latest.examType} • Grade {latest.grade}
          </div>
        </div>
        <div className="bg-emerald-50 rounded-2xl border border-emerald-200 p-5 shadow-sm">
          <div className="text-xs font-bold text-emerald-700 uppercase">Strongest Subject</div>
          <div className="text-xl font-extrabold text-emerald-900 mt-1">{topSubject?.subject || '—'}</div>
          <div className="text-xs text-emerald-700 mt-1">
            {topSubject ? `${topSubject.obtainedMarks}/${topSubject.maxMarks} marks` : ''}
          </div>
        </div>
        <div className="bg-amber-50 rounded-2xl border border-amber-200 p-5 shadow-sm">
          <div className="text-xs font-bold text-amber-800 uppercase">Focus Subject</div>
          <div className="text-xl font-extrabold text-amber-900 mt-1">{focusSubject?.subject || '—'}</div>
          <div className="text-xs text-amber-800 mt-1">
            {focusSubject ? `${focusSubject.obtainedMarks}/${focusSubject.maxMarks} marks` : ''}
          </div>
        </div>
        <div className="bg-blue-50 rounded-2xl border border-blue-200 p-5 shadow-sm">
          <div className="text-xs font-bold text-[#1E3A8A] uppercase">Exams Evaluated</div>
          <div className="text-2xl font-extrabold text-[#1E3A8A] mt-1">{data.results.length}</div>
          <div className="text-xs text-blue-700 mt-1 inline-flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Session 2026-27
          </div>
        </div>
      </div>

      {/* Subject Comparison Chart */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h4 className="text-base font-extrabold text-[#1E3A8A] mb-1 flex items-center gap-2">
          <BookOpenCheck className="w-5 h-5 text-[#F59E0B]" />
          Subject-Wise Percentage Comparison (%)
        </h4>
        <p className="text-xs text-slate-500 mb-5">Tracking academic progress across exams</p>

        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="subject" tick={{ fontSize: 11, fill: '#334155' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#475569' }} />
              <Tooltip />
              <Legend />
              {data.results.map((r, i) => (
                <Bar
                  key={r.examType}
                  dataKey={r.examType}
                  fill={i === 0 ? '#1E3A8A' : i === 1 ? '#F59E0B' : '#059669'}
                  radius={[6, 6, 0, 0]}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Exam Term History Table */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h4 className="text-base font-extrabold text-[#1E3A8A] mb-4">Term-Wise Academic Summary</h4>
        <div className="space-y-3">
          {data.results.map((r) => (
            <div
              key={r._id}
              className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <div className="font-extrabold text-slate-900">{r.examType}</div>
                <div className="text-xs text-slate-500 mt-0.5">{r.remarks}</div>
              </div>
              <div className="flex items-center gap-4 text-sm">
                <span className="font-bold text-slate-700">
                  {r.totalObtained} / {r.totalMax}
                </span>
                <span className="font-extrabold text-[#1E3A8A]">{r.percentage}%</span>
                <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold">
                  Grade {r.grade}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
