import express from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Student from '../models/Student.js';
import Teacher from '../models/Teacher.js';
import { authenticate } from '../middleware/auth.js';
import {
  buildBlockedPayload,
  checkPlatformLock,
  getRoleDashboardRule,
  getSystemControlConfig,
} from '../middleware/systemControl.js';

const router = express.Router();

function signToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseCommaList(val) {
  if (Array.isArray(val)) {
    return val.map((item) => String(item).trim()).filter(Boolean);
  }
  return String(val || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

async function resolveStudentForUser(user) {
  if (user.studentId) {
    const byId = await Student.findById(user.studentId);
    if (byId) return byId;
  }
  if (user.loginId) {
    return Student.findOne({ admissionNo: user.loginId });
  }
  return null;
}

async function resolveTeacherForUser(user) {
  if (user.teacherId) {
    const byId = await Teacher.findById(user.teacherId);
    if (byId) return byId;
  }
  if (user.loginId) {
    const byEmp = await Teacher.findOne({ employeeId: user.loginId });
    if (byEmp) return byEmp;
  }
  return Teacher.findOne({ email: user.email });
}

export async function buildUserPayload(user) {
  const payload = {
    id: user._id,
    name: user.name,
    email: user.email,
    loginId: user.loginId || '',
    role: user.role,
    designation: user.designation || '',
    phone: user.phone || '',
    address: user.address || '',
  };

  if (user.role === 'student') {
    const st = await resolveStudentForUser(user);
    if (st) payload.studentProfile = st.toObject();
  }
  if (user.role === 'teacher') {
    const tr = await resolveTeacherForUser(user);
    if (tr) payload.teacherProfile = tr.toObject();
  }
  return payload;
}

function isBlockedStudentWebClient(req) {
  return String(req.headers['x-client-platform'] || '').toLowerCase() === 'web';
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

    const control = await getSystemControlConfig();
    const platformBlock = checkPlatformLock(req, control);
    if (platformBlock) {
      return res.status(503).json(platformBlock);
    }
    if (!control.erpLogin.enabled) {
      return res
        .status(503)
        .json(
          buildBlockedPayload(
            control,
            'erpLogin',
            control.erpLogin,
            'Portal Login Temporarily Disabled'
          )
        );
    }

    const user = await User.findOne({
      $or: [
        { email: rawLogin.toLowerCase() },
        { loginId: new RegExp(`^${escapeRegex(rawLogin)}$`, 'i') },
      ],
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Invalid credentials. Please check and try again.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials. Please check and try again.' });
    }

    if (isBlockedStudentWebClient(req) && user.role === 'student') {
      return res.status(403).json({
        message:
          'Student & Parent access is available only on the Lotus Convent School Android Mobile App. Website ERP is strictly for Admin and Teachers.',
      });
    }

    const roleDash = getRoleDashboardRule(control, user.role);
    if (!roleDash.rule.enabled) {
      return res
        .status(503)
        .json(buildBlockedPayload(control, roleDash.scope, roleDash.rule, roleDash.fallbackTitle));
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
    if (isBlockedStudentWebClient(req) && req.user.role === 'student') {
      return res.status(403).json({
        message:
          'Student & Parent access is available only on the Lotus Convent School Android Mobile App.',
      });
    }
    const control = await getSystemControlConfig();
    const platformBlock = checkPlatformLock(req, control);
    if (platformBlock) {
      return res.status(503).json(platformBlock);
    }
    const roleDash = getRoleDashboardRule(control, req.user.role);
    if (!roleDash.rule.enabled) {
      return res
        .status(503)
        .json(buildBlockedPayload(control, roleDash.scope, roleDash.rule, roleDash.fallbackTitle));
    }
    const userPayload = await buildUserPayload(req.user);
    return res.json({ user: userPayload });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load profile.', error: error.message });
  }
});

/**
 * PUT /api/auth/profile
 * Allows any authenticated user (admin, teacher, student) to edit their own profile details.
 */
router.put('/profile', authenticate, async (req, res) => {
  try {
    if (isBlockedStudentWebClient(req) && req.user.role === 'student') {
      return res.status(403).json({
        message:
          'Student & Parent access is available only on the Lotus Convent School Android Mobile App.',
      });
    }

    const control = await getSystemControlConfig();
    const platformBlock = checkPlatformLock(req, control);
    if (platformBlock) {
      return res.status(503).json(platformBlock);
    }
    const roleDash = getRoleDashboardRule(control, req.user.role);
    if (!roleDash.rule.enabled) {
      return res
        .status(503)
        .json(buildBlockedPayload(control, roleDash.scope, roleDash.rule, roleDash.fallbackTitle));
    }

    const user = req.user;
    const body = req.body || {};

    // Check email uniqueness if email change is requested
    if (body.email !== undefined && String(body.email).trim()) {
      const nextEmail = String(body.email).trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
        return res.status(400).json({ message: 'Please enter a valid email address.' });
      }
      if (nextEmail !== user.email) {
        const emailOwner = await User.findOne({ email: nextEmail, _id: { $ne: user._id } });
        if (emailOwner) {
          return res.status(409).json({ message: 'This email is already registered with another account.' });
        }
        user.email = nextEmail;
      }
    }

    if (user.role === 'admin') {
      if (body.name !== undefined && String(body.name).trim()) {
        user.name = String(body.name).trim();
      }
      if (body.loginId !== undefined && String(body.loginId).trim()) {
        const nextLoginId = String(body.loginId).trim();
        const idOwner = await User.findOne({
          loginId: new RegExp(`^${escapeRegex(nextLoginId)}$`, 'i'),
          _id: { $ne: user._id },
        });
        if (idOwner) {
          return res.status(409).json({ message: 'This Login ID is already in use.' });
        }
        user.loginId = nextLoginId;
      }
      if (body.designation !== undefined) user.designation = String(body.designation).trim();
      if (body.phone !== undefined) user.phone = String(body.phone).trim();
      if (body.address !== undefined) user.address = String(body.address).trim();
      await user.save();
    } else if (user.role === 'teacher') {
      const teacher = await resolveTeacherForUser(user);
      if (!teacher) {
        return res.status(404).json({ message: 'Linked teacher profile was not found.' });
      }

      const nextEmail = user.email;
      const emailTakenInTeachers = await Teacher.findOne({
        email: nextEmail,
        _id: { $ne: teacher._id },
      });
      if (emailTakenInTeachers) {
        return res.status(409).json({ message: 'This email already belongs to another faculty record.' });
      }

      if (body.name !== undefined && String(body.name).trim()) {
        teacher.name = String(body.name).trim();
        user.name = teacher.name;
      }
      teacher.email = nextEmail;
      if (body.phone !== undefined && String(body.phone).trim()) {
        teacher.phone = String(body.phone).trim();
      }
      if (body.qualification !== undefined && String(body.qualification).trim()) {
        teacher.qualification = String(body.qualification).trim();
      }
      if (body.experienceYears !== undefined && body.experienceYears !== '') {
        teacher.experienceYears = Math.max(0, Number(body.experienceYears) || 0);
      }
      if (body.joiningDate !== undefined) {
        teacher.joiningDate = String(body.joiningDate).trim();
      }
      if (body.subjects !== undefined) {
        teacher.subjects = parseCommaList(body.subjects);
      }
      if (body.assignedClasses !== undefined) {
        teacher.assignedClasses = parseCommaList(body.assignedClasses);
      }
      if (body.classTeacherOf !== undefined) {
        teacher.classTeacherOf = String(body.classTeacherOf).trim() || 'None';
      }

      user.teacherId = teacher._id;
      user.designation =
        teacher.classTeacherOf && teacher.classTeacherOf !== 'None'
          ? `Class Teacher (${teacher.classTeacherOf})`
          : 'Subject Teacher';

      await Promise.all([teacher.save(), user.save()]);
    } else if (user.role === 'student') {
      const student = await resolveStudentForUser(user);
      if (!student) {
        return res.status(404).json({ message: 'Linked student profile was not found.' });
      }

      if (body.name !== undefined && String(body.name).trim()) {
        student.name = String(body.name).trim();
        user.name = student.name;
      }
      if (body.gender !== undefined && ['Male', 'Female', 'Other'].includes(body.gender)) {
        student.gender = body.gender;
      }
      if (body.dob !== undefined) student.dob = String(body.dob).trim();
      if (body.bloodGroup !== undefined) student.bloodGroup = String(body.bloodGroup).trim();
      if (body.fatherName !== undefined && String(body.fatherName).trim()) {
        student.fatherName = String(body.fatherName).trim();
      }
      if (body.motherName !== undefined) student.motherName = String(body.motherName).trim();
      if (body.contactNo !== undefined && String(body.contactNo).trim()) {
        student.contactNo = String(body.contactNo).trim();
      }
      if (body.villageOrSector !== undefined && String(body.villageOrSector).trim()) {
        student.villageOrSector = String(body.villageOrSector).trim();
      }

      user.studentId = student._id;
      await Promise.all([student.save(), user.save()]);
    }

    const userPayload = await buildUserPayload(user);
    return res.json({ message: 'Profile updated successfully.', user: userPayload });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update profile.', error: error.message });
  }
});

/**
 * PUT /api/auth/password
 * Allows any authenticated user to update their own login password.
 */
router.put('/password', authenticate, async (req, res) => {
  try {
    if (isBlockedStudentWebClient(req) && req.user.role === 'student') {
      return res.status(403).json({
        message:
          'Student & Parent access is available only on the Lotus Convent School Android Mobile App.',
      });
    }

    const control = await getSystemControlConfig();
    const platformBlock = checkPlatformLock(req, control);
    if (platformBlock) {
      return res.status(503).json(platformBlock);
    }
    const roleDash = getRoleDashboardRule(control, req.user.role);
    if (!roleDash.rule.enabled) {
      return res
        .status(503)
        .json(buildBlockedPayload(control, roleDash.scope, roleDash.rule, roleDash.fallbackTitle));
    }

    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current password and new password are required.' });
    }
    if (String(newPassword).trim().length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters long.' });
    }

    const userWithPassword = await User.findById(req.user._id);
    if (!userWithPassword) {
      return res.status(404).json({ message: 'User account not found.' });
    }

    const isMatch = await userWithPassword.comparePassword(String(currentPassword));
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }

    userWithPassword.password = String(newPassword).trim();
    await userWithPassword.save();

    return res.json({ message: 'Password updated successfully.' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update password.', error: error.message });
  }
});

export default router;
