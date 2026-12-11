import { MapPin, Phone, Mail, Clock, Navigation } from 'lucide-react';
import { SCHOOL_META } from '../../lib/constants';
import { Reveal } from '../common/MotionPrimitives';

export function ContactMapSection() {
  return (
    <section id="contact" className="py-16 lg:py-20 bg-[#F8FAFC] border-t border-slate-200 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal direction="top" className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-extrabold uppercase tracking-widest text-[#F59E0B]">
            Visit Our Campus
          </span>
          <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-extrabold text-[#1E3A8A]">
            Contact & Campus Location
          </h2>
          <p className="mt-2 text-slate-600 text-sm sm:text-base">
            Conveniently located near Pani Ki Tanki in Bambawar (Dujana), Greater Noida — easily accessible from Badalpur and Dadri.
          </p>
        </Reveal>

        <div className="grid lg:grid-cols-12 gap-8 items-stretch">
          {/* Contact Details Card */}
          <Reveal
            direction="left"
            delay={0.08}
            className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-7 shadow-sm flex flex-col justify-between space-y-6"
          >
            <div className="space-y-5">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1E3A8A] flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900">Campus Address</h4>
                  <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                    255, Lotus Convent School, Near Pani Ki Tanki, Bambawar, Dujana, Greater Noida, Uttar Pradesh 203207
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    GPS Coordinates: {SCHOOL_META.coordinates.lat}, {SCHOOL_META.coordinates.lng}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900">Admission Helpline & Office</h4>
                  <p className="text-sm text-slate-600 mt-1">{SCHOOL_META.helpline}</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-rose-50 text-[#E11D48] flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900">Official Email</h4>
                  <p className="text-sm text-slate-600 mt-1">{SCHOOL_META.email}</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900">School & Office Timings</h4>
                  <p className="text-sm text-slate-600 mt-1">Monday – Saturday: 8:00 AM to 2:30 PM</p>
                </div>
              </div>
            </div>

            <a
              href={SCHOOL_META.googleMapsUrl}
              target="_blank"
              rel="noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#F59E0B] hover:bg-amber-400 text-[#0F2152] font-extrabold text-sm shadow-sm transition-colors"
            >
              <Navigation className="w-4 h-4" />
              <span>Get Directions on Google Maps</span>
            </a>
          </Reveal>

          {/* Embedded Google Map */}
          <Reveal
            direction="right"
            delay={0.14}
            className="lg:col-span-7 rounded-3xl overflow-hidden border border-slate-200 shadow-sm bg-white min-h-[380px] relative"
          >
            <iframe
              title="Lotus Convent School Bambawar Greater Noida Location Map"
              src={SCHOOL_META.googleMapsEmbedUrl}
              className="w-full h-full min-h-[380px] border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
