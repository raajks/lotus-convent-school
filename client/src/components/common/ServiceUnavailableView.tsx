import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Home, LogOut, PhoneCall, RefreshCw, ShieldAlert } from 'lucide-react';
import { ServiceBlockInfo } from '../../types';
import { SchoolLogo } from './SchoolLogo';

interface ServiceUnavailableViewProps {
  block: ServiceBlockInfo;
  onRetry?: () => Promise<void> | void;
  onSignOut?: () => void;
  compact?: boolean;
  showHomeLink?: boolean;
}

export function ServiceUnavailableView({
  block,
  onRetry,
  onSignOut,
  compact = false,
  showHomeLink = false,
}: ServiceUnavailableViewProps) {
  const [retrying, setRetrying] = useState(false);

  const handleRetry = async () => {
    if (!onRetry) return;
    setRetrying(true);
    try {
      await onRetry();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div
      className={
        compact
          ? 'bg-white rounded-3xl border border-rose-200 shadow-lg p-6 sm:p-10 text-center max-w-2xl mx-auto my-6'
          : 'min-h-screen bg-gradient-to-br from-[#0F2152] via-[#1E3A8A] to-[#0B1739] flex items-center justify-center p-4 sm:p-6'
      }
    >
      <div
        className={
          compact
            ? 'space-y-5'
            : 'w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-200 p-7 sm:p-10 text-center space-y-5'
        }
      >
        <div className="flex justify-center">
          <SchoolLogo size="md" />
        </div>

        <div className="mx-auto w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 text-[#E11D48] flex items-center justify-center shadow-sm">
          {block.scope === 'global' ? (
            <ShieldAlert className="w-8 h-8" />
          ) : (
            <AlertTriangle className="w-8 h-8" />
          )}
        </div>

        <div>
          <span className="inline-block px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-[#E11D48] text-[11px] font-extrabold uppercase tracking-wider">
            Service Notice
          </span>
          <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold text-[#0F2152] leading-snug">
            {block.title}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line">
            {block.message}
          </p>
        </div>

        {block.supportContact && (
          <div className="rounded-2xl bg-amber-50/90 border border-amber-200 px-4 py-3 text-xs sm:text-sm font-semibold text-amber-900 flex items-center justify-center gap-2">
            <PhoneCall className="w-4 h-4 text-[#D97706] shrink-0" />
            <span>{block.supportContact}</span>
          </div>
        )}

        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          {onRetry && (
            <button
              type="button"
              onClick={handleRetry}
              disabled={retrying}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white text-sm font-bold shadow-sm transition-colors disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${retrying ? 'animate-spin' : ''}`} />
              <span>{retrying ? 'Checking...' : 'Check Status'}</span>
            </button>
          )}
          {showHomeLink && (
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-bold"
            >
              <Home className="w-4 h-4" />
              <span>Go to Home</span>
            </Link>
          )}
          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-[#E11D48] text-sm font-bold"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
