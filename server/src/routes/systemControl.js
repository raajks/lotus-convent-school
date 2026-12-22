import express from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import {
  MODULE_KEYS,
  PAGE_KEYS,
  PORTAL_KEYS,
  authenticateSystemControl,
  getOrCreateSystemControlDoc,
  getSystemControlConfig,
  invalidateSystemControlCache,
  sanitizeSystemControl,
} from '../middleware/systemControl.js';

const router = express.Router();

function signControlToken() {
  return jwt.sign({ scope: 'system_control' }, process.env.JWT_SECRET, {
    expiresIn: '12h',
  });
}

function applyRuleUpdate(target, incoming) {
  if (!incoming || typeof incoming !== 'object') return;
  if (incoming.enabled !== undefined) target.enabled = Boolean(incoming.enabled);
  if (incoming.title !== undefined) target.title = String(incoming.title).trim();
  if (incoming.message !== undefined) target.message = String(incoming.message).trim();
}

/**
 * Handler for public sanitized read-only endpoint GET /api/system/status.
 */
export async function handlePublicSystemStatus(_req, res) {
  try {
    const config = await getSystemControlConfig();
    return res.json(config);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to read platform status.', error: error.message });
  }
}

router.get('/status', handlePublicSystemStatus);

/**
 * POST /api/system-control/login
 * Authenticates Developer / Software Owner with the Master Control Key.
 */
router.post('/login', async (req, res) => {
  try {
    const { passcode } = req.body || {};
    const candidate = String(passcode || '').trim();
    if (!candidate) {
      return res.status(400).json({ message: 'Please enter the Developer Control Key.' });
    }

    const doc = await getOrCreateSystemControlDoc();
    const envSecret = process.env.SYSTEM_CONTROL_SECRET?.trim();

    let authorized = await doc.comparePasscode(candidate);
    if (!authorized && envSecret && candidate === envSecret) {
      authorized = true;
    }

    if (!authorized) {
      return res.status(401).json({ message: 'Invalid Developer Control Key.' });
    }

    const token = signControlToken();
    return res.json({
      token,
      config: sanitizeSystemControl(doc),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Control console login failed.', error: error.message });
  }
});

/**
 * GET /api/system-control
 * Authenticated read of full system switches and error messages.
 */
router.get('/', authenticateSystemControl, async (_req, res) => {
  try {
    const doc = await getOrCreateSystemControlDoc();
    return res.json({ config: sanitizeSystemControl(doc) });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load control settings.', error: error.message });
  }
});

/**
 * PUT /api/system-control
 * Updates global switch, dashboard switches, page switches, module switches, and custom error texts.
 */
router.put('/', authenticateSystemControl, async (req, res) => {
  try {
    const body = req.body || {};
    const doc = await getOrCreateSystemControlDoc();

    if (body.globalSuspended !== undefined) doc.globalSuspended = Boolean(body.globalSuspended);
    if (body.globalTitle !== undefined) {
      doc.globalTitle = String(body.globalTitle).trim() || 'Platform Service Temporarily Suspended';
    }
    if (body.globalMessage !== undefined) {
      doc.globalMessage =
        String(body.globalMessage).trim() ||
        'Access to this school platform has been temporarily suspended by the system administrator.';
    }
    if (body.supportContact !== undefined) {
      doc.supportContact = String(body.supportContact).trim();
    }

    for (const key of PORTAL_KEYS) {
      if (body[key] !== undefined) {
        if (!doc[key]) doc[key] = { enabled: true, title: '', message: '' };
        applyRuleUpdate(doc[key], body[key]);
      }
    }

    if (body.pages && typeof body.pages === 'object') {
      if (!doc.pages) doc.pages = {};
      for (const pageKey of PAGE_KEYS) {
        if (body.pages[pageKey] !== undefined) {
          if (!doc.pages[pageKey]) doc.pages[pageKey] = { enabled: true, title: '', message: '' };
          applyRuleUpdate(doc.pages[pageKey], body.pages[pageKey]);
        }
      }
    }

    if (body.modules && typeof body.modules === 'object') {
      if (!doc.modules) doc.modules = {};
      for (const modKey of MODULE_KEYS) {
        if (body.modules[modKey] !== undefined) {
          if (!doc.modules[modKey]) doc.modules[modKey] = { enabled: true, title: '', message: '' };
          applyRuleUpdate(doc.modules[modKey], body.modules[modKey]);
        }
      }
    }

    await doc.save();
    invalidateSystemControlCache(doc);

    return res.json({
      message: 'Service controls & custom error messages applied live.',
      config: sanitizeSystemControl(doc),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update system controls.', error: error.message });
  }
});

/**
 * PUT /api/system-control/passcode
 * Allows developer to update the Master Control Key inside the console.
 */
router.put('/passcode', authenticateSystemControl, async (req, res) => {
  try {
    const { currentPasscode, newPasscode } = req.body || {};
    if (!currentPasscode || !newPasscode) {
      return res.status(400).json({ message: 'Current key and new key are required.' });
    }
    if (String(newPasscode).trim().length < 6) {
      return res.status(400).json({ message: 'New Control Key must be at least 6 characters.' });
    }

    const doc = await getOrCreateSystemControlDoc();
    const envSecret = process.env.SYSTEM_CONTROL_SECRET?.trim();
    let valid = await doc.comparePasscode(String(currentPasscode).trim());
    if (!valid && envSecret && String(currentPasscode).trim() === envSecret) {
      valid = true;
    }
    if (!valid) {
      return res.status(400).json({ message: 'Current Control Key is incorrect.' });
    }

    doc.passcodeHash = await bcrypt.hash(String(newPasscode).trim(), 10);
    doc.customPasscodeSet = true;
    await doc.save();
    invalidateSystemControlCache(doc);

    return res.json({ message: 'Developer Control Key updated securely.' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update control key.', error: error.message });
  }
});

export default router;
