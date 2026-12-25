import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Home, Menu, X } from 'lucide-react';
import { SchoolLogo } from '../common/SchoolLogo';
import { ProfileAvatar } from '../common/ProfileAvatar';
import { SlowNetworkPopup } from '../common/SlowNetworkPopup';
import {
  ErpNotificationBell,
  LiveNotificationBanner,
  useLiveNotifications,
} from './ErpNotificationBell';
import { useAuth } from '../../context/AuthContext';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}

interface ErpLayoutProps {
  portalTitle: string;
  navItems: NavItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  children: React.ReactNode;
}

export function ErpLayout({
  portalTitle,
  navItems,
  activeTab,
  onSelectTab,
  children,
}: ErpLayoutProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const liveNotifications = useLiveNotifications();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row overflow-x-clip">
      {/* Mobile Header */}
      <div className="no-print lg:hidden bg-[#0F2152] text-white px-4 py-3 flex items-center justify-between gap-2 sticky top-0 z-30 shadow-md">
        <div className="min-w-0 flex-1">
          <SchoolLogo size="sm" lightText showSubtext={false} />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <ErpNotificationBell state={liveNotifications} darkTrigger onSelectTab={onSelectTab} />
          <Link
            to="/"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold"
            title="Public Website"
          >
            <Home className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20"
            aria-label="Toggle Menu"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Active Tab Sub-Header */}
      <div className="no-print lg:hidden bg-white border-b border-slate-200 px-4 py-2.5 flex items-center justify-between gap-2">
        <div className="text-sm font-extrabold text-[#1E3A8A] truncate">
          {navItems.find((n) => n.id === activeTab)?.label || portalTitle}
        </div>
        <button
          type="button"
          onClick={() => navItems.some((n) => n.id === 'profile') && onSelectTab('profile')}
          className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1E3A8A] shrink-0"
        >
          {user?.role.toUpperCase()}
        </button>
      </div>

      {/* Mobile Backdrop Overlay */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="no-print fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
        />
      )}

      {/* Sidebar (fixed on desktop so it never scrolls with right-side content) */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 w-72 bg-[#0F2152] text-white flex flex-col justify-between transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col h-full overflow-y-auto">
          <div className="p-5 border-b border-white/10">
            <SchoolLogo size="sm" lightText />
            <button
              type="button"
              onClick={() => {
                if (navItems.some((n) => n.id === 'profile')) {
                  onSelectTab('profile');
                  setSidebarOpen(false);
                }
              }}
              className="mt-4 w-full text-left px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-amber-400/20 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <ProfileAvatar name={user?.name || 'User'} photo={user?.profilePhoto} size="sm" />
                <div className="min-w-0">
                  <div className="text-[11px] uppercase tracking-wider font-bold text-amber-300">
                    {portalTitle}
                  </div>
                  <div className="text-sm font-bold text-white truncate mt-0.5">{user?.name}</div>
                  <div className="text-xs text-blue-200 truncate">
                    {user?.designation || user?.role.toUpperCase()}
                  </div>
                </div>
              </div>
            </button>
          </div>

          <nav className="p-3 space-y-1 flex-1">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectTab(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    isActive
                      ? 'bg-[#F59E0B] text-[#0F2152] shadow-sm font-bold'
                      : 'text-blue-100 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                        isActive ? 'bg-[#0F2152] text-amber-300' : 'bg-[#E11D48] text-white'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="p-4 border-t border-white/10 space-y-2">
            <Link
              to="/"
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-slate-100 transition-colors"
            >
              <Home className="w-4 h-4 text-amber-300" />
              <span>View Public School Website</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-xs font-bold text-rose-200 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col lg:pl-72 print:pl-0">
        <header className="no-print hidden lg:flex items-center justify-between bg-white border-b border-slate-200 px-8 py-4 sticky top-0 z-20">
          <div>
            <h1 className="text-xl font-extrabold text-[#1E3A8A]">
              {navItems.find((n) => n.id === activeTab)?.label || portalTitle}
            </h1>
            <p className="text-xs text-slate-500">
              Lotus Convent School • Bambawar, Greater Noida (UP - 203207) • Session 2026-27
            </p>
          </div>
          <div className="flex items-center gap-3">
            <ErpNotificationBell state={liveNotifications} onSelectTab={onSelectTab} />
            <button
              type="button"
              onClick={() => navItems.some((n) => n.id === 'profile') && onSelectTab('profile')}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 hover:bg-blue-100 text-[#1E3A8A] text-xs font-bold border border-blue-200 transition-colors"
              title="View My Profile"
            >
              <ProfileAvatar name={user?.name || 'User'} photo={user?.profilePhoto} size="xs" />
              <span>{user?.name} ({user?.loginId || user?.email})</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>

      <SlowNetworkPopup />
      <LiveNotificationBanner
        notice={liveNotifications.liveAlert}
        onDismiss={liveNotifications.dismissLiveAlert}
      />
    </div>
  );
}
