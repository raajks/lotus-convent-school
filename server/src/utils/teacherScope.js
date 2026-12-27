import Teacher from '../models/Teacher.js';
import Subject from '../models/Subject.js';
import {
  CLASS_LIST,
  SECTIONS,
  calculateGrade,
  getTeacherAttendanceClasses,
  parseClassSectionLabel,
} from '../config/constants.js';

function escapeRegex(str) {
  return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function resolveTeacherDocForRequest(user) {
  if (!user) return null;
  if (user.teacherId) {
    const byId = await Teacher.findById(user.teacherId).lean();
    if (byId) return byId;
  }
  if (user.loginId) {
    const byEmp = await Teacher.findOne({ employeeId: user.loginId }).lean();
    if (byEmp) return byEmp;
  }
  if (user.email) {
    return Teacher.findOne({ email: user.email }).lean();
  }
  return null;
}

/**
 * Returns every class-section strictly assigned to a teacher (classTeacherOf + assignedClasses),
 * sorted in school wing order (Nursery -> Class 8, Sec A -> Sec B).
 */
export function getTeacherAllowedClasses(teacher) {
  if (!teacher) return [];
  const byLabel = new Map();

  const primary = parseClassSectionLabel(teacher.classTeacherOf);
  if (primary) {
    byLabel.set(primary.label, { ...primary, isClassTeacher: true });
  }

  for (const item of teacher.assignedClasses || []) {
    const parsed = parseClassSectionLabel(item);
    if (!parsed) continue;
    const existing = byLabel.get(parsed.label);
    byLabel.set(parsed.label, {
      ...parsed,
      isClassTeacher: existing ? existing.isClassTeacher : false,
    });
  }

  return Array.from(byLabel.values()).sort((a, b) => {
    const clsDiff = CLASS_LIST.indexOf(a.className) - CLASS_LIST.indexOf(b.className);
    if (clsDiff !== 0) return clsDiff;
    return SECTIONS.indexOf(a.section) - SECTIONS.indexOf(b.section);
  });
}

/**
 * Syncs Subject.assignedTeacherIds whenever Admin creates, updates, or deletes a Teacher.
 */
export async function syncSubjectsForTeacher(teacherId, subjectNames = []) {
  if (!teacherId) return;
  const cleanNames = Array.isArray(subjectNames)
    ? subjectNames.map((s) => String(s).trim()).filter(Boolean)
    : String(subjectNames || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  const lowerSet = new Set(cleanNames.map((s) => s.toLowerCase()));
  const allSubjects = await Subject.find();

  for (const sub of allSubjects) {
    const shouldAssign = lowerSet.has(String(sub.name || '').trim().toLowerCase());
    const ids = (sub.assignedTeacherIds || []).map((id) => String(id));
    const hasTeacher = ids.includes(String(teacherId));

    if (shouldAssign && !hasTeacher) {
      sub.assignedTeacherIds = [...sub.assignedTeacherIds, teacherId];
      await sub.save();
    } else if (!shouldAssign && hasTeacher) {
      sub.assignedTeacherIds = sub.assignedTeacherIds.filter(
        (id) => String(id) !== String(teacherId)
      );
      await sub.save();
    }
  }
}

export async function removeTeacherFromSubjects(teacherId) {
  if (!teacherId) return;
  await Subject.updateMany(
    { assignedTeacherIds: teacherId },
    { $pull: { assignedTeacherIds: teacherId } }
  );
}

/**
 * Builds the authoritative class + subject scope for a teacher from Teacher + Subject records.
 */
export async function resolveTeacherScope(teacher) {
  if (!teacher) {
    return {
      teacher: null,
      allowedClasses: [],
      allowedAttendanceClasses: [],
      allowedSubjects: [],
      subjectDocs: [],
      allowedClassLabels: new Set(),
      allowedSubjectSet: new Set(),
    };
  }

  const allowedClasses = getTeacherAllowedClasses(teacher);
  const allowedAttendanceClasses = getTeacherAttendanceClasses(teacher).map((cls) => ({
    ...cls,
    isClassTeacher:
      parseClassSectionLabel(teacher.classTeacherOf)?.label === cls.label,
  }));

  const hasExplicitSubjectsArray = Array.isArray(teacher.subjects);
  const teacherSubjectNames = (teacher.subjects || [])
    .map((s) => String(s).trim())
    .filter(Boolean);

  let matchedSubjectDocs = [];
  if (hasExplicitSubjectsArray) {
    if (teacherSubjectNames.length > 0) {
      matchedSubjectDocs = await Subject.find({
        isActive: true,
        name: {
          $in: teacherSubjectNames.map((name) => new RegExp(`^${escapeRegex(name)}$`, 'i')),
        },
      })
        .sort({ name: 1 })
        .lean();
    }
  } else {
    matchedSubjectDocs = await Subject.find({
      isActive: true,
      assignedTeacherIds: teacher._id,
    })
      .sort({ name: 1 })
      .lean();
  }

  const subjectMap = new Map();
  const allowedClassNames = Array.from(new Set(allowedClasses.map((c) => c.className)));

  for (const doc of matchedSubjectDocs) {
    const key = doc.name.trim().toLowerCase();
    subjectMap.set(key, {
      ...doc,
      // Never leak other faculty IDs/names to a teacher
      assignedTeacherIds: [String(teacher._id)],
    });
  }

  // Ensure any assigned subject on Teacher.subjects without a Subject catalog row still appears cleanly
  for (const rawName of teacherSubjectNames) {
    const key = rawName.toLowerCase();
    if (!subjectMap.has(key)) {
      subjectMap.set(key, {
        _id: `assigned-${key.replace(/[^a-z0-9]+/g, '-')}`,
        name: rawName,
        code: rawName.replace(/[^A-Za-z0-9]/g, '').slice(0, 4).toUpperCase() || 'SUB',
        category: 'Core',
        applicableClasses: allowedClassNames,
        assignedTeacherIds: [String(teacher._id)],
        defaultMaxMarks: 100,
        description: '',
        isActive: true,
      });
    }
  }

  const subjectDocs = Array.from(subjectMap.values()).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
  const allowedSubjects = subjectDocs.map((s) => s.name);

  return {
    teacher,
    allowedClasses,
    allowedAttendanceClasses,
    allowedSubjects,
    subjectDocs,
    allowedClassLabels: new Set(allowedClasses.map((c) => c.label)),
    allowedSubjectSet: new Set(allowedSubjects.map((s) => s.toLowerCase())),
  };
}

export function isClassAllowed(scope, className, section = 'A') {
  if (!className) return false;
  return scope.allowedClassLabels.has(`${className}-${section}`);
}

export function isSubjectAllowed(scope, subjectName) {
  if (!subjectName) return false;
  return scope.allowedSubjectSet.has(String(subjectName).trim().toLowerCase());
}

/**
 * Validates requested className / section against teacher scope and returns MongoDB $or pairs.
 */
export function buildScopedClassQuery(scope, requestedClassName, requestedSection) {
  if (!scope.allowedClasses || scope.allowedClasses.length === 0) {
    return {
      ok: false,
      status: 403,
      message: 'No classes are assigned to your profile yet. Please contact the Principal / Admin.',
    };
  }

  if (requestedClassName) {
    const matching = scope.allowedClasses.filter((cls) => {
      if (cls.className !== requestedClassName) return false;
      if (requestedSection && requestedSection !== 'All') {
        return cls.section === requestedSection;
      }
      return true;
    });

    if (matching.length === 0) {
      return {
        ok: false,
        status: 403,
        message: `Access denied: You can only access your assigned classes (${scope.allowedClasses
          .map((c) => c.label)
          .join(', ')}).`,
      };
    }

    return {
      ok: true,
      pairs: matching.map((c) => ({ className: c.className, section: c.section })),
    };
  }

  if (requestedSection && requestedSection !== 'All') {
    const matching = scope.allowedClasses.filter((c) => c.section === requestedSection);
    if (matching.length === 0) {
      return {
        ok: false,
        status: 403,
        message: `Access denied: No assigned class matches Section ${requestedSection}.`,
      };
    }
    return {
      ok: true,
      pairs: matching.map((c) => ({ className: c.className, section: c.section })),
    };
  }

  return {
    ok: true,
    pairs: scope.allowedClasses.map((c) => ({ className: c.className, section: c.section })),
  };
}

/**
 * Filters a student's ExamResult down to ONLY the subjects assigned to the current teacher,
 * and recalculates total/percentage/grade across only those visible subjects.
 */
export function projectResultForTeacher(resultDoc, scope) {
  if (!resultDoc) return null;
  const rawSubjects = Array.isArray(resultDoc.subjects) ? resultDoc.subjects : [];
  const filteredSubjects = rawSubjects.filter((s) => isSubjectAllowed(scope, s.subject));
  if (filteredSubjects.length === 0) return null;

  const totalMax = filteredSubjects.reduce((sum, s) => sum + (Number(s.maxMarks) || 0), 0);
  const totalObtained = filteredSubjects.reduce((sum, s) => sum + (Number(s.obtainedMarks) || 0), 0);
  const percentage = totalMax > 0 ? Number(((totalObtained / totalMax) * 100).toFixed(2)) : 0;

  return {
    ...resultDoc,
    subjects: filteredSubjects,
    totalMax,
    totalObtained,
    percentage,
    grade: calculateGrade(percentage),
  };
}
