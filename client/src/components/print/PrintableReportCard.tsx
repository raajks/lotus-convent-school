import { Printer } from 'lucide-react';
import { ExamResult, Student } from '../../types';
import { SCHOOL_META } from '../../lib/constants';
import { SchoolLogo } from '../common/SchoolLogo';

interface PrintableReportCardProps {
  student: Student;
  result: ExamResult;
}

export function PrintableReportCard({ student, result }: PrintableReportCardProps) {
  return (
    <div className="space-y-4">
      <div className="no-print flex justify-end">
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white font-bold text-sm shadow-sm transition-colors"
        >
          <Printer className="w-4 h-4 text-[#F59E0B]" />
          <span>Print Official A4 Report Card</span>
        </button>
      </div>

      {/* Official Progress Report Card */}
      <div className="bg-white border-4 border-double border-[#1E3A8A] rounded-xl p-6 sm:p-8 text-slate-900">
        {/* Letterhead */}
        <div className="text-center border-b-2 border-[#F59E0B] pb-4 space-y-2">
          <div className="flex justify-center">
            <SchoolLogo size="lg" showSubtext={false} />
          </div>
          <p className="text-xs text-slate-600 font-medium">{SCHOOL_META.fullAddress}</p>
          <p className="text-xs text-slate-500">
            Phone: {SCHOOL_META.helpline} • Email: {SCHOOL_META.email}
          </p>
          <div className="inline-block mt-2 px-5 py-1.5 rounded-full bg-[#1E3A8A] text-amber-300 text-xs font-extrabold tracking-widest uppercase">
            Progress Report Card — {result.examType} ({result.academicYear})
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
            <span className="text-slate-500 block text-xs">Class & Section</span>
            <span className="font-bold">
              {student.className} - {student.section} (Roll No. {student.rollNo})
            </span>
          </div>
          <div>
            <span className="text-slate-500 block text-xs">Father’s Name</span>
            <span className="font-bold">{student.fatherName}</span>
          </div>
          <div>
            <span className="text-slate-500 block text-xs">Mother’s Name</span>
            <span className="font-bold">{student.motherName || '—'}</span>
          </div>
          <div>
            <span className="text-slate-500 block text-xs">Residential Address</span>
            <span className="font-bold">{student.villageOrSector}</span>
          </div>
        </div>

        {/* Marks Table */}
        <table className="w-full border-collapse border border-slate-300 text-sm">
          <thead>
            <tr className="bg-[#1E3A8A] text-white">
              <th className="py-2.5 px-4 text-left border border-slate-300">Subject</th>
              <th className="py-2.5 px-4 text-center border border-slate-300">Maximum Marks</th>
              <th className="py-2.5 px-4 text-center border border-slate-300">Marks Obtained</th>
              <th className="py-2.5 px-4 text-center border border-slate-300">Subject %</th>
              <th className="py-2.5 px-4 text-center border border-slate-300">Status</th>
            </tr>
          </thead>
          <tbody>
            {result.subjects.map((sub) => {
              const subPct = Math.round((sub.obtainedMarks / sub.maxMarks) * 100);
              const passed = subPct >= 33;
              return (
                <tr key={sub.subject} className="even:bg-slate-50">
                  <td className="py-2.5 px-4 border border-slate-300 font-semibold">{sub.subject}</td>
                  <td className="py-2.5 px-4 border border-slate-300 text-center">{sub.maxMarks}</td>
                  <td className="py-2.5 px-4 border border-slate-300 text-center font-bold text-[#1E3A8A]">
                    {sub.obtainedMarks}
                  </td>
                  <td className="py-2.5 px-4 border border-slate-300 text-center">{subPct}%</td>
                  <td className="py-2.5 px-4 border border-slate-300 text-center">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-bold ${
                        passed ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {passed ? 'PASS' : 'NEEDS FOCUS'}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="bg-amber-50 font-extrabold text-[#1E3A8A]">
              <td className="py-3 px-4 border border-slate-300">GRAND TOTAL</td>
              <td className="py-3 px-4 border border-slate-300 text-center">{result.totalMax}</td>
              <td className="py-3 px-4 border border-slate-300 text-center">{result.totalObtained}</td>
              <td className="py-3 px-4 border border-slate-300 text-center">{result.percentage}%</td>
              <td className="py-3 px-4 border border-slate-300 text-center">Grade: {result.grade}</td>
            </tr>
          </tfoot>
        </table>

        {/* Summary & Remarks */}
        <div className="mt-5 grid sm:grid-cols-3 gap-4">
          <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-center">
            <div className="text-xs font-semibold text-slate-500">Overall Percentage</div>
            <div className="text-2xl font-extrabold text-[#1E3A8A] mt-0.5">{result.percentage}%</div>
          </div>
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-center">
            <div className="text-xs font-semibold text-slate-500">Academic Grade</div>
            <div className="text-2xl font-extrabold text-amber-700 mt-0.5">{result.grade}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
            <div className="text-xs font-semibold text-slate-500">Result Status</div>
            <div className="text-2xl font-extrabold text-emerald-700 mt-0.5">
              {result.percentage >= 33 ? 'PROMOTED / PASS' : 'COMPARTMENT'}
            </div>
          </div>
        </div>

        <div className="mt-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm">
          <span className="font-bold text-slate-700">Class Teacher’s Remarks: </span>
          <span className="text-slate-800">{result.remarks || 'Good progress.'}</span>
        </div>

        <div className="mt-3 text-[11px] text-slate-500 text-center">
          Grading Scale: A1 (91–100%) | A2 (81–90%) | B1 (71–80%) | B2 (61–70%) | C1 (51–60%) | C2 (41–50%) | D (33–40%)
        </div>

        {/* Signatures */}
        <div className="mt-10 pt-4 grid grid-cols-3 gap-6 text-center text-xs">
          <div>
            <div className="h-10 border-b border-slate-400 mx-4" />
            <p className="mt-1.5 font-bold text-slate-700">Parent’s Signature</p>
          </div>
          <div>
            <div className="h-10 border-b border-slate-400 mx-4 flex items-end justify-center pb-1 italic text-slate-600">
              {result.enteredBy || 'Class Teacher'}
            </div>
            <p className="mt-1.5 font-bold text-slate-700">Class Teacher</p>
          </div>
          <div>
            <div className="h-10 border-b border-slate-400 mx-4 flex items-end justify-center pb-1 font-serif italic text-slate-600">
              Dr. Rajeshwari Sharma
            </div>
            <p className="mt-1.5 font-bold text-slate-700">Principal, Lotus Convent School</p>
          </div>
        </div>
      </div>
    </div>
  );
}
