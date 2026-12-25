import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import SystemControl from '../models/SystemControl.js';

const CACHE_TTL_MS = 4000;
let cachedControl = null;
let cachedAt = 0;

export const PAGE_KEYS = [
  'home',
  'about',
  'academics',
  'facilities',
  'gallery',
  'admissions',
  'contact',
];

export const MODULE_KEYS = [
  'studentsDirectory',
  'teachersDirectory',
  'attendance',
  'fees',
  'homework',
  'results',
  'behaviour',
  'noticesAndCms',
  'admissionsCrm',
];

export const PORTAL_KEYS = [
  'publicWebsite',
  'mobileApp',
  'erpLogin',
  'adminDashboard',
  'directorDashboard',
  'teacherDashboard',
  'studentDashboard',
];

function getDefaultInitialPasscode() {
  return process.env.SYSTEM_CONTROL_SECRET?.trim() || 'LotusDev@Master2026';
}

export function sanitizeRule(rule) {
  return {
    enabled: rule?.enabled !== false,
    title: rule?.title || '',
    message: rule?.message || '',
  };
}

export function sanitizeSystemControl(doc) {
  const pages = {};
  for (const k of PAGE_KEYS) {
    pages[k] = sanitizeRule(doc.pages?.[k]);
  }
  const modules = {};
  for (const k of MODULE_KEYS) {
    modules[k] = sanitizeRule(doc.modules?.[k]);
  }
  return {
    globalSuspended: Boolean(doc.globalSuspended),
    globalTitle: doc.globalTitle || 'Platform Service Temporarily Suspended',
    globalMessage:
      doc.globalMessage ||
      'Access to this school platform has been temporarily suspended by the system administrator.',
    supportContact: doc.supportContact || '',
    publicWebsite: sanitizeRule(doc.publicWebsite),
    mobileApp: sanitizeRule(doc.mobileApp),
    erpLogin: sanitizeRule(doc.erpLogin),
    adminDashboard: sanitizeRule(doc.adminDashboard),
    directorDashboard: sanitizeRule(doc.directorDashboard),
    teacherDashboard: sanitizeRule(doc.teacherDashboard),
    studentDashboard: sanitizeRule(doc.studentDashboard),
    pages,
    modules,
    customPasscodeSet: Boolean(doc.customPasscodeSet),
    updatedAt: doc.updatedAt || new Date().toISOString(),
  };
}

export function invalidateSystemControlCache(freshDoc = null) {
  if (freshDoc) {
    cachedControl = sanitizeSystemControl(freshDoc);
    cachedAt = Date.now();
  } else {
    cachedControl = null;
    cachedAt = 0;
  }
}

export async function getOrCreateSystemControlDoc() {
  let doc = await SystemControl.findOne({ key: 'primary' });
  if (!doc) {
    const initialPasscode = getDefaultInitialPasscode();
    const passcodeHash = await bcrypt.hash(initialPasscode, 10);
    doc = await SystemControl.create({
      key: 'primary',
      passcodeHash,
      customPasscodeSet: Boolean(process.env.SYSTEM_CONTROL_SECRET?.trim()),
    });
  } else if (!doc.passcodeHash) {
    doc.passcodeHash = await bcrypt.hash(getDefaultInitialPasscode(), 10);
    await doc.save();
  }
  return doc;
}

export async function getSystemControlConfig() {
  const now = Date.now();
  if (cachedControl && now - cachedAt < CACHE_TTL_MS) {
    return cachedControl;
  }
  const doc = await getOrCreateSystemControlDoc();
  cachedControl = sanitizeSystemControl(doc);
  cachedAt = now;
  return cachedControl;
}

export function buildBlockedPayload(control, scope, rule, fallbackTitle) {
  return {
    code: 'SERVICE_DISABLED',
    scope,
    title: rule?.title?.trim() || fallbackTitle || control.globalTitle,
    message: rule?.message?.trim() || control.globalMessage,
    supportContact: control.supportContact || '',
  };
}

