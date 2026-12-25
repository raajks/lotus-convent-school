import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Layers,
  Lock,
  LogOut,
  Power,
  RefreshCw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Smartphone,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useSystemControl } from '../context/SystemControlContext';
import { ErpCardGridSkeleton } from '../components/common/ErpSkeleton';
import { SlowNetworkPopup } from '../components/common/SlowNetworkPopup';
import {
  ModuleControlKey,
  PageControlKey,
  ServiceRule,
  SystemControlConfig,
} from '../types';
import { SchoolLogo } from '../components/common/SchoolLogo';
import { ServiceUnavailableView } from '../components/common/ServiceUnavailableView';

const TOKEN_STORAGE_KEY = 'lcs_dev_control_token';

const CHANNEL_AND_PORTAL_META: Array<{
  key: 'publicWebsite' | 'mobileApp' | 'erpLogin' | 'adminDashboard' | 'directorDashboard' | 'teacherDashboard' | 'studentDashboard';
  label: string;
  desc: string;
  defaultTitle: string;
}> = [
  {
    key: 'publicWebsite',
    label: 'Public School Website',
    desc: 'All public pages (Home, About, Academics, Facilities, Gallery, Admissions, Contact)',
    defaultTitle: 'School Website Temporarily Unavailable',
  },
  {
    key: 'mobileApp',
    label: 'Android Mobile App',
    desc: 'Entire Lotus Convent School Android App (all roles, login & offline views)',
    defaultTitle: 'Mobile App Temporarily Suspended',
  },
  {
    key: 'erpLogin',
    label: 'ERP & App Login Gate',
    desc: 'Blocks new sign-ins across Website /login and Mobile App',
    defaultTitle: 'Portal Login Temporarily Disabled',
  },
  {
    key: 'adminDashboard',
    label: 'Admin / Principal Dashboard',
    desc: 'Web Admin ERP (/admin), Mobile Admin Portal & /api/admin/* APIs',
    defaultTitle: 'Admin Dashboard Closed',
  },
  {
    key: 'directorDashboard',
    label: 'Director Desk Portal',
    desc: 'Web Director Desk (/director), Mobile Director Portal & /api/director/* APIs',
    defaultTitle: 'Director Desk Closed',
  },
  {
    key: 'teacherDashboard',
    label: 'Teacher Dashboard',
    desc: 'Web Teacher ERP (/teacher), Mobile Teacher Portal & /api/teacher/* APIs',
    defaultTitle: 'Teacher Dashboard Closed',
  },
  {
    key: 'studentDashboard',
    label: 'Student / Parent Portal',
    desc: 'Mobile Student App Portal, Web /student & /api/student/* APIs',
    defaultTitle: 'Student & Parent Portal Closed',
  },
];

const PAGE_META: Array<{ key: PageControlKey; label: string; route: string }> = [
  { key: 'home', label: 'Home Page', route: '/' },
  { key: 'about', label: 'About & Principal Desk', route: '/about' },
  { key: 'academics', label: 'Academics & Fee Structure', route: '/academics' },
  { key: 'facilities', label: 'Campus Facilities', route: '/facilities' },
  { key: 'gallery', label: 'Photo Gallery', route: '/gallery' },
  { key: 'admissions', label: 'Online Admissions Page', route: '/admissions' },
  { key: 'contact', label: 'Contact & Map Page', route: '/contact' },
];

const MODULE_META: Array<{ key: ModuleControlKey; label: string; desc: string }> = [
  { key: 'studentsDirectory', label: 'Student Directory & Profiles', desc: 'Student list, add/edit student & profile views' },
  { key: 'teachersDirectory', label: 'Teachers & Staff Directory', desc: 'Faculty directory & management' },
  { key: 'attendance', label: 'Attendance System', desc: 'Mark attendance, monitor & student attendance views' },
  { key: 'fees', label: 'Fee Management & Receipts', desc: 'Fee structures, collection ledger & printable receipts' },
  { key: 'homework', label: 'Homework & Assignments', desc: 'Post homework & student homework feed' },
  { key: 'results', label: 'Exam Marks & Report Cards', desc: 'Marks entry & official progress report cards' },
  { key: 'behaviour', label: 'Behaviour & Conduct Reports', desc: 'Discipline assessments & term conduct reports' },
  { key: 'noticesAndCms', label: 'Notices, Gallery & Website CMS', desc: 'Publish/delete circulars & campus gallery uploads' },
  { key: 'admissionsCrm', label: 'Admission Enquiries & CRM', desc: 'Online admission enquiry submission & leads CRM' },
];

