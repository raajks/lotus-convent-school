import React from 'react';

export function SkeletonBox({ className = '' }: { className?: string }) {
  return <div className={`lcs-skeleton rounded-xl ${className}`} aria-hidden="true" />;
}

export function ErpDashboardSkeleton({
  kpiCount = 6,
  showBanner = true,
}: {
  kpiCount?: number;
  showBanner?: boolean;
}) {
  const colsClass = kpiCount === 4 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-2 lg:grid-cols-3';
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      {showBanner && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <SkeletonBox className="w-14 h-14 rounded-2xl shrink-0" />
            <div className="space-y-2">
              <SkeletonBox className="h-5 w-52 sm:w-64" />
              <SkeletonBox className="h-3.5 w-40 sm:w-56" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <SkeletonBox className="h-8 w-24 rounded-full" />
            <SkeletonBox className="h-8 w-28 rounded-xl" />
          </div>
        </div>
      )}

      <div className={`grid grid-cols-1 ${colsClass} gap-4`}>
        {Array.from({ length: kpiCount }).map((_, idx) => (
          <div
            key={idx}
            className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3"
          >
            <div className="flex items-center justify-between">
              <SkeletonBox className="h-3.5 w-28" />
              <SkeletonBox className="h-9 w-9 rounded-xl" />
            </div>
            <SkeletonBox className="h-7 w-24" />
            <SkeletonBox className="h-3 w-36" />
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <SkeletonBox className="h-4 w-48" />
            <SkeletonBox className="h-7 w-20 rounded-lg" />
          </div>
          <SkeletonBox className="h-48 w-full rounded-2xl" />
        </div>
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <SkeletonBox className="h-4 w-44" />
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 py-2 border-b border-slate-100 last:border-0">
              <SkeletonBox className="w-10 h-10 rounded-full shrink-0" />
              <div className="flex-1 space-y-1.5">
                <SkeletonBox className="h-3.5 w-3/4" />
                <SkeletonBox className="h-3 w-1/2" />
              </div>
              <SkeletonBox className="h-6 w-14 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ErpTableRowsSkeleton({
  rows = 6,
  cols = 6,
}: {
  rows?: number;
  cols?: number;
}) {
  return (
    <>
      {Array.from({ length: rows }).map((_, rIdx) => (
        <tr key={rIdx} aria-hidden="true">
          {Array.from({ length: cols }).map((__, cIdx) => (
            <td key={cIdx} className="py-3.5 px-4">
              {cIdx === 1 ? (
                <div className="flex items-center gap-2.5">
                  <SkeletonBox className="w-9 h-9 rounded-full shrink-0" />
                  <div className="space-y-1.5 flex-1">
                    <SkeletonBox className="h-3.5 w-28" />
                    <SkeletonBox className="h-2.5 w-20" />
                  </div>
                </div>
              ) : (
                <SkeletonBox
                  className={`h-4 ${cIdx === cols - 1 ? 'w-16 ml-auto' : cIdx === 0 ? 'w-20' : 'w-24'}`}
                />
              )}
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function ErpModuleTableSkeleton({
  rows = 6,
  cols = 5,
}: {
  rows?: number;
  cols?: number;
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto" aria-busy="true">
      <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-4">
        <SkeletonBox className="h-4 w-48" />
        <SkeletonBox className="h-8 w-28 rounded-xl" />
      </div>
      <table className="w-full text-sm text-left">
        <thead className="bg-slate-50 border-b border-slate-200">
          <tr>
            {Array.from({ length: cols }).map((_, idx) => (
              <th key={idx} className="py-3 px-4">
                <SkeletonBox className="h-3 w-20" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          <ErpTableRowsSkeleton rows={rows} cols={cols} />
        </tbody>
      </table>
    </div>
  );
}

export function ErpCardGridSkeleton({
  cards = 6,
  cols = 3,
}: {
  cards?: number;
  cols?: 1 | 2 | 3 | 7;
}) {
  const gridClass =
    cols === 1
      ? 'grid-cols-1'
      : cols === 2
      ? 'md:grid-cols-2'
      : cols === 7
      ? 'grid-cols-7'
      : 'md:grid-cols-2 xl:grid-cols-3';

  if (cols === 7) {
    return (
      <div className="grid grid-cols-7 gap-2 py-2" aria-busy="true">
        {Array.from({ length: 28 }).map((_, i) => (
          <SkeletonBox key={i} className="h-16 sm:h-20 rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div className={`grid ${gridClass} gap-4`} aria-busy="true">
      {Array.from({ length: cards }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3"
        >
          <div className="flex items-start gap-3">
            <SkeletonBox className="w-11 h-11 rounded-xl shrink-0" />
            <div className="flex-1 space-y-2">
              <SkeletonBox className="h-4 w-3/4" />
              <SkeletonBox className="h-3 w-1/2" />
            </div>
            <SkeletonBox className="h-5 w-16 rounded-full" />
          </div>
          <SkeletonBox className="h-3.5 w-full" />
          <SkeletonBox className="h-3.5 w-5/6" />
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            <SkeletonBox className="h-3 w-24" />
            <SkeletonBox className="h-7 w-20 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ErpAuthSkeleton() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row" aria-busy="true">
      {/* Desktop Sidebar Skeleton */}
      <aside className="hidden lg:flex w-72 bg-[#0F2152] p-5 flex-col justify-between shrink-0">
        <div className="space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-white/10">
            <div className="w-10 h-10 rounded-xl bg-white/15 animate-pulse" />
            <div className="space-y-1.5 flex-1">
              <div className="h-3.5 w-32 rounded bg-white/20 animate-pulse" />
              <div className="h-2.5 w-24 rounded bg-white/10 animate-pulse" />
            </div>
          </div>
          <div className="space-y-2.5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="h-10 rounded-xl bg-white/10 animate-pulse" />
            ))}
          </div>
        </div>
        <div className="h-10 rounded-xl bg-white/10 animate-pulse" />
      </aside>

      {/* Main Workspace Skeleton */}
      <div className="flex-1 flex flex-col">
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <div className="space-y-1.5">
            <SkeletonBox className="h-5 w-48" />
            <SkeletonBox className="h-3 w-64" />
          </div>
          <SkeletonBox className="h-8 w-36 rounded-full" />
        </header>
        <main className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <ErpDashboardSkeleton kpiCount={6} />
        </main>
      </div>
    </div>
  );
}