export function checkPlatformLock(req, control) {
  if (control.globalSuspended) {
    return buildBlockedPayload(control, 'global', null, control.globalTitle);
  }
  const platform = String(req.headers['x-client-platform'] || '').toLowerCase();
  if (platform === 'mobile' && !control.mobileApp.enabled) {
    return buildBlockedPayload(
      control,
      'mobileApp',
      control.mobileApp,
      'Mobile App Temporarily Unavailable'
    );
  }
  return null;
}

export function getRoleDashboardRule(control, role) {
  if (role === 'admin') {
    return { scope: 'adminDashboard', rule: control.adminDashboard, fallbackTitle: 'Admin Dashboard Closed' };
  }
  if (role === 'director') {
    return { scope: 'directorDashboard', rule: control.directorDashboard, fallbackTitle: 'Director Desk Closed' };
  }
  if (role === 'teacher') {
    return { scope: 'teacherDashboard', rule: control.teacherDashboard, fallbackTitle: 'Teacher Dashboard Closed' };
  }
  return { scope: 'studentDashboard', rule: control.studentDashboard, fallbackTitle: 'Student Portal Closed' };
}

/**
 * Middleware verifying Developer / Platform Control Master JWT.
 */
export function authenticateSystemControl(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Developer Control key token required.' });
    }
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded?.scope !== 'system_control') {
      return res.status(403).json({ message: 'Invalid Developer Control access scope.' });
    }
    req.systemControlSession = decoded;
    return next();
  } catch {
    return res.status(401).json({ message: 'Developer Control session expired. Please sign in again.' });
  }
}

/**
 * Express middleware enforcing portal/module status on protected ERP endpoints.
 */
export function enforcePortalAndModule(portalType, resolveModuleKey) {
  return async (req, res, next) => {
    try {
      const control = await getSystemControlConfig();
      const platformBlock = checkPlatformLock(req, control);
      if (platformBlock) {
        return res.status(503).json(platformBlock);
      }

      const activeRole =
        (portalType === 'teacher' || portalType === 'director') && req.user?.role === 'admin'
          ? 'admin'
          : ['admin', 'director', 'teacher', 'student'].includes(portalType)
          ? portalType
          : req.user?.role;

      const dash = getRoleDashboardRule(control, activeRole);
      if (!dash.rule.enabled) {
        return res
          .status(503)
          .json(buildBlockedPayload(control, dash.scope, dash.rule, dash.fallbackTitle));
      }

      if (resolveModuleKey) {
        const modKey = resolveModuleKey(req);
        if (modKey && control.modules?.[modKey] && !control.modules[modKey].enabled) {
          return res
            .status(503)
            .json(
              buildBlockedPayload(
                control,
                `module:${modKey}`,
                control.modules[modKey],
                'Service Module Closed'
              )
            );
        }
      }

      return next();
    } catch (error) {
      return next(error);
    }
  };
}

/**
 * Express middleware enforcing public website channel, optional page key, and optional module key.
 */
export function enforcePublicWebsite(pageKey, moduleKey) {
  return async (req, res, next) => {
    try {
      const control = await getSystemControlConfig();
      const platformBlock = checkPlatformLock(req, control);
      if (platformBlock) {
        return res.status(503).json(platformBlock);
      }

      if (!control.publicWebsite.enabled) {
        return res
          .status(503)
          .json(
            buildBlockedPayload(
              control,
              'publicWebsite',
              control.publicWebsite,
              'School Website Temporarily Unavailable'
            )
          );
      }

      if (pageKey && control.pages?.[pageKey] && !control.pages[pageKey].enabled) {
        return res
          .status(503)
          .json(
            buildBlockedPayload(
              control,
              `page:${pageKey}`,
              control.pages[pageKey],
              'Page Temporarily Unavailable'
            )
          );
      }

      if (moduleKey && control.modules?.[moduleKey] && !control.modules[moduleKey].enabled) {
        return res
          .status(503)
          .json(
            buildBlockedPayload(
              control,
              `module:${moduleKey}`,
              control.modules[moduleKey],
              'Service Temporarily Unavailable'
            )
          );
      }

      return next();
    } catch (error) {
      return next(error);
    }
  };
}
