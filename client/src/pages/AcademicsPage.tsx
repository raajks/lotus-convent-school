import { PublicLayout } from '../components/public/PublicLayout';
import { FacilitiesAndWings } from '../components/public/FacilitiesAndWings';
import { Reveal } from '../components/common/MotionPrimitives';
import { formatINR } from '../lib/constants';
import { usePublicHomeData } from '../lib/usePublicHomeData';

export function AcademicsPage() {
  const { data } = usePublicHomeData();
  const feeStructures = data?.feeStructures || [];

  return (
    <PublicLayout
      badge="Curriculum & Wings"
      pageTitle="Academics & Fee Structure"
      pageSubtitle="Structured English-medium curriculum from Pre-Primary to Senior Secondary following CBSE academic standards with transparent annual fee heads."
    >
      <FacilitiesAndWings mode="academics" />

      {feeStructures.length > 0 && (
        <section className="py-14 bg-white border-t border-slate-200 overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Reveal direction="top" className="mb-8">
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#F59E0B]">
                Session 2026-27 Fee Transparency
              </span>
              <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-extrabold text-[#1E3A8A]">
                Class-Wise Official Fee Structure (INR ₹)
              </h2>
            </Reveal>

            <Reveal direction="bottom" className="overflow-x-auto rounded-2xl border border-slate-200 shadow-sm">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#1E3A8A] text-white text-xs uppercase">
                  <tr>
                    <th className="py-3.5 px-4">Class</th>
                    <th className="py-3.5 px-4">Admission Fee (One-Time)</th>
                    <th className="py-3.5 px-4">Monthly Tuition</th>
                    <th className="py-3.5 px-4">Transport (Optional / Mo)</th>
                    <th className="py-3.5 px-4">Exam Fee (Per Term)</th>
                    <th className="py-3.5 px-4">Annual Charges</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {feeStructures.map((fs) => (
                    <tr key={fs._id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-extrabold text-[#1E3A8A]">{fs.className}</td>
                      <td className="py-3 px-4">{formatINR(fs.admissionFee)}</td>
                      <td className="py-3 px-4 font-bold text-slate-900">{formatINR(fs.monthlyTuitionFee)}</td>
                      <td className="py-3 px-4">{formatINR(fs.transportFee)}</td>
                      <td className="py-3 px-4">{formatINR(fs.examFee)}</td>
                      <td className="py-3 px-4">{formatINR(fs.annualCharges)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Reveal>
          </div>
        </section>
      )}
    </PublicLayout>
  );
}
