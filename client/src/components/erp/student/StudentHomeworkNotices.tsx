import { useEffect, useState } from 'react';
import { BookOpen, Bell, Calendar } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { Homework, Notice } from '../../../types';

export function StudentHomeworkNotices() {
  const [homework, setHomework] = useState<Homework[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ homework: Homework[]; notices: Notice[] }>('/student/homework')
      .then((res) => {
        setHomework(res.homework);
        setNotices(res.notices);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
        Loading homework and circulars...
      </div>
    );
  }

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      {/* Daily Homework */}
      <div className="lg:col-span-7 space-y-4">
        <h3 className="text-base font-extrabold text-[#1E3A8A] flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-[#F59E0B]" /> Assigned Daily Homework ({homework.length})
        </h3>

        {homework.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
            No homework posted for your class yet.
          </div>
        ) : (
          homework.map((hw) => (
            <div key={hw._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1E3A8A] text-xs font-extrabold">
                  {hw.subject}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#E11D48]">
                  <Calendar className="w-3.5 h-3.5" /> Due: {hw.dueDate}
                </span>
              </div>
              <h4 className="font-extrabold text-slate-900 text-base">{hw.title}</h4>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{hw.description}</p>
              <div className="mt-3 text-xs text-slate-400">Assigned by {hw.teacherName}</div>
            </div>
          ))
        )}
      </div>

      {/* Latest Circulars */}
      <div className="lg:col-span-5 space-y-4">
        <h3 className="text-base font-extrabold text-[#1E3A8A] flex items-center gap-2">
          <Bell className="w-5 h-5 text-[#E11D48]" /> School Notices & Circulars ({notices.length})
        </h3>
        {notices.map((n) => (
          <div key={n._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                {n.category}
              </span>
              <span className="text-xs text-slate-400">
                {n.eventDate || new Date(n.createdAt).toLocaleDateString('en-IN')}
              </span>
            </div>
            <h4 className="font-bold text-slate-900 text-sm">{n.title}</h4>
            <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">{n.content}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
