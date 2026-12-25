import React, { useEffect, useState } from 'react';
import { GraduationCap, MapPin, Pencil, Phone, Plus, School, Trash2 } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { CLASS_LIST, ENQUIRY_STATUSES, SECTIONS } from '../../../lib/constants';
import { AdmissionEnquiry } from '../../../types';
import { ErpCardGridSkeleton } from '../../common/ErpSkeleton';
import { Modal } from '../../common/Modal';

interface AdmissionCrmProps {
  onToast: (type: 'success' | 'error', text: string) => void;
}

const STATUS_BADGE: Record<string, string> = {
  New: 'bg-rose-100 text-[#E11D48]',
  Called: 'bg-amber-100 text-amber-800',
  'Campus Visit Scheduled': 'bg-blue-100 text-[#1E3A8A]',
  Admitted: 'bg-emerald-100 text-emerald-800',
};

const EMPTY_ENQ = {
  studentName: '',
  applyingClass: 'Nursery',
  parentName: '',
  phone: '',
  villageAddress: '',
  previousSchool: '',
  status: 'New',
  notes: '',
};

export function AdmissionCrm({ onToast }: AdmissionCrmProps) {
  const [enquiries, setEnquiries] = useState<AdmissionEnquiry[]>([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_ENQ);
  const [saving, setSaving] = useState(false);

  const [admitTarget, setAdmitTarget] = useState<AdmissionEnquiry | null>(null);
  const [admitSection, setAdmitSection] = useState('A');
  const [admitGender, setAdmitGender] = useState('Male');
  const [admitNo, setAdmitNo] = useState('');
  const [admitting, setAdmitting] = useState(false);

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

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_ENQ);
    setModalOpen(true);
  };

  const openEdit = (lead: AdmissionEnquiry) => {
    setEditingId(lead._id);
    setForm({
      studentName: lead.studentName,
      applyingClass: lead.applyingClass,
      parentName: lead.parentName,
      phone: lead.phone,
      villageAddress: lead.villageAddress,
      previousSchool: lead.previousSchool || '',
      status: lead.status,
      notes: lead.notes || '',
    });
    setModalOpen(true);
  };

  const handleSaveEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await apiRequest(`/admin/enquiries/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        onToast('success', 'Enquiry details updated.');
      } else {
        await apiRequest('/admin/enquiries', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        onToast('success', 'Walk-in enquiry added.');
      }
      setModalOpen(false);
      window.dispatchEvent(new Event('lcs-notifications-refresh'));
      loadEnquiries();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to save enquiry');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateStatus = async (id: string, status: string, notes?: string) => {
    try {
      await apiRequest(`/admin/enquiries/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, notes }),
      });
      onToast('success', `Enquiry status updated to "${status}".`);
      window.dispatchEvent(new Event('lcs-notifications-refresh'));
      loadEnquiries();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Update failed');
    }
  };

  const handleAdmitConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!admitTarget) return;
    setAdmitting(true);
    try {
      const res = await apiRequest<{ message: string }>(`/admin/enquiries/${admitTarget._id}/admit`, {
        method: 'POST',
        body: JSON.stringify({
          section: admitSection,
          gender: admitGender,
          admissionNo: admitNo.trim() || undefined,
        }),
      });
      onToast('success', res.message);
      setAdmitTarget(null);
      window.dispatchEvent(new Event('lcs-notifications-refresh'));
      loadEnquiries();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to admit student');
    } finally {
      setAdmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this admission lead?')) return;
    try {
      await apiRequest(`/admin/enquiries/${id}`, { method: 'DELETE' });
      onToast('success', 'Enquiry deleted.');
      window.dispatchEvent(new Event('lcs-notifications-refresh'));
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
            Online &amp; walk-in leads with 1-click student admission conversion
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white text-xs font-bold"
          >
            <Plus className="w-3.5 h-3.5 text-[#F59E0B]" />
            <span>Add Walk-In Lead</span>
          </button>
        </div>
      </div>

      {loading ? (
        <ErpCardGridSkeleton cards={4} cols={2} />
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

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <select
                  value={lead.status}
                  onChange={(e) => handleUpdateStatus(lead._id, e.target.value, lead.notes)}
                  className="flex-1 min-w-[140px] px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white"
                >
                  {ENQUIRY_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      Tag: {st}
                    </option>
                  ))}
                </select>

                {lead.status !== 'Admitted' && (
                  <button
                    type="button"
                    onClick={() => {
                      setAdmitTarget(lead);
                      setAdmitSection('A');
                      setAdmitGender('Male');
                      setAdmitNo('');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                  >
                    <GraduationCap className="w-3.5 h-3.5" />
                    <span>Admit</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => openEdit(lead)}
                  className="p-2 rounded-lg text-slate-500 hover:bg-blue-50 hover:text-[#1E3A8A]"
                  title="Edit Enquiry"
                >
                  <Pencil className="w-4 h-4" />
                </button>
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

      {/* Add / Edit Walk-in Enquiry Modal */}
      <Modal
        open={modalOpen}
        title={editingId ? 'Edit Admission Enquiry' : 'Add Walk-In Admission Enquiry'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSaveEnquiry} className="grid sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Student Full Name *</label>
            <input
              type="text"
              required
              value={form.studentName}
              onChange={(e) => setForm({ ...form, studentName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Class Applying For *</label>
            <select
              value={form.applyingClass}
              onChange={(e) => setForm({ ...form, applyingClass: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {CLASS_LIST.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Parent / Father Name *</label>
            <input
              type="text"
              required
              value={form.parentName}
              onChange={(e) => setForm({ ...form, parentName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Mobile Number *</label>
            <input
              type="text"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-600 mb-1">Village / Sector Address *</label>
            <input
              type="text"
              required
              value={form.villageAddress}
              onChange={(e) => setForm({ ...form, villageAddress: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Previous School</label>
            <input
              type="text"
              value={form.previousSchool}
              onChange={(e) => setForm({ ...form, previousSchool: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Lead Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {ENQUIRY_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-600 mb-1">Counsellor Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#1E3A8A] text-white text-xs font-bold"
            >
              {saving ? 'Saving...' : editingId ? 'Update Lead' : 'Save Lead'}
            </button>
          </div>
        </form>
      </Modal>

      {/* 1-Click Admit Student Modal */}
      <Modal
        open={Boolean(admitTarget)}
        title={`Enroll Student — ${admitTarget?.studentName || ''}`}
        onClose={() => setAdmitTarget(null)}
        maxWidth="max-w-md"
      >
        {admitTarget && (
          <form onSubmit={handleAdmitConfirm} className="space-y-3.5">
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
              Enrolling into <strong>{admitTarget.applyingClass}</strong> with parent{' '}
              <strong>{admitTarget.parentName}</strong> ({admitTarget.phone}). App credentials will be generated automatically.
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Section</label>
                <select
                  value={admitSection}
                  onChange={(e) => setAdmitSection(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {SECTIONS.map((s) => (
                    <option key={s} value={s}>
                      Sec {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Gender</label>
                <select
                  value={admitGender}
                  onChange={(e) => setAdmitGender(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Admission No. (Optional — Auto if blank)
              </label>
              <input
                type="text"
                value={admitNo}
                onChange={(e) => setAdmitNo(e.target.value)}
                placeholder="Auto e.g. LCS-2026-105"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setAdmitTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={admitting}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                {admitting ? 'Enrolling...' : 'Confirm & Enroll Student'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
