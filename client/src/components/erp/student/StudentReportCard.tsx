import { useEffect, useState } from 'react';
import { Award } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { ExamResult, Student } from '../../../types';
import { PrintableReportCard } from '../../print/PrintableReportCard';

interface StudentResultsResponse {
  student: Student;
  results: ExamResult[];
}

export function StudentReportCard() {
  const [data, setData] = useState<StudentResultsResponse | null>(null);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<StudentResultsResponse>('/student/results')
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
        Loading official report card...
      </div>
    );
  }

  if (!data || data.results.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
        <Award className="w-10 h-10 text-amber-500 mx-auto" />
        <h3 className="font-bold text-slate-900">No Exam Results Published Yet</h3>
        <p className="text-sm text-slate-500">
          Once your Class Teacher enters Unit Test or Half-Yearly marks, your printable Report Card appears here.
        </p>
      </div>
    );
  }

  const activeResult = data.results[selectedIdx] || data.results[0];

  return (
    <div className="space-y-5">
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-[#1E3A8A]">
            Official Progress Report Card
          </h3>
          <p className="text-xs text-slate-500">Select an examination term to view or print A4 report card</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {data.results.map((r, idx) => (
            <button
              key={r._id}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold ${
                idx === selectedIdx
                  ? 'bg-[#1E3A8A] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {r.examType} ({r.percentage}%)
            </button>
          ))}
        </div>
      </div>

      <div className="print-area">
        <PrintableReportCard student={data.student} result={activeResult} />
      </div>
    </div>
  );
}
