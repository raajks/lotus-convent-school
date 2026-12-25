import { useEffect, useState } from 'react';
import { WifiOff, Gauge, X } from 'lucide-react';
import { NetworkStatusSnapshot, subscribeNetworkStatus } from '../../lib/api';

export function SlowNetworkPopup() {
  const [status, setStatus] = useState<NetworkStatusSnapshot>({
    activeCount: 0,
    isSlow: false,
    offline: false,
    reason: null,
  });
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let wasSlow = false;
    return subscribeNetworkStatus((next) => {
      setStatus(next);
      // Automatically show popup again on any fresh slow episode after previous recovery
      if (!next.isSlow && wasSlow) {
        setDismissed(false);
      }
      if (!wasSlow && next.isSlow) {
        setDismissed(false);
      }
      wasSlow = next.isSlow;
    });
  }, []);

  if (!status.isSlow || dismissed) {
    return null;
  }

  const isOffline = status.offline || status.reason === 'offline';

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed top-20 sm:top-24 right-3 sm:right-5 z-[70] max-w-xs sm:max-w-sm w-[calc(100vw-1.5rem)] lcs-slide-in-right"
    >
      <div
        className={`rounded-2xl shadow-2xl border overflow-hidden backdrop-blur-md ${
          isOffline
            ? 'bg-rose-950/95 border-rose-500/60 text-white'
            : 'bg-[#0F2152]/95 border-amber-400/70 text-white'
        }`}
      >
        <div className="p-3.5 sm:p-4 flex items-start gap-3">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              isOffline ? 'bg-rose-500/25 text-rose-200' : 'bg-amber-400/20 text-amber-300'
            }`}
          >
            {isOffline ? (
              <WifiOff className="w-5 h-5 animate-pulse" />
            ) : (
              <Gauge className="w-5 h-5 animate-pulse" />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs sm:text-sm font-extrabold tracking-wide text-amber-300">
                {isOffline ? 'Internet Connection Lost' : 'Slow Internet Detected'}
              </p>
              <button
                type="button"
                onClick={() => setDismissed(true)}
                aria-label="Close network alert"
                className="p-1 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-200 leading-relaxed mt-0.5">
              {isOffline
                ? 'Network band hai — internet wapas aate hi ERP automatically sync ho jayega.'
                : status.reason === 'error'
                ? 'Server response slow ya network unstable hai. Dubara koshish karein ya thoda rukein.'
                : 'Net slow chal raha hai — ERP data load ho raha hai, kripya thoda intezaar karein...'}
            </p>
          </div>
        </div>

        {/* Bottom animated shimmer bar */}
        <div className="h-1 w-full bg-white/10 overflow-hidden">
          <div
            className={`h-full w-full ${
              isOffline
                ? 'bg-rose-400'
                : 'bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-500 animate-pulse'
            }`}
          />
        </div>
      </div>
    </div>
  );
}
