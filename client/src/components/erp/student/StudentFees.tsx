import { useEffect, useState } from 'react';
import { Receipt, Printer, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { formatINR } from '../../../lib/constants';
import { FeePayment, FeeStructure, FeeSummary, Student } from '../../../types';
import { Modal } from '../../common/Modal';
import { PrintableFeeReceipt } from '../../print/PrintableFeeReceipt';

interface StudentFeesResponse {
  student: Student;
  feeStructure: FeeStructure | null;
  summary: FeeSummary;
  payments: FeePayment[];
}

export function StudentFees() {
  const [data, setData] = useState<StudentFeesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedReceipt, setSelectedReceipt] = useState<FeePayment | null>(null);

  useEffect(() => {
    apiRequest<StudentFeesResponse>('/student/fees')
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
        Loading fee ledger & receipts...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Fee Summary Cards */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase">Total Billed (Apr–Dec)</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">
            {formatINR(data.summary.totalBilled)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Monthly Tuition: {formatINR(data.feeStructure?.monthlyTuitionFee || 0)}/mo
          </div>
        </div>

        <div className="bg-emerald-50 rounded-2xl border border-emerald-200 p-5 shadow-sm">
          <div className="text-xs font-bold text-emerald-700 uppercase">Total Paid</div>
          <div className="text-2xl font-extrabold text-emerald-800 mt-1">
            {formatINR(data.summary.totalPaid)}
          </div>
          <div className="text-xs text-emerald-700 mt-1">
            {data.payments.length} Official Receipt(s) Issued
          </div>
        </div>

        <div
          className={`rounded-2xl border p-5 shadow-sm ${
            data.summary.pendingDue > 0
              ? 'bg-rose-50 border-rose-200'
              : 'bg-emerald-50 border-emerald-200'
          }`}
        >
          <div className="text-xs font-bold uppercase text-slate-600">Pending Balance</div>
          <div
            className={`text-2xl font-extrabold mt-1 ${
              data.summary.pendingDue > 0 ? 'text-[#E11D48]' : 'text-emerald-700'
            }`}
          >
            {formatINR(data.summary.pendingDue)}
          </div>
          <div className="text-xs text-slate-600 mt-1">
            {data.summary.pendingDue > 0 ? (
              'Payable at School Accounts Desk / UPI'
            ) : (
              <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" /> All dues cleared
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Paid Installments & Printable Receipts */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-extrabold text-[#1E3A8A] flex items-center gap-2">
            <Receipt className="w-5 h-5 text-[#F59E0B]" /> Paid Fee Installments & Receipts
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600 font-bold">
              <tr>
                <th className="py-3.5 px-4">Receipt No.</th>
                <th className="py-3.5 px-4">Paid Date</th>
                <th className="py-3.5 px-4">Months / Fee Heads</th>
                <th className="py-3.5 px-4">Mode</th>
                <th className="py-3.5 px-4 text-right">Amount</th>
                <th className="py-3.5 px-4 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.payments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No fee payments recorded yet.
                  </td>
                </tr>
              ) : (
                data.payments.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-extrabold text-[#1E3A8A]">{p.receiptNo}</td>
                    <td className="py-3 px-4 text-slate-600">{p.paidDate}</td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{p.monthsCovered}</div>
                      <div className="text-xs text-slate-500">
                        {p.feeHeads.map((h) => h.head).join(', ')}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-bold">
                        {p.paymentMode}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-extrabold text-emerald-700">
                      {formatINR(p.totalAmount)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedReceipt(p)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white text-xs font-bold"
                      >
                        <Printer className="w-3.5 h-3.5 text-[#F59E0B]" />
                        <span>View / Print</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(selectedReceipt)}
        title={`Official Fee Receipt — ${selectedReceipt?.receiptNo || ''}`}
        onClose={() => setSelectedReceipt(null)}
        maxWidth="max-w-3xl"
        isPrintModal
      >
        {selectedReceipt && (
          <PrintableFeeReceipt receipt={selectedReceipt} student={data.student} />
        )}
      </Modal>
    </div>
  );
}
