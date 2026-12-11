import { useEffect, useState } from 'react';
import { Phone, MapPin, School, Trash2 } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { ENQUIRY_STATUSES } from '../../../lib/constants';
import { AdmissionEnquiry } from '../../../types';

interface AdmissionCrmProps {
  onToast: (type: 'success' | 'error', text: string) => void;
}

const STATUS_BADGE: Record<string, string> = {
  New: 'bg-rose-100 text-[#E11D48]',
  Called: 'bg-amber-100 text-amber-800',
  'Campus Visit Scheduled': 'bg-blue-100 text-[#1E3A8A]',
  Admitted: 'bg-emerald-100 text-emerald-800',
};

export function AdmissionCrm({ onToast }: AdmissionCrmProps) {
  const [enquiries, setEnquiries] = useState<AdmissionEnquiry[]>([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  const loadEnquiries = async () => {
    setLoading(true);
    try {
      const q = statusFilter !== 'All' ? `?status=${encodeURIComponent(statusFilter)}` : '';
      const res = await apiRequest<{ enquiries: AdmissionEnquiry[] }>(`/admin/enquiries${q}`);
      setEnquiries(res.enquiries);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to load enquiries');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEnquiries();
  }, [statusFilter]);

  const handleUpdate = async (id: string, status: string, notes?: string) => {
    try {
      await apiRequest(`/admin/enquiries/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, notes }),
      });
      onToast('success', `Enquiry status updated to "${status}".`);
      loadEnquiries();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Update failed');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this admission lead?')) return;
    try {
      await apiRequest(`/admin/enquiries/${id}`, { method: 'DELETE' });
      onToast('success', 'Enquiry deleted.');
      loadEnquiries();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Delete failed');
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-[#1E3A8A]">
            Admission Enquiries CRM ({enquiries.length})
          </h3>
          <p className="text-xs text-slate-500">
            Online enquiries submitted from the public website land here automatically
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {['All', ...ENQUIRY_STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                statusFilter === st
                  ? 'bg-[#1E3A8A] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
          Loading enquiries...
        </div>
      ) : enquiries.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
          No admission leads under this status.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {enquiries.map((lead) => (
            <div
              key={lead._id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-extrabold text-slate-900 text-base">{lead.studentName}</h4>
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1E3A8A] text-xs font-bold">
                        {lead.applyingClass}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Parent: <strong>{lead.parentName}</strong>
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold shrink-0 ${
                      STATUS_BADGE[lead.status] || 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {lead.status}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 pt-1">
                  <a
                    href={`tel:${lead.phone}`}
                    className="inline-flex items-center gap-1.5 font-bold text-[#1E3A8A] hover:underline"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#F59E0B]" />
                    {lead.phone}
                  </a>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {lead.villageAddress}
                  </span>
                  <span className="inline-flex items-center gap-1.5 sm:col-span-2">
                    <School className="w-3.5 h-3.5 text-slate-400" />
                    Previous School: {lead.previousSchool || 'N/A'}
                  </span>
                </div>

                {lead.notes && (
                  <div className="text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-700">
                    <strong>Counsellor Note:</strong> {lead.notes}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                <select
                  value={lead.status}
                  onChange={(e) => handleUpdate(lead._id, e.target.value, lead.notes)}
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white"
                >
                  {ENQUIRY_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      Tag: {st}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => handleDelete(lead._id)}
                  className="p-2 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  title="Delete Enquiry"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
