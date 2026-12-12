import React, { useState } from 'react';
import { X, Briefcase, AlertCircle, Plus, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { beginEmailRegistration, db, validatePasswordStrength, validateStakeholderRegistration } from '../../lib/supabase';
import { parseBecIseUsn, validateAlumniRegistration } from '../../lib/riseHelpers';
import { EmailVerificationModal } from './EmailVerificationModal';

interface AlumniRegisterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  onSwitchToLogin: () => void;
}

export const AlumniRegisterModal: React.FC<AlumniRegisterModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  onSwitchToLogin,
}) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [usn, setUsn] = useState('');
  const [graduationYear, setGraduationYear] = useState(2022);
  const [company, setCompany] = useState('');
  const [jobRole, setJobRole] = useState('');
  const [experience, setExperience] = useState(3);
  const [linkedinUrl, setLinkedinUrl] = useState('');

  // Multi-value tag helpers
  const [skills, setSkills] = useState<string[]>(['Java', 'System Design', 'Cloud']);
  const [newSkill, setNewSkill] = useState('');

  const [expertise, setExpertise] = useState<string[]>(['Backend Architecture', 'Placement Guidance']);
  const [newExpertise, setNewExpertise] = useState('');

  const [mentorshipInterests, setMentorshipInterests] = useState<string[]>([
    'DSA & LeetCode prep',
    'Resume review',
  ]);
  const [newInterest, setNewInterest] = useState('');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  // Email OTP verification state
  const [pendingEmail, setPendingEmail] = useState('');
  const [showOtpModal, setShowOtpModal] = useState(false);

  if (!isOpen) return null;

  const parsedUsn = parseBecIseUsn(usn);

  const handleUsnChange = (rawValue: string) => {
    const formatted = rawValue.toUpperCase();
    setUsn(formatted);
    const parsed = parseBecIseUsn(formatted);
    if (parsed.isValid) {
      setGraduationYear(parsed.graduationYear);
    }
  };

  const handleAddSkill = () => {
    if (newSkill.trim() && !skills.includes(newSkill.trim())) {
      setSkills([...skills, newSkill.trim()]);
      setNewSkill('');
    }
  };

  const handleRemoveSkill = (item: string) => {
    setSkills(skills.filter(s => s !== item));
  };

  const handleAddExpertise = () => {
    if (newExpertise.trim() && !expertise.includes(newExpertise.trim())) {
      setExpertise([...expertise, newExpertise.trim()]);
      setNewExpertise('');
    }
  };

  const handleRemoveExpertise = (item: string) => {
    setExpertise(expertise.filter(e => e !== item));
  };

  const handleAddInterest = () => {
    if (newInterest.trim() && !mentorshipInterests.includes(newInterest.trim())) {
      setMentorshipInterests([...mentorshipInterests, newInterest.trim()]);
      setNewInterest('');
    }
  };

  const handleRemoveInterest = (item: string) => {
    setMentorshipInterests(mentorshipInterests.filter(i => i !== item));
  };

  const completeRegistration = (_verifiedEmail: string, _resolvedGradYear: number) => {
    setLoading(false);
    setSubmittedSuccess(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!fullName || !email || !usn || !company || !jobRole || !password) {
      setError('Please fill in all mandatory fields.');
      return;
    }

    if (skills.length === 0) {
      setError('Please specify at least one technical skill.');
      return;
    }

    const stakeholderCheck = validateStakeholderRegistration({
      email,
      role: 'alumni',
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
      .getAlumniProfiles()
      .map((u) => u.usn)
      .filter((u): u is string => Boolean(u));

    const validation = validateAlumniRegistration(usn, email, existingUsns, 2026);
    if (!validation.valid) {
      setError(validation.error || 'Invalid BEC ISE alumni USN or email.');
      return;
    }

    const parsed = parseBecIseUsn(usn);
    const finalGradYear = parsed.isValid ? parsed.graduationYear : Number(graduationYear);

    setLoading(true);
    const regRes = await beginEmailRegistration({
      email: email.trim(),
      password,
      role: 'alumni',
      fullName: fullName.trim(),
      profileData: {
        usn: usn.trim().toUpperCase(),
        graduationYear: finalGradYear,
        company: company.trim(),
        jobRole: jobRole.trim(),
        skills,
        expertise,
        experience: Number(experience),
        linkedinUrl: linkedinUrl.trim(),
        mentorshipInterests,
      },
    });
    setLoading(false);

    if (!regRes.ok) {
      setError(regRes.error || 'Unable to start email verification.');
      return;
    }

    if (db.getCurrentUser()?.profile) {
      setSubmittedSuccess(true);
      return;
    }

    setPendingEmail(email.trim());
    setShowOtpModal(true);
  };

  const handleOtpVerified = (verifiedEmail: string) => {
    setShowOtpModal(false);
    const parsed = parseBecIseUsn(usn);
    const finalGradYear = parsed.isValid ? parsed.graduationYear : Number(graduationYear);
    completeRegistration(verifiedEmail, finalGradYear);
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in overflow-y-auto">
        <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-xl my-8 overflow-hidden animate-in zoom-in-95">
          {/* Header */}
          <div className="p-6 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600/90 flex items-center justify-center text-white">
                <Briefcase className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold">BEC ISE Alumni Registration</h3>
                <p className="text-xs text-blue-200">Connect & guide the next generation of engineers</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-white/10 rounded-lg text-white/80 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {submittedSuccess ? (
            <div className="p-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Registration Submitted!</h3>
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 text-left space-y-2">
                <div className="flex items-center gap-2 font-bold text-amber-800">
                  <ShieldCheck className="w-4 h-4 text-amber-600" />
                  <span>Pending Faculty Verification</span>
                </div>
                <p className="text-slate-600 leading-relaxed">
                  As per BEC ISE department policy, all alumni profiles remain in <strong>Pending</strong> status until verified by the authorized faculty coordinator against the department convocation register.
                </p>
                <p className="text-slate-600 leading-relaxed">
                  You can now log in to review your profile and status. Once approved by the admin, students will be able to discover and request your mentorship.
                </p>
              </div>
              <div className="pt-2">
                <button
                  onClick={() => {
                    onClose();
                    onSuccess();
                  }}
                  className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-xl shadow-sm transition"
                >
                  Go to Alumni Dashboard
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Notice */}
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
                <span>
                  <strong>Note:</strong> Alumni accounts are verified by ISE faculty to maintain authentic mentorship.
                </span>
              </div>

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
                    placeholder="e.g. Pooja Kulkarni"
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    BEC Graduation USN *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2BA16IS042"
                    value={usn}
                    onChange={e => handleUsnChange(e.target.value)}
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
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="pooja@company.com"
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

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Graduation Year *
                  </label>
                  <input
                    type="number"
                    min={1970}
                    max={2030}
                    required
                    value={graduationYear}
                    onChange={e => setGraduationYear(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Current Company *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Google / Microsoft"
                    value={company}
                    onChange={e => setCompany(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Total Experience *
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={45}
                    required
                    value={experience}
                    onChange={e => setExperience(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Current Job Role *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Senior Software Engineer"
                    value={jobRole}
                    onChange={e => setJobRole(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    LinkedIn Profile URL *
                  </label>
                  <input
                    type="url"
                    required
                    placeholder="https://linkedin.com/in/username"
                    value={linkedinUrl}
                    onChange={e => setLinkedinUrl(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Technical Skills */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Technical Skills (Matched with student requirements) *
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="e.g. Java, Python, Kubernetes, System Design"
                    value={newSkill}
                    onChange={e => setNewSkill(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddSkill())}
                    className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                  <button
                    type="button"
                    onClick={handleAddSkill}
                    className="px-3 py-1.5 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-lg hover:bg-emerald-100 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 min-h-[30px]">
                  {skills.map((s, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800"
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

              {/* Areas of Expertise */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Areas of Expertise
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="e.g. Software Architecture, DevOps, Placement Preparation"
                    value={newExpertise}
                    onChange={e => setNewExpertise(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddExpertise())}
                    className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                  <button
                    type="button"
                    onClick={handleAddExpertise}
                    className="px-3 py-1.5 bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-200 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {expertise.map((exp, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-800"
                    >
                      {exp}
                      <button
                        type="button"
                        onClick={() => handleRemoveExpertise(exp)}
                        className="hover:text-red-600 transition"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Mentorship Interests */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mentorship Offerings & Interests
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="e.g. Mock interviews, LeetCode mentoring, Higher studies"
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
                  {mentorshipInterests.map((mi, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700"
                    >
                      {mi}
                      <button
                        type="button"
                        onClick={() => handleRemoveInterest(mi)}
                        className="hover:text-red-600 transition"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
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
                  className="px-6 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm transition disabled:opacity-50"
                >
                  {loading ? 'Submitting...' : 'Submit Alumni Profile'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      <EmailVerificationModal
        isOpen={showOtpModal}
        email={pendingEmail}
        role="alumni"
        onVerified={handleOtpVerified}
        onClose={() => setShowOtpModal(false)}
      />
    </>
  );
};