import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';
import { TopBarAndNav } from './TopBarAndNav';
import { TopNoticeMarquee } from './TopNoticeMarquee';
import { Footer } from './Footer';
import { Reveal } from '../common/MotionPrimitives';
import { ServiceUnavailableView } from '../common/ServiceUnavailableView';
import { usePublicHomeData } from '../../lib/usePublicHomeData';
import { useSystemControl } from '../../context/SystemControlContext';

interface PublicLayoutProps {
  pageTitle?: string;
  pageSubtitle?: string;
  badge?: string;
  children: React.ReactNode;
}

export function PublicLayout({
  pageTitle,
  pageSubtitle,
  badge,
  children,
}: PublicLayoutProps) {
  const { pathname } = useLocation();
  const { data } = usePublicHomeData();
  const { getPublicPageBlock, getPortalBlock, refreshControl } = useSystemControl();

  const pageBlock = getPublicPageBlock(pathname);
  const studentInfoBlock = pathname === '/student' ? getPortalBlock('student') : null;
  const activeBlock = pageBlock || studentInfoBlock;

  if (activeBlock && (activeBlock.scope === 'global' || activeBlock.scope === 'publicWebsite')) {
    return <ServiceUnavailableView block={activeBlock} onRetry={refreshControl} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <TopBarAndNav />
      <TopNoticeMarquee notices={data?.notices || []} />

      {activeBlock ? (
        <main className="flex-1 px-4 py-8">
          <ServiceUnavailableView
            compact
            block={activeBlock}
            onRetry={refreshControl}
            showHomeLink={pathname !== '/'}
          />
        </main>
      ) : (
        <>
          {pageTitle && (
            <section className="bg-gradient-to-r from-[#0F2152] via-[#1E3A8A] to-[#172554] text-white border-b border-amber-400/20 overflow-hidden">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
                <Reveal immediate direction="top" className="space-y-3">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-200">
                    <Link to="/" className="inline-flex items-center gap-1 hover:text-amber-300 transition-colors">
                      <Home className="w-3.5 h-3.5" />
                      <span>Home</span>
                    </Link>
                    <ChevronRight className="w-3.5 h-3.5 text-amber-400" />
                    <span className="text-amber-300 font-bold">{pageTitle}</span>
                  </div>

                  {badge && (
                    <div>
                      <span className="inline-block px-3 py-1 rounded-full bg-white/10 border border-amber-300/30 text-amber-300 text-xs font-bold uppercase tracking-wider">
                        {badge}
                      </span>
                    </div>
                  )}

                  <h1 className="font-serif text-3xl sm:text-4xl font-extrabold text-white">
                    {pageTitle}
                  </h1>
                  {pageSubtitle && (
                    <p className="text-sm sm:text-base text-blue-100/90 max-w-2xl leading-relaxed">
                      {pageSubtitle}
                    </p>
                  )}
                </Reveal>
              </div>
            </section>
          )}

          <main className="flex-1 overflow-x-hidden">{children}</main>
        </>
      )}

      <Footer />
    </div>
  );
}
