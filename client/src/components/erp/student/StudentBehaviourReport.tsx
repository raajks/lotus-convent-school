import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { BehaviourReport, Student } from '../../../types';
import { PrintableBehaviourReport } from '../../print/PrintableBehaviourReport';

interface StudentBehaviourResponse {
  student: Student;
  reports: BehaviourReport[];
}

export function StudentBehaviourReport() {
  const [data, setData] = useState<StudentBehaviourResponse | null>(null);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<StudentBehaviourResponse>('/student/behaviour')
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
        Loading behaviour & conduct report...
      </div>
    );
  }

  if (!data || data.reports.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
        <ShieldCheck className="w-10 h-10 text-[#1E3A8A] mx-auto" />
        <h3 className="font-bold text-slate-900">No Behaviour Report Published Yet</h3>
        <p className="text-sm text-slate-500">
          Your Class Teacher will update your Term Behaviour & Conduct Report shortly.
        </p>
      </div>
    );
  }

  const activeReport = data.reports[selectedIdx] || data.reports[0];

  return (
    <div className="space-y-5">
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-[#1E3A8A]">
            Student Behaviour & Conduct Report
          </h3>
          <p className="text-xs text-slate-500">
            View discipline, punctuality, uniform, homework habits & teacher remarks
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {data.reports.map((r, idx) => (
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
              {r.term} ({r.overallConductGrade})
            </button>
          ))}
        </div>
      </div>

      <div className="print-area">
        <PrintableBehaviourReport student={data.student} report={activeReport} />
      </div>
    </div>
  );
}
