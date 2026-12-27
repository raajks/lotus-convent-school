import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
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
  getPortalBlock: (portal: 'student' | 'login') => ServiceBlockInfo | null;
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
  const lastJsonRef = useRef<string>('');

  const refreshControl = useCallback(async () => {
    try {
      const res = await systemApi.getStatus();
      const serialized = JSON.stringify(res);
      if (serialized !== lastJsonRef.current) {
        lastJsonRef.current = serialized;
        setControl(res);
      }
    } catch {
      // Fail open on transient network issue
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = AppState.currentState === 'active';
    void refreshControl();
    setSystemRefreshListener(() => {
      void refreshControl();
    });

    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      active = state === 'active';
      if (active) {
        void refreshControl();
      }
    });

    const timer = setInterval(() => {
      if (active) {
        void refreshControl();
      }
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
    (portal: 'student' | 'login'): ServiceBlockInfo | null => {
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

  const value = useMemo(
    () => ({
      control,
      loading,
      refreshControl,
      getAppGlobalBlock,
      getPortalBlock,
      getModuleBlock,
    }),
    [control, getAppGlobalBlock, getModuleBlock, getPortalBlock, loading, refreshControl]
  );

  return (
    <SystemControlContext.Provider value={value}>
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
