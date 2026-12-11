import React from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  maxWidth?: string;
  isPrintModal?: boolean;
  children: React.ReactNode;
}

export function Modal({
  open,
  title,
  onClose,
  maxWidth = 'max-w-2xl',
  isPrintModal = false,
  children,
}: ModalProps) {
  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto ${
        isPrintModal ? 'print-modal-wrapper' : ''
      }`}
    >
      <div
        className={`w-full ${maxWidth} bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col ${
          isPrintModal ? 'print-modal-card' : ''
        }`}
      >
        <div className="no-print flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/70">
          <h3 className="text-lg font-bold text-[#1E3A8A]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className={`p-6 overflow-y-auto ${isPrintModal ? 'print-area' : ''}`}>{children}</div>
      </div>
    </div>
  );
}
