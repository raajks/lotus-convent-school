import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Eye, EyeOff, X } from 'lucide-react-native';
import { CLASS_LIST, COLORS, SECTIONS } from '@/constants/school';
import { adminApi, showApiError } from '@/services/api';
import type { StudentProfile, TeacherProfile } from '@/types';
import { PrimaryButton } from './AppUI';
import { pickProfilePhotoDataUrl, ProfilePhotoEditorRow } from './AvatarCircle';
import { OptionPicker } from './OptionPicker';

const GENDERS = ['Male', 'Female', 'Other'] as const;
const STUDENT_STATUSES = ['Active', 'Inactive', 'TC Issued'] as const;
const TEACHER_STATUSES = ['Active', 'On Leave', 'Inactive'] as const;
const CLASS_TEACHER_OPTIONS = [
  'None',
  ...CLASS_LIST.flatMap((c) => SECTIONS.map((s) => `${c}-${s}`)),
];

export function EditStudentModal({
  student,
  onClose,
  onSaved,
}: {
  student: StudentProfile | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [admissionNo, setAdmissionNo] = useState('');
  const [rollNo, setRollNo] = useState('1');
  const [name, setName] = useState('');
  const [className, setClassName] = useState<string>('Class 8');
  const [section, setSection] = useState<string>('A');
  const [gender, setGender] = useState<string>('Male');
  const [dob, setDob] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [motherName, setMotherName] = useState('');
  const [contactNo, setContactNo] = useState('');
  const [villageOrSector, setVillageOrSector] = useState('');
  const [status, setStatus] = useState<string>('Active');
  const [accountEmail, setAccountEmail] = useState('');
  const [profilePhoto, setProfilePhoto] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!student) return;
    setAdmissionNo(student.admissionNo || '');
    setRollNo(String(student.rollNo || 1));
    setName(student.name || '');
    setClassName(student.className || 'Class 8');
    setSection(student.section || 'A');
    setGender(student.gender || 'Male');
    setDob(student.dob || '');
    setBloodGroup(student.bloodGroup || '');
    setFatherName(student.fatherName || '');
    setMotherName(student.motherName || '');
    setContactNo(student.contactNo || '');
    setVillageOrSector(student.villageOrSector || '');
    setStatus(student.status || 'Active');
    setAccountEmail(student.accountEmail || '');
    setProfilePhoto(student.profilePhoto || '');
    setNewPassword('');
    setShowPwd(false);
  }, [student]);

  if (!student) return null;

  const handleSave = async () => {
    if (!admissionNo.trim() || !name.trim() || !fatherName.trim() || !contactNo.trim() || !villageOrSector.trim()) {
      Alert.alert('Validation', 'Admission No., Name, Father Name, Contact, and Address are required.');
      return;
    }
    if (newPassword.trim() && newPassword.trim().length < 6) {
      Alert.alert('Validation', 'Reset password must be at least 6 characters.');
      return;
    }

    setSaving(true);
    try {
      const res = await adminApi.updateStudent(student._id, {
        admissionNo: admissionNo.trim(),
        rollNo: Number(rollNo) || 1,
        name: name.trim(),
        className,
        section,
        gender,
        dob: dob.trim(),
        bloodGroup: bloodGroup.trim(),
        fatherName: fatherName.trim(),
        motherName: motherName.trim(),
        contactNo: contactNo.trim(),
        villageOrSector: villageOrSector.trim(),
        status,
        accountEmail: accountEmail.trim(),
        profilePhoto,
        ...(newPassword.trim() ? { newPassword: newPassword.trim() } : {}),
      });
      Alert.alert('Saved', res.message || 'Student profile updated.');
      onClose();
      onSaved();
    } catch (err) {
      showApiError(err, 'Update Student Failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={Boolean(student)} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Edit Student Profile</Text>
              <Text style={styles.subtitle}>{student.name} • {student.admissionNo}</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={10}>
              <X size={20} color={COLORS.muted} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.formBody}>
            <ProfilePhotoEditorRow
              label="Student Passport Photo"
              name={name || student.name}
              photo={profilePhoto}
              onPick={() => {
                void pickProfilePhotoDataUrl().then((url) => {
                  if (url) setProfilePhoto(url);
                });
              }}
              onRemove={() => setProfilePhoto('')}
            />
            <View style={styles.twoCol}>
              <Field label="Admission No. *" value={admissionNo} onChangeText={setAdmissionNo} />
              <Field label="Roll No. *" value={rollNo} onChangeText={setRollNo} keyboardType="number-pad" />
            </View>

            <Field label="Student Full Name *" value={name} onChangeText={setName} />

            <View style={styles.twoCol}>
              <OptionPicker label="Class" value={className} options={CLASS_LIST} onSelect={setClassName} />
              <OptionPicker label="Section" value={section} options={SECTIONS} onSelect={setSection} />
            </View>

            <View style={styles.twoCol}>
              <OptionPicker label="Gender" value={gender} options={GENDERS} onSelect={setGender} />
              <OptionPicker label="Status" value={status} options={STUDENT_STATUSES} onSelect={setStatus} />
            </View>

            <View style={styles.twoCol}>
              <Field label="DOB (YYYY-MM-DD)" value={dob} onChangeText={setDob} placeholder="2014-05-10" />
              <Field label="Blood Group" value={bloodGroup} onChangeText={setBloodGroup} placeholder="B+" />
            </View>

            <Field label="Father's Name *" value={fatherName} onChangeText={setFatherName} />
            <Field label="Mother's Name" value={motherName} onChangeText={setMotherName} />
            <Field label="Parent Mobile No. *" value={contactNo} onChangeText={setContactNo} keyboardType="phone-pad" />
            <Field label="Village / Sector Address *" value={villageOrSector} onChangeText={setVillageOrSector} />
            <Field
              label="App Login Email"
              value={accountEmail}
              onChangeText={setAccountEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />

            <View style={styles.field}>
              <Text style={styles.label}>Reset App Password (Optional)</Text>
              <View style={styles.pwdWrap}>
                <TextInput
                  style={styles.pwdInput}
                  value={newPassword}
                  onChangeText={setNewPassword}
                  secureTextEntry={!showPwd}
                  placeholder="Leave blank to keep existing"
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="none"
                />
                <Pressable onPress={() => setShowPwd((v) => !v)} style={styles.eyeBtn}>
                  {showPwd ? <EyeOff size={17} color={COLORS.muted} /> : <Eye size={17} color={COLORS.muted} />}
                </Pressable>
              </View>
            </View>

            <View style={styles.btnRow}>
              <PrimaryButton title="Cancel" variant="outline" onPress={onClose} style={{ flex: 1 }} />
              <PrimaryButton
                title="Save Changes"
                loading={saving}
                onPress={() => void handleSave()}
                style={{ flex: 1.4 }}
              />
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function EditTeacherModal({
  teacher,
  onClose,
  onSaved,
}: {
  teacher: TeacherProfile | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [employeeId, setEmployeeId] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [qualification, setQualification] = useState('');
  const [experienceYears, setExperienceYears] = useState('3');
  const [joiningDate, setJoiningDate] = useState('');
  const [subjects, setSubjects] = useState('');
  const [assignedClasses, setAssignedClasses] = useState('');
  const [classTeacherOf, setClassTeacherOf] = useState('None');
  const [status, setStatus] = useState('Active');
  const [profilePhoto, setProfilePhoto] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!teacher) return;
    setEmployeeId(teacher.employeeId || '');
    setName(teacher.name || '');
    setEmail(teacher.email || '');
    setPhone(teacher.phone || '');
    setQualification(teacher.qualification || '');
    setExperienceYears(String(teacher.experienceYears ?? 3));
    setJoiningDate(teacher.joiningDate || '');
    setSubjects(teacher.subjects?.join(', ') || '');
    setAssignedClasses(teacher.assignedClasses?.join(', ') || '');
    setClassTeacherOf(teacher.classTeacherOf || 'None');
    setStatus(teacher.status || 'Active');
    setProfilePhoto(teacher.profilePhoto || '');
    setNewPassword('');
    setShowPwd(false);
  }, [teacher]);

  if (!teacher) return null;

  const handleSave = async () => {
    if (!employeeId.trim() || !name.trim() || !email.trim() || !phone.trim() || !qualification.trim()) {
      Alert.alert('Validation', 'Employee ID, Name, Email, Mobile, and Qualification are required.');
      return;
    }
    if (newPassword.trim() && newPassword.trim().length < 6) {
      Alert.alert('Validation', 'Reset password must be at least 6 characters.');
      return;
    }

    setSaving(true);
    try {
      const res = await adminApi.updateTeacher(teacher._id, {
        employeeId: employeeId.trim(),
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        qualification: qualification.trim(),
        experienceYears: Number(experienceYears) || 0,
        joiningDate: joiningDate.trim(),
        subjects,
        assignedClasses,
        classTeacherOf,
        status,
        profilePhoto,
        ...(newPassword.trim() ? { newPassword: newPassword.trim() } : {}),
      });
      Alert.alert('Saved', res.message || 'Teacher profile updated.');
      onClose();
      onSaved();
    } catch (err) {
      showApiError(err, 'Update Teacher Failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={Boolean(teacher)} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Edit Teacher Profile</Text>
              <Text style={styles.subtitle}>{teacher.name} • {teacher.employeeId}</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={10}>
              <X size={20} color={COLORS.muted} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.formBody}>
            <ProfilePhotoEditorRow
              label="Teacher Profile Photo"
              name={name || teacher.name}
              photo={profilePhoto}
              onPick={() => {
                void pickProfilePhotoDataUrl().then((url) => {
                  if (url) setProfilePhoto(url);
                });
              }}
              onRemove={() => setProfilePhoto('')}
            />
            <View style={styles.twoCol}>
              <Field label="Employee ID *" value={employeeId} onChangeText={setEmployeeId} />
              <Field label="Experience (Yrs)" value={experienceYears} onChangeText={setExperienceYears} keyboardType="number-pad" />
            </View>

            <Field label="Full Name *" value={name} onChangeText={setName} />
            <Field label="Official Email *" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
            <Field label="Mobile Contact *" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
            <Field label="Qualification *" value={qualification} onChangeText={setQualification} />
            <Field label="Joining Date (YYYY-MM-DD)" value={joiningDate} onChangeText={setJoiningDate} placeholder="2023-04-01" />
            <Field label="Subjects (comma-separated)" value={subjects} onChangeText={setSubjects} />
            <Field label="Assigned Classes (comma-separated)" value={assignedClasses} onChangeText={setAssignedClasses} />

            <View style={styles.twoCol}>
              <OptionPicker label="Class Teacher Of" value={classTeacherOf} options={CLASS_TEACHER_OPTIONS} onSelect={setClassTeacherOf} />
              <OptionPicker label="Status" value={status} options={TEACHER_STATUSES} onSelect={setStatus} />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Reset Login Password (Optional)</Text>
              <View style={styles.pwdWrap}>
                <TextInput
                  style={styles.pwdInput}
                  value={newPassword}
                  onChangeText={setNewPassword}
                  secureTextEntry={!showPwd}
                  placeholder="Leave blank to keep existing"
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="none"
                />
                <Pressable onPress={() => setShowPwd((v) => !v)} style={styles.eyeBtn}>
                  {showPwd ? <EyeOff size={17} color={COLORS.muted} /> : <Eye size={17} color={COLORS.muted} />}
                </Pressable>
              </View>
            </View>

            <View style={styles.btnRow}>
              <PrimaryButton title="Cancel" variant="outline" onPress={onClose} style={{ flex: 1 }} />
              <PrimaryButton
                title="Save Changes"
                loading={saving}
                onPress={() => void handleSave()}
                style={{ flex: 1.4 }}
              />
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  autoCapitalize,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'email-address' | 'phone-pad' | 'number-pad';
  autoCapitalize?: 'none' | 'sentences' | 'words';
}) {
  return (
    <View style={[styles.field, { flex: 1 }]}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#94A3B8"
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    padding: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 2,
  },
  formBody: {
    gap: 11,
    paddingBottom: 18,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  field: {
    gap: 5,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: COLORS.text,
    backgroundColor: '#F8FAFC',
  },
  pwdWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    backgroundColor: '#F8FAFC',
  },
  pwdInput: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: COLORS.text,
  },
  eyeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
});
