import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const serviceRuleSchema = new mongoose.Schema(
  {
    enabled: { type: Boolean, default: true },
    title: { type: String, trim: true, default: '' },
    message: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const systemControlSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: 'primary' },

    // Master Global Shutdown
    globalSuspended: { type: Boolean, default: false },
    globalTitle: {
      type: String,
      trim: true,
      default: 'Platform Service Temporarily Suspended',
    },
    globalMessage: {
      type: String,
      trim: true,
      default:
        'Access to this school platform has been temporarily suspended by the system administrator. Please contact support or clear any pending billing/administrative formalities to restore service.',
    },
    supportContact: {
      type: String,
      trim: true,
      default: 'Contact Software Administrator for restoration assistance.',
    },

    // Channel & Authentication Switches
    publicWebsite: { type: serviceRuleSchema, default: () => ({ enabled: true }) },
    mobileApp: { type: serviceRuleSchema, default: () => ({ enabled: true }) },
    erpLogin: { type: serviceRuleSchema, default: () => ({ enabled: true }) },

    // Role Portal / Dashboard Switches
    adminDashboard: { type: serviceRuleSchema, default: () => ({ enabled: true }) },
    directorDashboard: { type: serviceRuleSchema, default: () => ({ enabled: true }) },
    teacherDashboard: { type: serviceRuleSchema, default: () => ({ enabled: true }) },
    studentDashboard: { type: serviceRuleSchema, default: () => ({ enabled: true }) },

    // Individual Website Pages
    pages: {
      home: { type: serviceRuleSchema, default: () => ({ enabled: true }) },
      about: { type: serviceRuleSchema, default: () => ({ enabled: true }) },
      academics: { type: serviceRuleSchema, default: () => ({ enabled: true }) },
      facilities: { type: serviceRuleSchema, default: () => ({ enabled: true }) },
      gallery: { type: serviceRuleSchema, default: () => ({ enabled: true }) },
      admissions: { type: serviceRuleSchema, default: () => ({ enabled: true }) },
      contact: { type: serviceRuleSchema, default: () => ({ enabled: true }) },
    },

    // Individual ERP & App Feature Modules
    modules: {
      studentsDirectory: { type: serviceRuleSchema, default: () => ({ enabled: true }) },
      teachersDirectory: { type: serviceRuleSchema, default: () => ({ enabled: true }) },
      attendance: { type: serviceRuleSchema, default: () => ({ enabled: true }) },
      fees: { type: serviceRuleSchema, default: () => ({ enabled: true }) },
      homework: { type: serviceRuleSchema, default: () => ({ enabled: true }) },
      results: { type: serviceRuleSchema, default: () => ({ enabled: true }) },
      behaviour: { type: serviceRuleSchema, default: () => ({ enabled: true }) },
      noticesAndCms: { type: serviceRuleSchema, default: () => ({ enabled: true }) },
      admissionsCrm: { type: serviceRuleSchema, default: () => ({ enabled: true }) },
    },

    // Protected Master Control Passcode Hash (never returned in API responses)
    passcodeHash: { type: String, default: '' },
    customPasscodeSet: { type: Boolean, default: false },
  },
  { timestamps: true }
);

systemControlSchema.methods.comparePasscode = async function comparePasscode(candidate) {
  if (!this.passcodeHash) return false;
  return bcrypt.compare(candidate, this.passcodeHash);
};

export default mongoose.model('SystemControl', systemControlSchema);
