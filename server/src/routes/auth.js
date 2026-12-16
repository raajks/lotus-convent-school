import express from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Student from '../models/Student.js';
import Teacher from '../models/Teacher.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

function signToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

async function buildUserPayload(user) {
  const payload = {
    id: user._id,
    name: user.name,
    email: user.email,
    loginId: user.loginId || '',
    role: user.role,
    designation: user.designation || '',
  };

  if (user.role === 'student' && user.studentId) {
    payload.studentProfile = await Student.findById(user.studentId).lean();
  }
  if (user.role === 'teacher' && user.teacherId) {
    payload.teacherProfile = await Teacher.findById(user.teacherId).lean();
  }
  return payload;
}

/**
 * POST /api/auth/login
 * Accepts email OR loginId (Admission No. / Employee ID) + password.
 */
router.post('/login', async (req, res) => {
  try {
    const { identifier, email, password } = req.body;
    const rawLogin = (identifier || email || '').trim();

    if (!rawLogin || !password) {
      return res.status(400).json({ message: 'Please provide login ID/email and password.' });
    }

    const user = await User.findOne({
      $or: [
        { email: rawLogin.toLowerCase() },
        { loginId: new RegExp(`^${rawLogin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
      ],
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Invalid credentials. Please check and try again.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials. Please check and try again.' });
    }

    const clientPlatform = String(req.headers['x-client-platform'] || '').toLowerCase();
    if (clientPlatform === 'web' && user.role === 'student') {
      return res.status(403).json({
        message:
          'Student & Parent access is available only on the Lotus Convent School Android Mobile App. Website ERP is strictly for Admin and Teachers.',
      });
    }

    const token = signToken(user);
    const userPayload = await buildUserPayload(user);

    return res.json({ token, user: userPayload });
  } catch (error) {
    return res.status(500).json({ message: 'Login failed.', error: error.message });
  }
});

/**
 * GET /api/auth/me
 */
router.get('/me', authenticate, async (req, res) => {
  try {
    const clientPlatform = String(req.headers['x-client-platform'] || '').toLowerCase();
    if (clientPlatform === 'web' && req.user.role === 'student') {
      return res.status(403).json({
        message:
          'Student & Parent access is available only on the Lotus Convent School Android Mobile App.',
      });
    }
    const userPayload = await buildUserPayload(req.user);
    return res.json({ user: userPayload });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load profile.', error: error.message });
  }
});

export default router;