export function SystemControlPage() {
  const { applyUpdatedControl } = useSystemControl();

  const [token, setToken] = useState<string | null>(() => sessionStorage.getItem(TOKEN_STORAGE_KEY));
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [authError, setAuthError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [config, setConfig] = useState<SystemControlConfig | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'master' | 'portals' | 'pages' | 'modules' | 'security'>('master');
  const [expandedRule, setExpandedRule] = useState<string | null>(null);

  // Change control key state
  const [currentKey, setCurrentKey] = useState('');
  const [newKey, setNewKey] = useState('');
  const [confirmKey, setConfirmKey] = useState('');
  const [updatingKey, setUpdatingKey] = useState(false);

  const loadConfig = useCallback(async (activeToken: string) => {
    setLoading(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ config: SystemControlConfig }>('/system-control', {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      setConfig(res.config);
      applyUpdatedControl(res.config);
      setDirty(false);
    } catch (err) {
      if ((err as { status?: number })?.status === 401) {
        sessionStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken(null);
      }
      setAuthError(err instanceof Error ? err.message : 'Failed to load control settings.');
    } finally {
      setLoading(false);
    }
  }, [applyUpdatedControl]);

  useEffect(() => {
    if (token) {
      loadConfig(token);
    }
  }, [token, loadConfig]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setLoggingIn(true);
    try {
      const res = await apiRequest<{ token: string; config: SystemControlConfig }>('/system-control/login', {
        method: 'POST',
        body: JSON.stringify({ passcode }),
      });
      sessionStorage.setItem(TOKEN_STORAGE_KEY, res.token);
      setToken(res.token);
      setConfig(res.config);
      applyUpdatedControl(res.config);
      setPasscode('');
      setDirty(false);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Invalid Master Control Key.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleSignOut = () => {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setConfig(null);
    setDirty(false);
  };

  const updateConfig = (updater: (prev: SystemControlConfig) => SystemControlConfig) => {
    setConfig((prev) => (prev ? updater(prev) : prev));
    setDirty(true);
    setFeedback(null);
  };

  const handleSaveChanges = async (overrideConfig?: SystemControlConfig) => {
    if (!token) return;
    const payload = overrideConfig || config;
    if (!payload) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ message: string; config: SystemControlConfig }>('/system-control', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      setConfig(res.config);
      applyUpdatedControl(res.config);
      setDirty(false);
      setFeedback({ type: 'success', text: res.message || 'Control settings saved & applied live.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save system control changes.',
      });
    } finally {
      setSaving(false);
    }
  };

  const applyPaymentHoldPreset = async () => {
    if (!config) return;
    const next: SystemControlConfig = {
      ...config,
      globalSuspended: true,
      globalTitle: 'Service Suspended — Pending Payment',
      globalMessage:
        'Access to Lotus Convent School Website, ERP Dashboards, and Mobile App has been temporarily suspended due to pending billing/subscription settlement. Please contact the software administrator to restore access immediately.',
    };
    setConfig(next);
    await handleSaveChanges(next);
  };

  const restoreAllServices = async () => {
    if (!config) return;
    const enableRule = (r: ServiceRule): ServiceRule => ({ ...r, enabled: true });
    const pages = { ...config.pages };
    for (const p of PAGE_META) pages[p.key] = enableRule(pages[p.key]);
    const modules = { ...config.modules };
    for (const m of MODULE_META) modules[m.key] = enableRule(modules[m.key]);

    const next: SystemControlConfig = {
      ...config,
      globalSuspended: false,
      publicWebsite: enableRule(config.publicWebsite),
      mobileApp: enableRule(config.mobileApp),
      erpLogin: enableRule(config.erpLogin),
      adminDashboard: enableRule(config.adminDashboard),
      directorDashboard: enableRule(config.directorDashboard || { enabled: true, title: '', message: '' }),
      teacherDashboard: enableRule(config.teacherDashboard),
      studentDashboard: enableRule(config.studentDashboard),
      pages,
      modules,
    };
    setConfig(next);
    await handleSaveChanges(next);
  };

  const handleUpdatePasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    if (newKey.trim().length < 6) {
      setFeedback({ type: 'error', text: 'New Control Key must be at least 6 characters.' });
      return;
    }
    if (newKey !== confirmKey) {
      setFeedback({ type: 'error', text: 'New key and confirm key do not match.' });
      return;
    }
    setUpdatingKey(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ message: string }>('/system-control/passcode', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ currentPasscode: currentKey, newPasscode: newKey.trim() }),
      });
      setCurrentKey('');
      setNewKey('');
      setConfirmKey('');
      setFeedback({ type: 'success', text: res.message });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update control key.',
      });
    } finally {
      setUpdatingKey(false);
    }
  };

  const disabledSummary = useMemo(() => {
    if (!config) return { count: 0, global: false };
    let count = 0;
    for (const item of CHANNEL_AND_PORTAL_META) {
      if (!config[item.key]?.enabled) count += 1;
    }
    for (const p of PAGE_META) {
      if (!config.pages?.[p.key]?.enabled) count += 1;
    }
    for (const m of MODULE_META) {
      if (!config.modules?.[m.key]?.enabled) count += 1;
    }
    return { count, global: config.globalSuspended };
  }, [config]);

  if (!token) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#081230] via-[#0F2152] to-[#172554] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E3A8A] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Website
            </Link>
            <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-[#E11D48] text-[11px] font-extrabold border border-rose-200">
              Developer Access Only
            </span>
          </div>

          <div className="text-center space-y-2">
            <div className="flex justify-center">
              <SchoolLogo size="sm" />
            </div>
            <h1 className="text-xl font-extrabold text-[#0F2152] pt-2">
              Service & License Control Console
            </h1>
            <p className="text-xs text-slate-500">
              Control Website Pages, Admin/Teacher/Student Dashboards, Modules & Android App status with custom notices.
            </p>
          </div>

          {authError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
              {authError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">
                Developer Master Control Key *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPasscode ? 'text' : 'password'}
                  required
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Enter master control key"
                  className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                />
                <button
                  type="button"
                  onClick={() => setShowPasscode((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3 rounded-xl bg-[#0F2152] hover:bg-[#1E3A8A] text-white font-bold text-sm shadow-md transition-colors disabled:opacity-60"
            >
              {loggingIn ? 'Verifying Key...' : 'Unlock Control Console'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F1F5F9]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#0F2152] text-white border-b border-amber-400/25 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F59E0B] text-[#0F2152] flex items-center justify-center shrink-0">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold">
                  Platform & License Control Console
                </h1>
                {disabledSummary.global ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#E11D48] text-white text-[11px] font-extrabold">
                    GLOBAL LOCKDOWN
                  </span>
                ) : disabledSummary.count > 0 ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-[#0F2152] text-[11px] font-extrabold">
                    {disabledSummary.count} RESTRICTED
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500 text-white text-[11px] font-extrabold">
                    ALL LIVE
                  </span>
                )}
              </div>
              <p className="text-xs text-blue-200">
                Lotus Convent School • Website, Admin ERP, Teacher ERP, Student Portal & Android App
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {dirty && (
              <span className="px-2.5 py-1 rounded-lg bg-amber-400/20 border border-amber-300/40 text-amber-200 text-xs font-bold">
                Unsaved Changes
              </span>
            )}
            <button
              type="button"
              disabled={saving || !config}
              onClick={() => handleSaveChanges()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F59E0B] hover:bg-amber-400 text-[#0F2152] text-xs sm:text-sm font-extrabold shadow-sm disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Applying...' : 'Save & Apply Live'}</span>
            </button>
            <button
              type="button"
              onClick={() => token && loadConfig(token)}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
              title="Reload live config"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 text-xs font-bold"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Exit</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {feedback && (
          <div
            className={`rounded-2xl border px-4 py-3 text-sm font-semibold flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Quick 1-Click Actions + Nav Pills */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'master', label: 'Master Switch & Preview', icon: <Power className="w-4 h-4" /> },
              { id: 'portals', label: 'Dashboards & App (6)', icon: <Smartphone className="w-4 h-4" /> },
              { id: 'pages', label: 'Website Pages (7)', icon: <Globe className="w-4 h-4" /> },
              { id: 'modules', label: 'ERP Modules (9)', icon: <Layers className="w-4 h-4" /> },
              { id: 'security', label: 'Control Key Security', icon: <KeyRound className="w-4 h-4" /> },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                  activeTab === tab.id
                    ? 'bg-[#1E3A8A] text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={saving || !config}
              onClick={applyPaymentHoldPreset}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-[#E11D48] text-xs font-extrabold"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>1-Click Payment Hold (Lock All)</span>
            </button>
            <button
              type="button"
              disabled={saving || !config}
              onClick={restoreAllServices}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-extrabold"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Restore All Active</span>
            </button>
          </div>
        </div>

        {!config ? (
          <ErpCardGridSkeleton cards={6} cols={2} />
        ) : activeTab === 'master' ? (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-lg font-extrabold text-[#1E3A8A]">
                    Global Master Kill-Switch
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    When turned OFF (Suspended), EVERY website page, Admin ERP, Teacher ERP, Student Portal, and Android App immediately locks with your custom message below.
                  </p>
                </div>
                <ToggleButton
                  active={!config.globalSuspended}
                  onLabel="SYSTEM LIVE"
                  offLabel="SUSPENDED"
                  onToggle={() =>
                    updateConfig((prev) => ({
                      ...prev,
                      globalSuspended: !prev.globalSuspended,
                    }))
                  }
                />
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Default / Global Custom Error Title
                  </label>
                  <input
                    type="text"
                    value={config.globalTitle}
                    onChange={(e) =>
                      updateConfig((prev) => ({ ...prev, globalTitle: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Default / Global Custom Error Message
                  </label>
                  <textarea
                    rows={4}
                    value={config.globalMessage}
                    onChange={(e) =>
                      updateConfig((prev) => ({ ...prev, globalMessage: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateConfig((prev) => ({
                          ...prev,
                          globalTitle: 'Service Suspended — Pending Payment',
                          globalMessage:
                            'Access to Lotus Convent School Website, ERP Dashboards, and Mobile App has been temporarily suspended due to pending billing settlement. Please contact the developer/administrator to restore service.',
                        }))
                      }
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-700"
                    >
                      Use Payment Hold Template
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateConfig((prev) => ({
                          ...prev,
                          globalTitle: 'Scheduled System Maintenance',
                          globalMessage:
                            'Lotus Convent School ERP & App are undergoing scheduled maintenance. Services will resume shortly. Thank you for your patience.',
                        }))
                      }
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-700"
                    >
                      Use Maintenance Template
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Developer / Billing Support Contact (Displayed on Locked Screens)
                  </label>
                  <input
                    type="text"
                    value={config.supportContact}
                    onChange={(e) =>
                      updateConfig((prev) => ({ ...prev, supportContact: e.target.value }))
                    }
                    placeholder="e.g., Contact Developer: +91 9XXXXXXXXX / support@yourdomain.in"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Live Visual Preview */}
            <div className="lg:col-span-5 space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500 px-1 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-[#D97706]" />
                Live Lock Screen Preview
              </div>
              <ServiceUnavailableView
                compact
                block={{
                  scope: config.globalSuspended ? 'global' : 'preview',
                  title: config.globalTitle,
                  message: config.globalMessage,
                  supportContact: config.supportContact,
                }}
              />
            </div>
          </div>
        ) : activeTab === 'portals' ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div>
              <h2 className="text-lg font-extrabold text-[#1E3A8A]">
                Channels, Dashboards & Mobile App Controls
              </h2>
              <p className="text-xs text-slate-500">
                Independently close Website, Android App, Login, Admin Dashboard, Teacher Dashboard, or Student Portal with custom error messages.
              </p>
            </div>
            <div className="space-y-3">
              {CHANNEL_AND_PORTAL_META.map((item) => (
                <RuleControlRow
                  key={item.key}
                  id={`portal-${item.key}`}
                  label={item.label}
                  description={item.desc}
                  rule={config[item.key]}
                  fallbackTitle={item.defaultTitle}
                  expanded={expandedRule === `portal-${item.key}`}
                  onToggleExpand={() =>
                    setExpandedRule((e) => (e === `portal-${item.key}` ? null : `portal-${item.key}`))
                  }
                  onChange={(nextRule) =>
                    updateConfig((prev) => ({ ...prev, [item.key]: nextRule }))
                  }
                />
              ))}
            </div>
          </div>
        ) : activeTab === 'pages' ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div>
              <h2 className="text-lg font-extrabold text-[#1E3A8A]">
                Individual Website Page Controls
              </h2>
              <p className="text-xs text-slate-500">
                Close any specific public page individually while keeping the rest of the website live.
              </p>
            </div>
            <div className="space-y-3">
              {PAGE_META.map((p) => (
                <RuleControlRow
                  key={p.key}
                  id={`page-${p.key}`}
                  label={p.label}
                  description={`Route: ${p.route}`}
                  rule={config.pages[p.key]}
                  fallbackTitle={`${p.label} Temporarily Closed`}
                  expanded={expandedRule === `page-${p.key}`}
                  onToggleExpand={() =>
                    setExpandedRule((e) => (e === `page-${p.key}` ? null : `page-${p.key}`))
                  }
                  onChange={(nextRule) =>
                    updateConfig((prev) => ({
                      ...prev,
                      pages: { ...prev.pages, [p.key]: nextRule },
                    }))
                  }
                />
              ))}
            </div>
          </div>
        ) : activeTab === 'modules' ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div>
              <h2 className="text-lg font-extrabold text-[#1E3A8A]">
                Individual ERP & Mobile App Feature Modules
              </h2>
              <p className="text-xs text-slate-500">
                Disable individual services (like Fee Collection, Attendance, Exam Results, Behaviour, or Admissions CRM) across Web ERP, Mobile App, and Backend APIs.
              </p>
            </div>
            <div className="space-y-3">
              {MODULE_META.map((m) => (
                <RuleControlRow
                  key={m.key}
                  id={`mod-${m.key}`}
                  label={m.label}
                  description={m.desc}
                  rule={config.modules[m.key]}
                  fallbackTitle={`${m.label} Unavailable`}
                  expanded={expandedRule === `mod-${m.key}`}
                  onToggleExpand={() =>
                    setExpandedRule((e) => (e === `mod-${m.key}` ? null : `mod-${m.key}`))
                  }
                  onChange={(nextRule) =>
                    updateConfig((prev) => ({
                      ...prev,
                      modules: { ...prev.modules, [m.key]: nextRule },
                    }))
                  }
                />
              ))}
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleUpdatePasscode}
            className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm max-w-xl space-y-4"
          >
            <div>
              <h2 className="text-lg font-extrabold text-[#1E3A8A] flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-[#F59E0B]" />
                <span>Update Developer Master Control Key</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Change the secret key used to unlock `/system-control`. Keep this private — never share it with clients.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Current Control Key *</label>
              <input
                type="password"
                required
                value={currentKey}
                onChange={(e) => setCurrentKey(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">New Control Key (min 6 chars) *</label>
              <input
                type="password"
                required
                value={newKey}
                onChange={(e) => setNewKey(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Confirm New Control Key *</label>
              <input
                type="password"
                required
                value={confirmKey}
                onChange={(e) => setConfirmKey(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={updatingKey}
              className="px-5 py-2.5 rounded-xl bg-[#0F2152] hover:bg-[#1E3A8A] text-white text-sm font-bold disabled:opacity-60"
            >
              {updatingKey ? 'Updating Key...' : 'Update Control Key'}
            </button>
          </form>
        )}
      </main>
      <SlowNetworkPopup />
    </div>
  );
}

function ToggleButton({
  active,
  onLabel = 'ACTIVE',
  offLabel = 'CLOSED',
  onToggle,
}: {
  active: boolean;
  onLabel?: string;
  offLabel?: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-extrabold border transition-all ${
        active
          ? 'bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100'
          : 'bg-rose-50 border-rose-300 text-[#E11D48] hover:bg-rose-100'
      }`}
    >
      <span
        className={`w-2.5 h-2.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-[#E11D48]'}`}
      />
      <span>{active ? onLabel : offLabel}</span>
    </button>
  );
}

function RuleControlRow({
  label,
  description,
  rule,
  fallbackTitle,
  expanded,
  onToggleExpand,
  onChange,
}: {
  id: string;
  label: string;
  description: string;
  rule: ServiceRule;
  fallbackTitle: string;
  expanded: boolean;
  onToggleExpand: () => void;
  onChange: (next: ServiceRule) => void;
}) {
  const safeRule = rule || { enabled: true, title: '', message: '' };
  const hasCustomText = Boolean(safeRule.title?.trim() || safeRule.message?.trim());

  return (
    <div
      className={`rounded-2xl border p-4 transition-colors ${
        safeRule.enabled ? 'border-slate-200 bg-slate-50/50' : 'border-rose-200 bg-rose-50/40'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-extrabold text-slate-900">{label}</h3>
            {hasCustomText && (
              <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold">
                Custom Error Set
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">{description}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleExpand}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
          >
            <span>Error Text</span>
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          <ToggleButton
            active={safeRule.enabled}
            onToggle={() => onChange({ ...safeRule, enabled: !safeRule.enabled })}
          />
        </div>
      </div>

      {expanded && (
        <div className="mt-4 pt-4 border-t border-slate-200/80 grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Custom Error Title (Blank = &quot;{fallbackTitle}&quot;)
            </label>
            <input
              type="text"
              value={safeRule.title}
              onChange={(e) => onChange({ ...safeRule, title: e.target.value })}
              placeholder={fallbackTitle}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Custom Error Message (Blank = Global Message)
            </label>
            <input
              type="text"
              value={safeRule.message}
              onChange={(e) => onChange({ ...safeRule, message: e.target.value })}
              placeholder="Type your custom notice/reason here..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm"
            />
          </div>
        </div>
      )}
    </div>
  );
}
