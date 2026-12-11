import React, { useState } from 'react';
import { CheckCircle2, Send, Sparkles, PhoneCall, ClipboardCheck } from 'lucide-react';
import { CLASS_LIST, SCHOOL_META } from '../../lib/constants';
import { apiRequest } from '../../lib/api';
import { Reveal } from '../common/MotionPrimitives';

export function AdmissionEnquiryForm() {
  const [form, setForm] = useState({
    studentName: '',
    applyingClass: 'Nursery',
    parentName: '',
    phone: '',
    villageAddress: '',
    previousSchool: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ enquiry: { _id: string } }>('/public/enquiries', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setSubmittedRef(res.enquiry._id.slice(-6).toUpperCase());
      setForm({
        studentName: '',
        applyingClass: 'Nursery',
        parentName: '',
        phone: '',
        villageAddress: '',
        previousSchool: '',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit enquiry. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="admissions" className="py-16 lg:py-20 bg-white border-t border-slate-200 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          {/* Left Admissions Pitch */}
          <Reveal direction="left" className="lg:col-span-5 space-y-6">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-[#E11D48] border border-rose-200 text-xs font-extrabold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              Admissions Open 2026-27
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-extrabold text-[#1E3A8A]">
              Begin Your Child’s Journey at Lotus Convent School
            </h2>
            <p className="text-slate-600 text-base leading-relaxed">
              Submit an online enquiry for <strong>Nursery to Class 12</strong>. Our Admissions Counsellor at the
              Bambawar campus will call you within 24 hours to schedule a campus tour and interaction.
            </p>

            <div className="space-y-3">
              <Reveal
                direction="bottom"
                delay={0.08}
                hoverLift
                className="flex items-start gap-3 p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200"
              >
                <ClipboardCheck className="w-5 h-5 text-[#1E3A8A] shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">Transparent Fee Structure</h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Affordable tuition starting ₹1,100/month with sibling discounts and merit scholarships.
                  </p>
                </div>
              </Reveal>
              <Reveal
                direction="bottom"
                delay={0.16}
                hoverLift
                className="flex items-start gap-3 p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200"
              >
                <PhoneCall className="w-5 h-5 text-[#F59E0B] shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">Direct Admission Desk</h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Call {SCHOOL_META.helpline} (Mon–Sat, 8:00 AM – 3:00 PM) or visit Bambawar Campus.
                  </p>
                </div>
              </Reveal>
            </div>
          </Reveal>

          {/* Right Form Card */}
          <Reveal direction="right" delay={0.1} className="lg:col-span-7">
            <div className="rounded-3xl bg-[#F8FAFC] border border-slate-200 p-6 sm:p-8 shadow-lg">
              <h3 className="text-xl font-extrabold text-[#1E3A8A] mb-1">Online Admission Enquiry Form</h3>
              <p className="text-xs text-slate-500 mb-6">
                Enquiries go directly to the Principal & Admissions CRM Desk.
              </p>

              {submittedRef && (
                <div className="mb-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3 text-emerald-900">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-bold">Enquiry Submitted Successfully! (Ref: LCS-{submittedRef})</p>
                    <p className="text-emerald-800 mt-0.5">
                      Our Bambawar Admissions Desk has received your request and will contact you shortly.
                    </p>
                  </div>
                </div>
              )}

              {error && (
                <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm font-medium text-rose-800">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Student Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.studentName}
                    onChange={(e) => setForm({ ...form, studentName: e.target.value })}
                    placeholder="e.g., Aarav Nagar"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Class Applying For *
                  </label>
                  <select
                    required
                    value={form.applyingClass}
                    onChange={(e) => setForm({ ...form, applyingClass: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                  >
                    {CLASS_LIST.map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Father’s / Mother’s Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.parentName}
                    onChange={(e) => setForm({ ...form, parentName: e.target.value })}
                    placeholder="e.g., Shri Mahendra Singh"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Parent Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="e.g., 9811445521"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Village / Sector Address *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.villageAddress}
                    onChange={(e) => setForm({ ...form, villageAddress: e.target.value })}
                    placeholder="e.g., Bambawar / Dujana / Dadri"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Previous School (if any)
                  </label>
                  <input
                    type="text"
                    value={form.previousSchool}
                    onChange={(e) => setForm({ ...form, previousSchool: e.target.value })}
                    placeholder="Optional for Nursery/LKG"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                  />
                </div>

                <div className="sm:col-span-2 pt-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] disabled:opacity-60 text-white font-bold text-sm sm:text-base shadow-md transition-colors"
                  >
                    <Send className="w-4 h-4 text-[#F59E0B]" />
                    <span>{submitting ? 'Submitting Enquiry...' : 'Submit Admission Enquiry'}</span>
                  </button>
                </div>
              </form>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
