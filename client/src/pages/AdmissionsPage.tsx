import { FileText, UserCheck, School } from 'lucide-react';
import { PublicLayout } from '../components/public/PublicLayout';
import { AdmissionEnquiryForm } from '../components/public/AdmissionEnquiryForm';
import { Reveal, directionalPattern } from '../components/common/MotionPrimitives';

const STEPS = [
  {
    title: '1. Online / Desk Enquiry',
    desc: 'Submit the Admission Enquiry Form below or visit the Admissions Desk at Bambawar campus.',
    icon: School,
  },
  {
    title: '2. Campus Tour & Interaction',
    desc: 'Meet our Principal & faculty, tour smart classrooms & labs, and interact for class placement.',
    icon: UserCheck,
  },
  {
    title: '3. Document Verification',
    desc: 'Submit Birth Certificate, 2 passport photos, Aadhaar copy, and Transfer Certificate (Class 2 onwards).',
    icon: FileText,
  },
];

export function AdmissionsPage() {
  return (
    <PublicLayout
      badge="Session 2026-27"
      pageTitle="Admissions Open (Nursery to Class 12)"
      pageSubtitle="Simple, parent-friendly admission process for families across Bambawar, Dujana, Badalpur, Dadri, and Greater Noida."
    >
      <section className="py-12 bg-[#F8FAFC] border-b border-slate-200 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-3 gap-6">
          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            return (
              <Reveal
                key={step.title}
                direction={directionalPattern(idx, ['left', 'bottom', 'right'])}
                delay={idx * 0.08}
                hoverLift
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm"
              >
                <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#1E3A8A] flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-extrabold text-[#1E3A8A] text-base">{step.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{step.desc}</p>
              </Reveal>
            );
          })}
        </div>
      </section>

      <AdmissionEnquiryForm />
    </PublicLayout>
  );
}
