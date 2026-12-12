import { Printer } from 'lucide-react';
import { BehaviourReport, Student } from '../../types';
import { SCHOOL_META } from '../../lib/constants';
import { SchoolLogo } from '../common/SchoolLogo';

interface PrintableBehaviourReportProps {
  student: Student;
  report: BehaviourReport;
}

export function PrintableBehaviourReport({
  student,
  report,
}: PrintableBehaviourReportProps) {
  const traits = [
    { label: 'Punctuality & Regularity', value: report.punctuality },
    { label: 'Classroom Conduct & Respect', value: report.classroomConduct },
    { label: 'Uniform & Personal Neatness', value: report.uniformAndNeatness },
    { label: 'Homework Regularity', value: report.homeworkRegularity },
    { label: 'Peer Interaction & Teamwork', value: report.peerInteraction },
  ];

  return (
    <div className="space-y-4">
      <div className="no-print flex justify-end">
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white font-bold text-sm shadow-sm transition-colors"
        >
          <Printer className="w-4 h-4 text-[#F59E0B]" />
          <span>Print Official A4 Behaviour Report</span>
        </button>
      </div>

      <div className="bg-white border-4 border-double border-[#1E3A8A] rounded-xl p-6 sm:p-8 text-slate-900">
        {/* Letterhead */}
        <div className="text-center border-b-2 border-[#F59E0B] pb-4 space-y-2">
          <div className="flex justify-center">
            <SchoolLogo size="lg" showSubtext={false} />
          </div>
          <p className="text-xs text-slate-600 font-medium">{SCHOOL_META.fullAddress}</p>
          <p className="text-xs text-slate-500">
            Helpline: {SCHOOL_META.helpline} • Session: {report.academicYear}
          </p>
          <div className="inline-block mt-2 px-5 py-1.5 rounded-full bg-[#1E3A8A] text-amber-300 text-xs font-extrabold tracking-widest uppercase">
            Student Behaviour & Conduct Report — {report.term}
          </div>
        </div>

        {/* Scholar Info */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 my-5 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm">
          <div>
            <span className="text-slate-500 block text-xs">Student Name</span>
            <span className="font-extrabold text-[#1E3A8A]">{student.name}</span>
          </div>
          <div>
            <span className="text-slate-500 block text-xs">Admission No.</span>
            <span className="font-bold">{student.admissionNo}</span>
          </div>
          <div>
            <span className="text-slate-500 block text-xs">Class & Roll</span>
            <span className="font-bold">
              {student.className}-{student.section} (Roll #{student.rollNo})
            </span>
          </div>
          <div>
            <span className="text-slate-500 block text-xs">Father’s Name</span>
            <span className="font-bold">{student.fatherName}</span>
          </div>
          <div>
            <span className="text-slate-500 block text-xs">Report Date</span>
            <span className="font-bold">{report.reportDate}</span>
          </div>
          <div>
            <span className="text-slate-500 block text-xs">Overall Conduct Grade</span>
            <span className="font-extrabold text-emerald-700">{report.overallConductGrade}</span>
          </div>
        </div>

        {/* Traits Assessment Table */}
        <table className="w-full border-collapse border border-slate-300 text-sm">
          <thead>
            <tr className="bg-[#1E3A8A] text-white">
              <th className="py-2.5 px-4 text-left border border-slate-300">Conduct & Habit Parameter</th>
              <th className="py-2.5 px-4 text-right border border-slate-300">Teacher Assessment</th>
            </tr>
          </thead>
          <tbody>
            {traits.map((t) => (
              <tr key={t.label} className="even:bg-slate-50">
                <td className="py-2.5 px-4 border border-slate-300 font-semibold">{t.label}</td>
                <td className="py-2.5 px-4 border border-slate-300 text-right font-bold text-[#1E3A8A]">
                  {t.value}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Qualitative Observations */}
        <div className="mt-5 space-y-3 text-sm">
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
            <span className="font-bold text-emerald-800 block text-xs uppercase mb-1">
              Observed Strengths & Positive Habits
            </span>
            <p className="text-slate-800">{report.strengths || '—'}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200">
            <span className="font-bold text-[#1E3A8A] block text-xs uppercase mb-1">
              Co-Curricular & Cultural Participation
            </span>
            <p className="text-slate-800">{report.coCurricular || '—'}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
            <span className="font-bold text-amber-800 block text-xs uppercase mb-1">
              Areas for Growth & Parent Guidance
            </span>
            <p className="text-slate-800">{report.improvementAreas || '—'}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <span className="font-bold text-slate-700 block text-xs uppercase mb-1">
              Class Teacher Remarks
            </span>
            <p className="text-slate-900 font-medium">{report.teacherRemarks || '—'}</p>
          </div>
        </div>

        {/* Signatures */}
        <div className="mt-10 pt-4 grid grid-cols-3 gap-6 text-center text-xs">
          <div>
            <div className="h-10 border-b border-slate-400 mx-4" />
            <p className="mt-1.5 font-bold text-slate-700">Parent’s Signature</p>
          </div>
          <div>
            <div className="h-10 border-b border-slate-400 mx-4 flex items-end justify-center pb-1 italic text-slate-600">
              {report.enteredBy}
            </div>
            <p className="mt-1.5 font-bold text-slate-700">Class Teacher</p>
          </div>
          <div>
            <div className="h-10 border-b border-slate-400 mx-4 flex items-end justify-center pb-1 italic text-slate-600">
              Dr. Rajeshwari Sharma
            </div>
            <p className="mt-1.5 font-bold text-slate-700">Principal, Lotus Convent School</p>
          </div>
        </div>
      </div>
    </div>
  );
}
