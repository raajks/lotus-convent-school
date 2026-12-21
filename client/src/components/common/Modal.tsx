import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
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
  useEffect(() => {
    if (!open || !isPrintModal) return undefined;
    document.body.classList.add('is-printing-modal');
    return () => {
      document.body.classList.remove('is-printing-modal');
    };
  }, [open, isPrintModal]);

  if (!open) return null;

  const modalContent = (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto ${
        isPrintModal ? 'print-modal-wrapper' : 'no-print'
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

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
}
