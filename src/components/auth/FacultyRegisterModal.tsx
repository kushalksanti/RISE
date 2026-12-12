import React, { useState } from 'react';
import { 
  X, 
  Shield, 
  AlertCircle, 
  Plus, 
  Trash2, 
  GraduationCap, 
  Building2, 
  MapPin, 
  Clock, 
  Mail, 
  Phone, 
  Lock, 
  Award,
  CheckCircle2,
  KeyRound
} from 'lucide-react';
import { beginEmailRegistration, db, validatePasswordStrength, validateStakeholderRegistration } from '../../lib/supabase';
import { ProfilePhotoUploader } from '../common/ProfilePhotoUploader';
import { EmailVerificationModal } from './EmailVerificationModal';

interface FacultyRegisterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  onSwitchToLogin: () => void;
}

export const FacultyRegisterModal: React.FC<FacultyRegisterModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  onSwitchToLogin,
}) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [department] = useState('Department of Information Science and Engineering');
  const [designation, setDesignation] = useState('Assistant Professor');
  const [qualification, setQualification] = useState('');
  const [experience, setExperience] = useState(8);
  const [officeLocation, setOfficeLocation] = useState('Room 205, ISE Block, BEC Bagalkote');
  const [officeHours, setOfficeHours] = useState('Monday – Friday, 2:30 PM – 5:00 PM');
  const [phone, setPhone] = useState('+91 8354 ');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [bio, setBio] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(undefined);

  // Specialization tags
  const [specializations, setSpecializations] = useState<string[]>([
    'Mentorship Coordination',
    'Career Guidance',
    'Algorithms & Data Structures'
  ]);
  const [newSpec, setNewSpec] = useState('');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Email OTP verification state
  const [pendingEmail, setPendingEmail] = useState('');
  const [showOtpModal, setShowOtpModal] = useState(false);

  if (!isOpen) return null;

  const handleAddSpec = () => {
    const val = newSpec.trim();
    if (val && !specializations.includes(val)) {
      setSpecializations([...specializations, val]);
      setNewSpec('');
    }
  };

  const handleRemoveSpec = (item: string) => {
    setSpecializations(specializations.filter(s => s !== item));
  };

  const completeFacultyRegistration = (_verifiedEmail: string) => {
    setLoading(false);
    onSuccess();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!fullName.trim() || !email.trim() || !qualification.trim() || !designation.trim() || !password) {
      setError('Please fill in all required academic fields (Full Name, Email, Designation, Qualification, Password).');
      return;
    }

    const stakeholderCheck = validateStakeholderRegistration({
      email,
      role: 'faculty',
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

    if (!db.isValidEmail(email)) {
      setError('Please provide a valid institutional email address.');
      return;
    }

    if (specializations.length === 0) {
      setError('Please add at least one research or mentorship specialization.');
      return;
    }

    if (linkedinUrl && !linkedinUrl.toLowerCase().includes('linkedin.com/')) {
      setError('Please provide a valid LinkedIn URL (e.g., https://linkedin.com/in/username).');
      return;
    }

    setLoading(true);
    const regRes = await beginEmailRegistration({
      email: email.trim(),
      password,
      role: 'faculty',
      fullName: fullName.trim(),
      inviteCode: inviteCode.trim(),
      profileData: {
        department: department.trim(),
        designation: designation.trim(),
        qualification: qualification.trim(),
        experience: Number(experience),
        officeLocation: officeLocation.trim(),
        officeHours: officeHours.trim(),
        phone: phone.trim(),
        linkedinUrl: linkedinUrl.trim(),
        specialization: specializations,
        bio: bio.trim() || `${designation} in the Department of Information Science and Engineering, BEC Bagalkote.`,
        profileImage: photoUrl,
      },
    });
    setLoading(false);

    if (!regRes.ok) {
      setError(regRes.error || 'Unable to verify faculty registration.');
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
    completeFacultyRegistration(verifiedEmail);
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in">
        <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-2xl my-6 overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95">
          {/* Header */}
          <div className="p-5 sm:p-6 bg-gradient-to-r from-purple-900 via-indigo-950 to-slate-950 text-white flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-white/10 flex items-center justify-center backdrop-blur-xs text-purple-300">
                <Shield className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold">Faculty & Coordinator Registration</h3>
                <p className="text-xs text-purple-200">
                  Department of Information Science and Engineering • BEC Bagalkote
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-white/10 rounded-lg text-white/80 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scrollable Form Body */}
          <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-800">
            {error && (
              <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-2xl flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form id="faculty-reg-form" onSubmit={handleSubmit} className="space-y-6">
              {/* Profile Photo Uploader */}
              <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Faculty Profile Photo
                </h4>
                <ProfilePhotoUploader
                  currentPhotoUrl={photoUrl}
                  fullName={fullName || 'Faculty Member'}
                  role="admin"
                  onPhotoSelected={(dataUrl) => setPhotoUrl(dataUrl)}
                  onPhotoRemoved={() => setPhotoUrl(undefined)}
                />
              </div>

              {/* Basic Information */}
              <div>
                <h4 className="text-xs font-bold text-purple-800 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4" />
                  <span>Personal & Academic Identity</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Full Name with Title <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Dr. Bharati M. / Prof. Ramesh B."
                      value={fullName}
                      onChange={e => setFullName(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Official College Email <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="email"
                        required
                        placeholder="e.g. prof.name@becbgk.edu"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Academic Designation <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={designation}
                      onChange={e => setDesignation(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-hidden bg-white"
                    >
                      <option value="Professor & Head of Department">Professor & Head of Department</option>
                      <option value="Professor">Professor</option>
                      <option value="Associate Professor & Mentorship Lead">Associate Professor & Mentorship Lead</option>
                      <option value="Associate Professor">Associate Professor</option>
                      <option value="Assistant Professor">Assistant Professor</option>
                      <option value="Mentorship Coordinator">Mentorship Coordinator</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Teaching & Mentoring Experience (Years)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="45"
                      value={experience}
                      onChange={e => setExperience(Number(e.target.value))}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Department
                    </label>
                    <input
                      type="text"
                      disabled
                      value={department}
                      className="w-full px-3 py-2 text-xs border border-slate-200 bg-slate-100 rounded-xl text-slate-600"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Highest Academic Qualifications <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ph.D. in Computer Science & Engineering, M.Tech (VTU), B.E."
                      value={qualification}
                      onChange={e => setQualification(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Department Invite Code (Optional if whitelisted)
                    </label>
                    <div className="relative">
                      <KeyRound className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        placeholder="e.g. RISE-ISE-ADMIN"
                        value={inviteCode}
                        onChange={e => setInviteCode(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-hidden font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Account Password <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="password"
                        required
                        placeholder="••••••••"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Department Office & Contact */}
              <div>
                <h4 className="text-xs font-bold text-purple-800 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <Building2 className="w-4 h-4" />
                  <span>Office Location & Accessibility</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Office / Cabin Location
                    </label>
                    <div className="relative">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        placeholder="e.g. Room 204, ISE Department, Administrative Block"
                        value={officeLocation}
                        onChange={e => setOfficeLocation(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Office / Student Consultation Hours
                    </label>
                    <div className="relative">
                      <Clock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        placeholder="e.g. Monday – Friday, 2:30 PM – 5:00 PM"
                        value={officeHours}
                        onChange={e => setOfficeHours(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Official Contact Phone
                    </label>
                    <div className="relative">
                      <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        placeholder="+91 8354 234060"
                        value={phone}
                        onChange={e => setPhone(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      LinkedIn Profile URL
                    </label>
                    <input
                      type="url"
                      placeholder="https://linkedin.com/in/username"
                      value={linkedinUrl}
                      onChange={e => setLinkedinUrl(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                    />
                  </div>
                </div>
              </div>

              {/* Specialization Tags */}
              <div>
                <h4 className="text-xs font-bold text-purple-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  <span>Research & Mentorship Specializations</span>
                </h4>
                <p className="text-[11px] text-slate-500 mb-2">
                  Specify academic domains, mentorship focus areas, or technical subjects you oversee.
                </p>

                <div className="flex gap-2 mb-2.5">
                  <input
                    type="text"
                    placeholder="e.g. Cloud Architecture, Data Structures, Placement Preparation..."
                    value={newSpec}
                    onChange={e => setNewSpec(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddSpec();
                      }
                    }}
                    className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                  />
                  <button
                    type="button"
                    onClick={handleAddSpec}
                    className="px-3 py-1.5 text-xs font-medium bg-purple-100 text-purple-800 hover:bg-purple-200 rounded-xl transition flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5 min-h-[36px] p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
                  {specializations.map(spec => (
                    <span
                      key={spec}
                      className="px-2.5 py-1 text-xs bg-white text-purple-800 font-medium border border-purple-200 rounded-lg flex items-center gap-1.5 shadow-2xs"
                    >
                      <span>{spec}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSpec(spec)}
                        className="text-purple-400 hover:text-red-600 transition"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Bio & Department Vision */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Faculty Bio & Mentorship Message
                </label>
                <textarea
                  rows={3}
                  placeholder="Brief message introducing yourself and your guidance vision to BEC ISE students and alumni..."
                  value={bio}
                  onChange={e => setBio(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-hidden resize-none"
                />
              </div>
            </form>
          </div>

          {/* Footer */}
          <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
            <div className="text-xs text-slate-500">
              Already have a faculty account?{' '}
              <button
                type="button"
                onClick={onSwitchToLogin}
                className="text-purple-700 font-semibold hover:underline"
              >
                Log in here
              </button>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 sm:flex-none px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="faculty-reg-form"
                disabled={loading}
                className="flex-1 sm:flex-none px-6 py-2 text-xs font-semibold text-white bg-purple-700 hover:bg-purple-800 rounded-xl shadow-sm transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <span>Creating Faculty Account...</span>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Complete Faculty Registration</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      <EmailVerificationModal
        isOpen={showOtpModal}
        email={pendingEmail}
        role="faculty"
        onVerified={handleOtpVerified}
        onClose={() => setShowOtpModal(false)}
      />
    </>
  );
};