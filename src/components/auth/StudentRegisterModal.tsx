import React, { useState } from 'react';
import { X, GraduationCap, AlertCircle, Plus, CheckCircle2 } from 'lucide-react';
import { beginEmailRegistration, db, validatePasswordStrength, validateStakeholderRegistration } from '../../lib/supabase';
import { parseBecIseUsn, validateStudentRegistration } from '../../lib/riseHelpers';
import { EmailVerificationModal } from './EmailVerificationModal';

interface StudentRegisterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  onSwitchToLogin: () => void;
}

export const StudentRegisterModal: React.FC<StudentRegisterModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  onSwitchToLogin,
}) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [usn, setUsn] = useState('');
  const [department] = useState('Information Science and Engineering');
  const [semester, setSemester] = useState(5);
  const [careerGoals, setCareerGoals] = useState('');

  // Multi-value tag helpers
  const [skills, setSkills] = useState<string[]>(['Java', 'DSA', 'SQL']);
  const [newSkill, setNewSkill] = useState('');

  const [interests, setInterests] = useState<string[]>(['Full Stack Development', 'Campus Placements']);
  const [newInterest, setNewInterest] = useState('');

  const [mentorshipAreas, setMentorshipAreas] = useState<string[]>(['DSA roadmap', 'Mock interview', 'Resume review']);
  const [newArea, setNewArea] = useState('');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Email OTP verification state
  const [pendingEmail, setPendingEmail] = useState('');
  const [showOtpModal, setShowOtpModal] = useState(false);

  if (!isOpen) return null;

  const parsedUsn = parseBecIseUsn(usn);

  const handleAddSkill = () => {
    if (newSkill.trim() && !skills.includes(newSkill.trim())) {
      setSkills([...skills, newSkill.trim()]);
      setNewSkill('');
    }
  };

  const handleRemoveSkill = (item: string) => {
    setSkills(skills.filter(s => s !== item));
  };

  const handleAddInterest = () => {
    if (newInterest.trim() && !interests.includes(newInterest.trim())) {
      setInterests([...interests, newInterest.trim()]);
      setNewInterest('');
    }
  };

  const handleRemoveInterest = (item: string) => {
    setInterests(interests.filter(i => i !== item));
  };

  const handleAddArea = () => {
    if (newArea.trim() && !mentorshipAreas.includes(newArea.trim())) {
      setMentorshipAreas([...mentorshipAreas, newArea.trim()]);
      setNewArea('');
    }
  };

  const handleRemoveArea = (item: string) => {
    setMentorshipAreas(mentorshipAreas.filter(a => a !== item));
  };

  const completeStudentRegistration = (_verifiedEmail: string) => {
    setLoading(false);
    onSuccess();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!fullName || !email || !usn || !careerGoals || !password) {
      setError('Please fill in all required fields.');
      return;
    }

    if (skills.length === 0) {
      setError('Please specify at least one technical skill.');
      return;
    }

    const stakeholderCheck = validateStakeholderRegistration({
      email,
      role: 'student',
      usn,
    });
    if (!stakeholderCheck.valid) {
      setError(stakeholderCheck.reason);
      return;
    }

    const pwCheck = validatePasswordStrength(password);
    if (!pwCheck.valid) {
      setError(pwCheck.reason);
      return;
    }

    const existingUsns = db
      .getStudentProfiles()
      .map((u) => u.usn)
      .filter((u): u is string => Boolean(u));

    const validation = validateStudentRegistration(usn, email, existingUsns, 2026);
    if (!validation.valid) {
      setError(validation.error || 'Invalid BEC ISE student USN or email.');
      return;
    }

    setLoading(true);
    const regRes = await beginEmailRegistration({
      email: email.trim(),
      password,
      role: 'student',
      fullName: fullName.trim(),
      profileData: {
        usn: usn.trim().toUpperCase(),
        semester: Number(semester),
        department,
        skills,
        interests,
        careerGoals: careerGoals.trim(),
        preferredMentorshipAreas: mentorshipAreas,
      },
    });
    setLoading(false);

    if (!regRes.ok) {
      setError(regRes.error || 'Unable to start email verification.');
      return;
    }

    if (db.getCurrentUser()?.profile) {
      onSuccess();
      onClose();
      return;
    }

    setPendingEmail(email.trim());
    setShowOtpModal(true);
  };

  const handleOtpVerified = (verifiedEmail: string) => {
    setShowOtpModal(false);
    completeStudentRegistration(verifiedEmail);
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in overflow-y-auto">
        <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-xl my-8 overflow-hidden animate-in zoom-in-95">
          {/* Header */}
          <div className="p-6 bg-gradient-to-r from-blue-900 to-indigo-900 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-700/80 flex items-center justify-center text-white">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold">BEC ISE Student Registration</h3>
                <p className="text-xs text-blue-200">Department of Information Science & Engineering</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-white/10 rounded-lg text-white/80 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Siddharth Hiremath"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  BEC USN *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 2BA23IS045"
                  value={usn}
                  onChange={e => setUsn(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden font-mono"
                />
                {parsedUsn.isValid && (
                  <p className="mt-1 text-[11px] text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Verified BEC ISE USN • Batch of {parsedUsn.graduationYear}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  College / Personal Email *
                </label>
                <input
                  type="email"
                  required
                  placeholder="siddharth@becbgk.edu"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Password *
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Department
                </label>
                <input
                  type="text"
                  disabled
                  value={department}
                  className="w-full px-3 py-2 text-xs border border-slate-200 bg-slate-50 text-slate-600 rounded-xl font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Current Semester *
                </label>
                <select
                  value={semester}
                  onChange={e => setSemester(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden bg-white"
                >
                  <option value={1}>1st Semester</option>
                  <option value={2}>2nd Semester</option>
                  <option value={3}>3rd Semester</option>
                  <option value={4}>4th Semester</option>
                  <option value={5}>5th Semester</option>
                  <option value={6}>6th Semester</option>
                  <option value={7}>7th Semester</option>
                  <option value={8}>8th Semester</option>
                </select>
              </div>
            </div>

            {/* Technical Skills */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Technical Skills (Used for AI/Rule-based mentor matching) *
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  placeholder="e.g. Java, Python, React, Cloud"
                  value={newSkill}
                  onChange={e => setNewSkill(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddSkill())}
                  className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
                <button
                  type="button"
                  onClick={handleAddSkill}
                  className="px-3 py-1.5 bg-blue-50 text-blue-700 text-xs font-semibold rounded-lg hover:bg-blue-100 flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 min-h-[30px]">
                {skills.map((s, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                  >
                    {s}
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(s)}
                      className="hover:text-red-600 transition"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Areas of Interest */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Areas of Interest
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  placeholder="e.g. Machine Learning, System Design, Placements"
                  value={newInterest}
                  onChange={e => setNewInterest(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddInterest())}
                  className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
                <button
                  type="button"
                  onClick={handleAddInterest}
                  className="px-3 py-1.5 bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-200 flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {interests.map((it, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-800"
                  >
                    {it}
                    <button
                      type="button"
                      onClick={() => handleRemoveInterest(it)}
                      className="hover:text-red-600 transition"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Preferred Mentorship Areas */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Preferred Mentorship Focus Areas
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  placeholder="e.g. LeetCode prep, Mock Interviews, Higher Studies"
                  value={newArea}
                  onChange={e => setNewArea(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddArea())}
                  className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
                <button
                  type="button"
                  onClick={handleAddArea}
                  className="px-3 py-1.5 bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-200 flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {mentorshipAreas.map((area, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700"
                  >
                    {area}
                    <button
                      type="button"
                      onClick={() => handleRemoveArea(area)}
                      className="hover:text-red-600 transition"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Career Goals */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Career Goals & Placement Ambitions *
              </label>
              <textarea
                rows={2}
                required
                placeholder="e.g. Aspiring Software Development Engineer (SDE) targeting tier-1 campus placements in 2026."
                value={careerGoals}
                onChange={e => setCareerGoals(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden resize-none"
              />
            </div>

            <div className="pt-2 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSwitchToLogin();
                }}
                className="text-xs text-blue-600 hover:underline"
              >
                Already registered? Sign in
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm transition disabled:opacity-50"
              >
                {loading ? 'Creating Account...' : 'Complete Registration'}
              </button>
            </div>
          </form>
        </div>
      </div>

      <EmailVerificationModal
        isOpen={showOtpModal}
        email={pendingEmail}
        role="student"
        onVerified={handleOtpVerified}
        onClose={() => setShowOtpModal(false)}
      />
    </>
  );
};