import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { setSystemRefreshListener, systemApi } from '@/services/api';
import type {
  ModuleControlKey,
  ServiceBlockInfo,
  ServiceRule,
  SystemControlConfig,
} from '@/types';

interface SystemControlContextValue {
  control: SystemControlConfig | null;
  loading: boolean;
  refreshControl: () => Promise<void>;
  getAppGlobalBlock: () => ServiceBlockInfo | null;
  getPortalBlock: (portal: 'admin' | 'director' | 'teacher' | 'student' | 'login') => ServiceBlockInfo | null;
  getModuleBlock: (moduleKey: ModuleControlKey) => ServiceBlockInfo | null;
}

const SystemControlContext = createContext<SystemControlContextValue | null>(null);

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
      const res = await systemApi.getStatus();
      setControl(res);
    } catch {
      // Fail open on transient network issue
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshControl();
    setSystemRefreshListener(() => {
      void refreshControl();
    });

    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') {
        void refreshControl();
      }
    });

    const timer = setInterval(() => {
      void refreshControl();
    }, 30000);

    return () => {
      setSystemRefreshListener(null);
      sub.remove();
      clearInterval(timer);
    };
  }, [refreshControl]);

  const getAppGlobalBlock = useCallback((): ServiceBlockInfo | null => {
    if (!control) return null;
    if (control.globalSuspended) {
      return makeBlock(control, 'global', undefined, control.globalTitle);
    }
    if (!control.mobileApp?.enabled) {
      return makeBlock(
        control,
        'mobileApp',
        control.mobileApp,
        'Mobile App Temporarily Suspended'
      );
    }
    return null;
  }, [control]);

  const getPortalBlock = useCallback(
    (portal: 'admin' | 'director' | 'teacher' | 'student' | 'login'): ServiceBlockInfo | null => {
      const appBlock = getAppGlobalBlock();
      if (appBlock) return appBlock;
      if (!control) return null;

      if (portal === 'login' && !control.erpLogin?.enabled) {
        return makeBlock(
          control,
          'erpLogin',
          control.erpLogin,
          'App Login Temporarily Disabled'
        );
      }
      if (portal === 'admin' && !control.adminDashboard?.enabled) {
        return makeBlock(
          control,
          'adminDashboard',
          control.adminDashboard,
          'Admin Portal Closed'
        );
      }
      if (portal === 'director' && control.directorDashboard && !control.directorDashboard.enabled) {
        return makeBlock(
          control,
          'directorDashboard',
          control.directorDashboard,
          'Director Desk Temporarily Closed'
        );
      }
      if (portal === 'teacher' && !control.teacherDashboard?.enabled) {
        return makeBlock(
          control,
          'teacherDashboard',
          control.teacherDashboard,
          'Teacher Portal Closed'
        );
      }
      if (portal === 'student' && !control.studentDashboard?.enabled) {
        return makeBlock(
          control,
          'studentDashboard',
          control.studentDashboard,
          'Student & Parent Portal Closed'
        );
      }
      return null;
    },
    [control, getAppGlobalBlock]
  );

  const getModuleBlock = useCallback(
    (moduleKey: ModuleControlKey): ServiceBlockInfo | null => {
      const appBlock = getAppGlobalBlock();
      if (appBlock) return appBlock;
      if (!control) return null;

      const rule = control.modules?.[moduleKey];
      if (rule && !rule.enabled) {
        return makeBlock(control, `module:${moduleKey}`, rule, 'Module Temporarily Closed');
      }
      return null;
    },
    [control, getAppGlobalBlock]
  );

  return (
    <SystemControlContext.Provider
      value={{
        control,
        loading,
        refreshControl,
        getAppGlobalBlock,
        getPortalBlock,
        getModuleBlock,
      }}
    >
      {children}
    </SystemControlContext.Provider>
  );
}

export function useSystemControl(): SystemControlContextValue {
  const ctx = useContext(SystemControlContext);
  if (!ctx) {
    throw new Error('useSystemControl must be used inside SystemControlProvider');
  }
  return ctx;
}
