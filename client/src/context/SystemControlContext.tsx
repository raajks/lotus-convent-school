import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import {
  ModuleControlKey,
  PageControlKey,
  ServiceBlockInfo,
  ServiceRule,
  SystemControlConfig,
} from '../types';

interface SystemControlContextValue {
  control: SystemControlConfig | null;
  loading: boolean;
  refreshControl: () => Promise<void>;
  applyUpdatedControl: (next: SystemControlConfig) => void;
  getPublicPageBlock: (pathname: string) => ServiceBlockInfo | null;
  getPortalBlock: (portal: 'admin' | 'director' | 'teacher' | 'student' | 'login') => ServiceBlockInfo | null;
  getModuleBlock: (moduleKey: ModuleControlKey) => ServiceBlockInfo | null;
}

const SystemControlContext = createContext<SystemControlContextValue | undefined>(undefined);

const PATH_TO_PAGE_KEY: Record<string, PageControlKey> = {
  '/': 'home',
  '/about': 'about',
  '/academics': 'academics',
  '/facilities': 'facilities',
  '/gallery': 'gallery',
  '/admissions': 'admissions',
  '/contact': 'contact',
};

function makeBlock(
  control: SystemControlConfig,
  scope: string,
  rule: ServiceRule | undefined,
  fallbackTitle: string
): ServiceBlockInfo {
  return {
    scope,
    title: rule?.title?.trim() || fallbackTitle || control.globalTitle,
    message: rule?.message?.trim() || control.globalMessage,
    supportContact: control.supportContact,
  };
}

export function SystemControlProvider({ children }: { children: React.ReactNode }) {
  const [control, setControl] = useState<SystemControlConfig | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshControl = useCallback(async () => {
    try {
      const data = await apiRequest<SystemControlConfig>('/system/status', { silent: true });
      setControl(data);
    } catch {
      // Fail open on transient network issue unless server explicitly returns 503
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshControl();
    const onFocus = () => refreshControl();
    const onRefreshSignal = () => refreshControl();
    window.addEventListener('focus', onFocus);
    window.addEventListener('lcs-system-status-refresh', onRefreshSignal);

    const timer = window.setInterval(refreshControl, 30000);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('lcs-system-status-refresh', onRefreshSignal);
      window.clearInterval(timer);
    };
  }, [refreshControl]);

  const applyUpdatedControl = useCallback((next: SystemControlConfig) => {
    setControl(next);
  }, []);

  const getPublicPageBlock = useCallback(
    (pathname: string): ServiceBlockInfo | null => {
      if (!control) return null;
      if (control.globalSuspended) {
        return makeBlock(control, 'global', undefined, control.globalTitle);
      }
      if (!control.publicWebsite?.enabled) {
        return makeBlock(
          control,
          'publicWebsite',
          control.publicWebsite,
          'School Website Temporarily Unavailable'
        );
      }
      const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
      const pageKey = PATH_TO_PAGE_KEY[cleanPath];
      if (pageKey && control.pages?.[pageKey] && !control.pages[pageKey].enabled) {
        return makeBlock(
          control,
          `page:${pageKey}`,
          control.pages[pageKey],
          'This Page Is Temporarily Closed'
        );
      }
      return null;
    },
    [control]
  );

  const getPortalBlock = useCallback(
    (portal: 'admin' | 'director' | 'teacher' | 'student' | 'login'): ServiceBlockInfo | null => {
      if (!control) return null;
      if (control.globalSuspended) {
        return makeBlock(control, 'global', undefined, control.globalTitle);
      }
      if (portal === 'login' && !control.erpLogin?.enabled) {
        return makeBlock(
          control,
          'erpLogin',
          control.erpLogin,
          'Portal Login Temporarily Disabled'
        );
      }
      if (portal === 'admin' && !control.adminDashboard?.enabled) {
        return makeBlock(
          control,
          'adminDashboard',
          control.adminDashboard,
          'Admin / Principal Dashboard Closed'
        );
      }
      if (portal === 'director' && control.directorDashboard && !control.directorDashboard.enabled) {
        return makeBlock(
          control,
          'directorDashboard',
          control.directorDashboard,
          'Director Desk Closed'
        );
      }
      if (portal === 'teacher' && !control.teacherDashboard?.enabled) {
        return makeBlock(
          control,
          'teacherDashboard',
          control.teacherDashboard,
          'Teacher Dashboard Closed'
        );
      }
      if (portal === 'student' && !control.studentDashboard?.enabled) {
        return makeBlock(
          control,
          'studentDashboard',
          control.studentDashboard,
          'Student / Parent Portal Closed'
        );
      }
      return null;
    },
    [control]
  );

  const getModuleBlock = useCallback(
    (moduleKey: ModuleControlKey): ServiceBlockInfo | null => {
      if (!control) return null;
      if (control.globalSuspended) {
        return makeBlock(control, 'global', undefined, control.globalTitle);
      }
      const modRule = control.modules?.[moduleKey];
      if (modRule && !modRule.enabled) {
        return makeBlock(control, `module:${moduleKey}`, modRule, 'Module Temporarily Closed');
      }
      return null;
    },
    [control]
  );

  return (
    <SystemControlContext.Provider
      value={{
        control,
        loading,
        refreshControl,
        applyUpdatedControl,
        getPublicPageBlock,
        getPortalBlock,
        getModuleBlock,
      }}
    >
      {children}
    </SystemControlContext.Provider>
  );
}

export function useSystemControl() {
  const ctx = useContext(SystemControlContext);
  if (!ctx) throw new Error('useSystemControl must be used inside SystemControlProvider');
  return ctx;
}
