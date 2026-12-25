import React, { useEffect, useState } from 'react';
import {
  IndianRupee,
  Pencil,
  Plus,
  Receipt,
  Search,
  Settings2,
  CheckCircle2,
  Trash2,
} from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { CLASS_LIST, formatINR } from '../../../lib/constants';
import { FeePayment, FeeStructure, Student } from '../../../types';
import { Modal } from '../../common/Modal';
import { ErpTableRowsSkeleton } from '../../common/ErpSkeleton';
import { PrintableFeeReceipt } from '../../print/PrintableFeeReceipt';

interface LedgerEntry {
  student: Student;
  feeStructure: FeeStructure | null;
  totalBilled: number;
  totalPaid: number;
  pendingDue: number;
  payments: FeePayment[];
}

interface FeeManagerProps {
  onToast: (type: 'success' | 'error', text: string) => void;
}

export function FeeManager({ onToast }: FeeManagerProps) {
  const [subTab, setSubTab] = useState<'ledger' | 'structures'>('ledger');
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [structures, setStructures] = useState<FeeStructure[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('All');

  // Collect Fee Modal state
  const [collectTarget, setCollectTarget] = useState<LedgerEntry | null>(null);
  const [monthsCovered, setMonthsCovered] = useState('Dec 2026');
  const [paymentMode, setPaymentMode] = useState<'Cash' | 'UPI' | 'Bank Transfer'>('UPI');
  const [transactionRef, setTransactionRef] = useState('');
  const [remarks, setRemarks] = useState('');
  const [headInputs, setHeadInputs] = useState<{ head: string; amount: number; checked: boolean }[]>([]);
  const [collecting, setCollecting] = useState(false);

  // Printable Receipt Modal state
  const [activeReceipt, setActiveReceipt] = useState<{ receipt: FeePayment; student?: Student | null } | null>(null);

  // Edit / Create Structure Modal state
  const [editingStruct, setEditingStruct] = useState<FeeStructure | null>(null);
  const [creatingStruct, setCreatingStruct] = useState(false);
  const [newStruct, setNewStruct] = useState({
    className: 'Nursery',
    admissionFee: 3000,
    monthlyTuitionFee: 1400,
    examFee: 600,
    annualCharges: 1500,
  });

  // Edit Fee Payment Modal state
  const [editingPayment, setEditingPayment] = useState<FeePayment | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (classFilter !== 'All') params.set('className', classFilter);
      if (search.trim()) params.set('search', search.trim());

      const [ledgerRes, structRes] = await Promise.all([
        apiRequest<{ ledger: LedgerEntry[] }>(`/admin/fees/ledger?${params.toString()}`),
        apiRequest<{ feeStructures: FeeStructure[] }>('/admin/fee-structures'),
      ]);
      setLedger(ledgerRes.ledger);
      setStructures(structRes.feeStructures);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to load fee data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [classFilter]);

  const openCollectModal = (entry: LedgerEntry) => {
    setCollectTarget(entry);
    setMonthsCovered('Dec 2026');
    setPaymentMode('UPI');
    setTransactionRef('');
    setRemarks('');
    const fs = entry.feeStructure;
    setHeadInputs([
      {
        head: 'Monthly Tuition Fee',
        amount: fs?.monthlyTuitionFee || 1500,
        checked: true,
      },
      {
        head: 'Exam Fee',
        amount: fs?.examFee || 800,
        checked: false,
      },
      {
        head: 'Admission Fee',
        amount: fs?.admissionFee || 3500,
        checked: false,
      },
    ]);
  };

  const selectedTotal = headInputs
    .filter((h) => h.checked)
    .reduce((sum, h) => sum + (Number(h.amount) || 0), 0);

  const handleCollectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collectTarget) return;
    const feeHeads = headInputs
      .filter((h) => h.checked && h.amount > 0)
      .map((h) => ({ head: `${h.head} (${monthsCovered})`, amount: Number(h.amount) }));

    if (feeHeads.length === 0) {
      onToast('error', 'Select at least one fee head with amount > ₹0.');
      return;
    }

    setCollecting(true);
    try {
      const res = await apiRequest<{ receipt: FeePayment; student: Student }>('/admin/fees/collect', {
        method: 'POST',
        body: JSON.stringify({
          studentId: collectTarget.student._id,
          monthsCovered,
          feeHeads,
          paymentMode,
          transactionRef,
          remarks,
        }),
      });
      onToast('success', `Fee collected! Receipt ${res.receipt.receiptNo} generated.`);
      setCollectTarget(null);
      setActiveReceipt({ receipt: res.receipt, student: res.student });
      loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Fee collection failed');
    } finally {
      setCollecting(false);
    }
  };

  const handleSaveStructure = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStruct) return;
    try {
      await apiRequest(`/admin/fee-structures/${editingStruct._id}`, {
        method: 'PUT',
        body: JSON.stringify(editingStruct),
      });
      onToast('success', `Updated fee structure for ${editingStruct.className}.`);
      setEditingStruct(null);
      loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to update fee heads');
    }
  };

  const handleCreateStructure = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ message: string }>('/admin/fee-structures', {
        method: 'POST',
        body: JSON.stringify(newStruct),
      });
      onToast('success', res.message);
      setCreatingStruct(false);
      loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to add fee structure');
    }
  };

  const handleDeleteStructure = async (fs: FeeStructure) => {
    if (!window.confirm(`Delete fee structure for ${fs.className}?`)) return;
    try {
      const res = await apiRequest<{ message: string }>(`/admin/fee-structures/${fs._id}`, {
        method: 'DELETE',
      });
      onToast('success', res.message);
      loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleSavePaymentEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPayment) return;
    try {
      const res = await apiRequest<{ message: string }>(`/admin/fees/payment/${editingPayment._id}`, {
        method: 'PUT',
        body: JSON.stringify(editingPayment),
      });
      onToast('success', res.message);
      setEditingPayment(null);
      loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to update receipt');
    }
  };

  const handleDeletePayment = async (p: FeePayment) => {
    if (!window.confirm(`Void and permanently delete receipt ${p.receiptNo} (${formatINR(p.totalAmount)})?`)) return;
    try {
      const res = await apiRequest<{ message: string }>(`/admin/fees/payment/${p._id}`, {
        method: 'DELETE',
      });
      onToast('success', res.message);
      loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to delete receipt');
    }
  };

  const totalCollectedAll = ledger.reduce((s, x) => s + x.totalPaid, 0);
  const totalDueAll = ledger.reduce((s, x) => s + x.pendingDue, 0);

  return (
    <div className="space-y-5">
      <div className="no-print space-y-5">
      {/* Sub-navigation & Summary Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('ledger')}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
              subTab === 'ledger'
                ? 'bg-[#1E3A8A] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Fee Collection & Dues Ledger (₹)
          </button>
          <button
            type="button"
            onClick={() => setSubTab('structures')}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors inline-flex items-center gap-1.5 ${
              subTab === 'structures'
                ? 'bg-[#1E3A8A] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Settings2 className="w-4 h-4" />
            <span>Class-Wise Fee Heads</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
          <div className="px-3.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 font-bold text-emerald-800">
            Collected: {formatINR(totalCollectedAll)}
          </div>
          <div className="px-3.5 py-1.5 rounded-xl bg-rose-50 border border-rose-200 font-bold text-[#E11D48]">
            Pending Dues: {formatINR(totalDueAll)}
          </div>
        </div>
      </div>

      {subTab === 'ledger' ? (
        <>
          {/* Filter Bar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadData()}
                placeholder="Search student or Admission No..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm font-medium bg-white"
            >
              <option value="All">All Classes</option>
              {CLASS_LIST.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={loadData}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-sm font-bold text-slate-700"
            >
              Search
            </button>
          </div>

          {/* Ledger Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600 font-bold">
                  <tr>
                    <th className="py-3.5 px-4">Student & Class</th>
                    <th className="py-3.5 px-4">Billed (Apr–Dec)</th>
                    <th className="py-3.5 px-4">Total Paid</th>
                    <th className="py-3.5 px-4">Pending Due</th>
                    <th className="py-3.5 px-4">Receipts (Click to Print)</th>
                    <th className="py-3.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <ErpTableRowsSkeleton rows={6} cols={6} />
                  ) : (
                    ledger.map((row) => (
                      <tr key={row.student._id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">{row.student.name}</div>
                          <div className="text-xs text-slate-500">
                            {row.student.admissionNo} • {row.student.className}-{row.student.section}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-700">
                          {formatINR(row.totalBilled)}
                        </td>
                        <td className="py-3 px-4 font-bold text-emerald-700">
                          {formatINR(row.totalPaid)}
                        </td>
                        <td className="py-3 px-4">
                          {row.pendingDue > 0 ? (
                            <span className="px-2.5 py-1 rounded-full bg-rose-50 text-[#E11D48] font-extrabold text-xs">
                              {formatINR(row.pendingDue)} Due
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold text-xs">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Cleared
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-wrap gap-1.5">
                            {row.payments.slice(0, 4).map((p) => (
                              <div
                                key={p._id}
                                className="inline-flex items-center rounded-lg bg-blue-50 border border-blue-100 overflow-hidden"
                              >
                                <button
                                  type="button"
                                  onClick={() => setActiveReceipt({ receipt: p, student: row.student })}
                                  className="inline-flex items-center gap-1 px-2 py-1 hover:bg-blue-100 text-[#1E3A8A] text-[11px] font-bold"
                                  title="View & Print Fee Receipt"
                                >
                                  <Receipt className="w-3 h-3" />
                                  {p.receiptNo}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingPayment({ ...p })}
                                  className="px-1.5 py-1 hover:bg-amber-100 text-amber-700"
                                  title="Edit Receipt"
                                >
                                  <Pencil className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeletePayment(p)}
                                  className="px-1.5 py-1 hover:bg-rose-100 text-rose-600"
                                  title="Void / Delete Receipt"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => openCollectModal(row)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F59E0B] hover:bg-amber-400 text-[#0F2152] font-extrabold text-xs shadow-sm"
                          >
                            <IndianRupee className="w-3.5 h-3.5" />
                            <span>Collect Fee</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* Class-Wise Fee Structures Table */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-3">
            <div>
              <h4 className="font-extrabold text-sm text-[#1E3A8A]">Class-Wise Fee Heads</h4>
              <p className="text-xs text-slate-500">Add, edit, or delete fee schedules per class</p>
            </div>
            <button
              type="button"
              onClick={() => setCreatingStruct(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white text-xs font-bold"
            >
              <Plus className="w-4 h-4 text-[#F59E0B]" />
              <span>Add Class Structure</span>
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600 font-bold">
                <tr>
                  <th className="py-3.5 px-4">Class</th>
                  <th className="py-3.5 px-4">Admission Fee</th>
                  <th className="py-3.5 px-4">Monthly Tuition</th>
                  <th className="py-3.5 px-4">Exam Fee</th>
                  <th className="py-3.5 px-4">Annual Charges</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {structures.map((fs) => (
                  <tr key={fs._id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-extrabold text-[#1E3A8A]">{fs.className}</td>
                    <td className="py-3 px-4">{formatINR(fs.admissionFee)}</td>
                    <td className="py-3 px-4 font-bold">{formatINR(fs.monthlyTuitionFee)}</td>
                    <td className="py-3 px-4">{formatINR(fs.examFee)}</td>
                    <td className="py-3 px-4">{formatINR(fs.annualCharges)}</td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingStruct({ ...fs })}
                          className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#1E3A8A] font-bold text-xs"
                        >
                          Edit Fee Heads
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteStructure(fs)}
                          className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete Fee Structure"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Collect Fee Modal */}
      <Modal
        open={Boolean(collectTarget)}
        title={`Collect Fee — ${collectTarget?.student.name || ''}`}
        onClose={() => setCollectTarget(null)}
      >
        {collectTarget && (
          <form onSubmit={handleCollectSubmit} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs flex flex-wrap justify-between gap-2">
              <div>
                <span className="font-bold text-[#1E3A8A]">
                  {collectTarget.student.admissionNo} • {collectTarget.student.className}-
                  {collectTarget.student.section}
                </span>
                <div className="text-slate-600 mt-0.5">
                  Father: {collectTarget.student.fatherName}
                </div>
              </div>
              <div className="text-right">
                <span className="text-slate-500">Current Pending Due:</span>
                <div className="font-extrabold text-[#E11D48] text-sm">
                  {formatINR(collectTarget.pendingDue)}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">
                Select & Adjust Fee Heads (₹)
              </label>
              <div className="space-y-2">
                {headInputs.map((item, idx) => (
                  <div
                    key={item.head}
                    className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-slate-200 bg-slate-50"
                  >
                    <label className="flex items-center gap-2.5 text-sm font-semibold text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={(e) => {
                          const next = [...headInputs];
                          next[idx].checked = e.target.checked;
                          setHeadInputs(next);
                        }}
                        className="w-4 h-4 accent-[#1E3A8A]"
                      />
                      <span>{item.head}</span>
                    </label>
                    <input
                      type="number"
                      min={0}
                      disabled={!item.checked}
                      value={item.amount}
                      onChange={(e) => {
                        const next = [...headInputs];
                        next[idx].amount = Number(e.target.value);
                        setHeadInputs(next);
                      }}
                      className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm text-right font-bold bg-white disabled:opacity-50"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Months / Term Covered *</label>
                <input
                  type="text"
                  required
                  value={monthsCovered}
                  onChange={(e) => setMonthsCovered(e.target.value)}
                  placeholder="e.g., Dec 2026"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Payment Mode *</label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value as 'Cash' | 'UPI' | 'Bank Transfer')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="UPI">UPI (PhonePe / GPay / Paytm)</option>
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer (NEFT / IMPS)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Transaction / Ref No. (if UPI/Bank)
                </label>
                <input
                  type="text"
                  value={transactionRef}
                  onChange={(e) => setTransactionRef(e.target.value)}
                  placeholder="Optional UTR / UPI Ref"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Remarks</label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Optional note"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-200">
              <div>
                <span className="text-xs text-slate-500">Total Payable Now:</span>
                <div className="text-xl font-extrabold text-[#1E3A8A]">{formatINR(selectedTotal)}</div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setCollectTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={collecting}
                  className="px-5 py-2.5 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white text-sm font-bold"
                >
                  {collecting ? 'Generating Receipt...' : 'Confirm & Print Receipt'}
                </button>
              </div>
            </div>
          </form>
        )}
      </Modal>

      {/* Edit Fee Structure Modal */}
      <Modal
        open={Boolean(editingStruct)}
        title={`Edit Fee Structure — ${editingStruct?.className || ''}`}
        onClose={() => setEditingStruct(null)}
        maxWidth="max-w-lg"
      >
        {editingStruct && (
          <form onSubmit={handleSaveStructure} className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Admission Fee (₹)</label>
              <input
                type="number"
                required
                value={editingStruct.admissionFee}
                onChange={(e) =>
                  setEditingStruct({ ...editingStruct, admissionFee: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Monthly Tuition Fee (₹)</label>
              <input
                type="number"
                required
                value={editingStruct.monthlyTuitionFee}
                onChange={(e) =>
                  setEditingStruct({ ...editingStruct, monthlyTuitionFee: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Exam Fee (₹)</label>
              <input
                type="number"
                required
                value={editingStruct.examFee}
                onChange={(e) =>
                  setEditingStruct({ ...editingStruct, examFee: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Annual Charges (₹)</label>
              <input
                type="number"
                required
                value={editingStruct.annualCharges}
                onChange={(e) =>
                  setEditingStruct({ ...editingStruct, annualCharges: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setEditingStruct(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#1E3A8A] text-white text-sm font-bold"
              >
                Save Fee Heads
              </button>
            </div>
          </form>
        )}
      </Modal>
      </div>

      {/* Create Fee Structure Modal */}
      <Modal
        open={creatingStruct}
        title="Add Class Fee Structure"
        onClose={() => setCreatingStruct(false)}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleCreateStructure} className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="block text-xs font-bold text-slate-600 mb-1">Class *</label>
            <select
              value={newStruct.className}
              onChange={(e) => setNewStruct({ ...newStruct, className: e.target.value })}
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
            <label className="block text-xs font-bold text-slate-600 mb-1">Admission Fee (₹)</label>
            <input
              type="number"
              required
              value={newStruct.admissionFee}
              onChange={(e) => setNewStruct({ ...newStruct, admissionFee: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Monthly Tuition Fee (₹)</label>
            <input
              type="number"
              required
              value={newStruct.monthlyTuitionFee}
              onChange={(e) =>
                setNewStruct({ ...newStruct, monthlyTuitionFee: Number(e.target.value) })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Exam Fee (₹)</label>
            <input
              type="number"
              required
              value={newStruct.examFee}
              onChange={(e) => setNewStruct({ ...newStruct, examFee: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Annual Charges (₹)</label>
            <input
              type="number"
              required
              value={newStruct.annualCharges}
              onChange={(e) => setNewStruct({ ...newStruct, annualCharges: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setCreatingStruct(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#1E3A8A] text-white text-sm font-bold"
            >
              Create Fee Structure
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Fee Payment Receipt Modal */}
      <Modal
        open={Boolean(editingPayment)}
        title={`Edit Fee Receipt — ${editingPayment?.receiptNo || ''}`}
        onClose={() => setEditingPayment(null)}
        maxWidth="max-w-lg"
      >
        {editingPayment && (
          <form onSubmit={handleSavePaymentEdit} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Months Covered *</label>
                <input
                  type="text"
                  required
                  value={editingPayment.monthsCovered}
                  onChange={(e) =>
                    setEditingPayment({ ...editingPayment, monthsCovered: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Payment Mode</label>
                <select
                  value={editingPayment.paymentMode}
                  onChange={(e) =>
                    setEditingPayment({
                      ...editingPayment,
                      paymentMode: e.target.value as FeePayment['paymentMode'],
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Paid Date</label>
                <input
                  type="date"
                  value={editingPayment.paidDate}
                  onChange={(e) =>
                    setEditingPayment({ ...editingPayment, paidDate: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Transaction Ref</label>
                <input
                  type="text"
                  value={editingPayment.transactionRef || ''}
                  onChange={(e) =>
                    setEditingPayment({ ...editingPayment, transactionRef: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Remarks</label>
              <input
                type="text"
                value={editingPayment.remarks || ''}
                onChange={(e) =>
                  setEditingPayment({ ...editingPayment, remarks: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setEditingPayment(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#1E3A8A] text-white text-sm font-bold"
              >
                Update Receipt
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Printable Fee Receipt Modal */}
      <Modal
        open={Boolean(activeReceipt)}
        title={`Official Fee Receipt — ${activeReceipt?.receipt.receiptNo || ''}`}
        onClose={() => setActiveReceipt(null)}
        maxWidth="max-w-3xl"
        isPrintModal
      >
        {activeReceipt && (
          <PrintableFeeReceipt
            receipt={activeReceipt.receipt}
            student={activeReceipt.student}
          />
        )}
      </Modal>
    </div>
  );
}
