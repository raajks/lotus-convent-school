import { Printer } from 'lucide-react';
import { FeePayment, Student } from '../../types';
import { SCHOOL_META, formatINR, numberToIndianWords } from '../../lib/constants';
import { SchoolLogo } from '../common/SchoolLogo';

interface PrintableFeeReceiptProps {
  receipt: FeePayment;
  student?: Student | null;
}

export function PrintableFeeReceipt({ receipt, student }: PrintableFeeReceiptProps) {
  return (
    <div className="space-y-4">
      <div className="no-print flex justify-end">
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white font-bold text-sm shadow-sm transition-colors"
        >
          <Printer className="w-4 h-4 text-[#F59E0B]" />
          <span>Print Official A4 Receipt</span>
        </button>
      </div>

      {/* A4 Official Fee Receipt Sheet */}
      <div className="bg-white border-2 border-[#1E3A8A] rounded-xl p-6 sm:p-8 text-slate-900">
        {/* School Letterhead */}
        <div className="border-b-2 border-[#1E3A8A] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <SchoolLogo size="md" showSubtext={false} />
          <div className="sm:text-right text-xs text-slate-600 space-y-0.5">
            <p className="font-bold text-[#1E3A8A] text-sm">OFFICIAL FEE RECEIPT (PARENT COPY)</p>
            <p>255, Near Pani Ki Tanki, Bambawar (Dujana)</p>
            <p>Greater Noida, Uttar Pradesh – 203207</p>
            <p>Helpline: {SCHOOL_META.helpline} • Session: {receipt.academicYear || '2026-27'}</p>
          </div>
        </div>

        {/* Receipt Metadata Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-5 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <div>
            <span className="text-slate-500 block">Receipt No.</span>
            <span className="font-extrabold text-[#1E3A8A] text-sm">{receipt.receiptNo}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Payment Date</span>
            <span className="font-bold text-slate-900 text-sm">{receipt.paidDate}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Admission No.</span>
            <span className="font-bold text-slate-900 text-sm">{receipt.admissionNo}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Payment Mode</span>
            <span className="font-bold text-emerald-700 text-sm">
              {receipt.paymentMode}
              {receipt.transactionRef ? ` (${receipt.transactionRef})` : ''}
            </span>
          </div>
        </div>

        {/* Student Details */}
        <div className="grid sm:grid-cols-2 gap-x-6 gap-y-2 text-sm mb-5 px-1">
          <div className="flex justify-between border-b border-dashed border-slate-200 pb-1">
            <span className="text-slate-500">Student Name:</span>
            <span className="font-bold text-slate-900">{receipt.studentName}</span>
          </div>
          <div className="flex justify-between border-b border-dashed border-slate-200 pb-1">
            <span className="text-slate-500">Class & Section:</span>
            <span className="font-bold text-slate-900">
              {receipt.className} - {receipt.section}
            </span>
          </div>
          <div className="flex justify-between border-b border-dashed border-slate-200 pb-1">
            <span className="text-slate-500">Father’s Name:</span>
            <span className="font-bold text-slate-900">
              {receipt.fatherName || student?.fatherName || '—'}
            </span>
          </div>
          <div className="flex justify-between border-b border-dashed border-slate-200 pb-1">
            <span className="text-slate-500">Fee Period / Months:</span>
            <span className="font-bold text-[#1E3A8A]">{receipt.monthsCovered}</span>
          </div>
        </div>

        {/* Fee Breakdown Table */}
        <table className="w-full border-collapse border border-slate-300 text-sm">
          <thead>
            <tr className="bg-[#1E3A8A] text-white">
              <th className="py-2.5 px-4 text-left font-bold border border-slate-300 w-16">S.No.</th>
              <th className="py-2.5 px-4 text-left font-bold border border-slate-300">Fee Head / Particulars</th>
              <th className="py-2.5 px-4 text-right font-bold border border-slate-300 w-36">Amount (₹)</th>
            </tr>
          </thead>
          <tbody>
            {receipt.feeHeads.map((item, idx) => (
              <tr key={`${item.head}-${idx}`} className="even:bg-slate-50">
                <td className="py-2 px-4 border border-slate-300 text-slate-600">{idx + 1}</td>
                <td className="py-2 px-4 border border-slate-300 font-medium">{item.head}</td>
                <td className="py-2 px-4 border border-slate-300 text-right font-semibold">
                  {formatINR(item.amount)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-amber-50 font-extrabold text-base">
              <td colSpan={2} className="py-3 px-4 border border-slate-300 text-right text-[#1E3A8A]">
                Total Paid Amount
              </td>
              <td className="py-3 px-4 border border-slate-300 text-right text-[#1E3A8A]">
                {formatINR(receipt.totalAmount)}
              </td>
            </tr>
          </tfoot>
        </table>

        {/* Amount in Words */}
        <div className="mt-4 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs sm:text-sm">
          <span className="font-bold text-slate-600">Amount in Words: </span>
          <span className="font-bold text-slate-900">{numberToIndianWords(receipt.totalAmount)}</span>
        </div>

        {receipt.remarks && (
          <p className="mt-2 text-xs text-slate-600">
            <span className="font-semibold">Remarks:</span> {receipt.remarks}
          </p>
        )}

        {/* Signatures */}
        <div className="mt-10 pt-6 grid grid-cols-3 gap-6 text-center text-xs">
          <div>
            <div className="h-10 border-b border-slate-400 mx-4" />
            <p className="mt-1.5 font-bold text-slate-700">Parent / Guardian Signature</p>
          </div>
          <div>
            <div className="h-10 flex items-center justify-center">
              <span className="px-3 py-1 rounded border border-dashed border-[#1E3A8A]/40 text-[10px] font-bold text-[#1E3A8A]/60 uppercase">
                School Seal
              </span>
            </div>
            <p className="mt-1.5 font-semibold text-slate-500">Lotus Convent School</p>
          </div>
          <div>
            <div className="h-10 border-b border-slate-400 mx-4 flex items-end justify-center pb-1 text-[11px] font-serif italic text-slate-600">
              {receipt.collectedBy}
            </div>
            <p className="mt-1.5 font-bold text-slate-700">Authorized Signatory / Cashier</p>
          </div>
        </div>
      </div>
    </div>
  );
}
