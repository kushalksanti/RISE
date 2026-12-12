import React, { useState } from 'react';
import { 
  X, 
  Save, 
  Plus, 
  AlertCircle, 
  CheckCircle2, 
  ShieldAlert, 
  Briefcase, 
  Mail, 
  Phone, 
  MapPin, 
  Linkedin, 
  Github, 
  ShieldCheck,
  Clock,
  XCircle
} from 'lucide-react';
import { Profile, AlumniProfile } from '../../types/database';
import { db } from '../../lib/supabase';
import { ProfilePhotoUploader } from '../common/ProfilePhotoUploader';

interface AlumniProfileEditorProps {
  isOpen: boolean;
  onClose: () => void;
  profile: Profile;
  alumniProfile: AlumniProfile;
  onSave: () => void;
}

export const AlumniProfileEditor: React.FC<AlumniProfileEditorProps> = ({
  isOpen,
  onClose,
  profile,
  alumniProfile,
  onSave,
}) => {
  // Check authorization
  const isAuthorized = db.canModifyProfile(profile.id);

  // Form State
  const [fullName, setFullName] = useState(profile.full_name);
  const [email, setEmail] = useState(profile.email);
  const [phone, setPhone] = useState(alumniProfile.phone || profile.phone || '');
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(profile.profile_image);

  const [usn, setUsn] = useState(alumniProfile.usn);
  const [graduationYear, setGraduationYear] = useState<number>(alumniProfile.graduation_year);
  const [company, setCompany] = useState(alumniProfile.company);
  const [jobRole, setJobRole] = useState(alumniProfile.job_role);
  const [experience, setExperience] = useState<number>(alumniProfile.experience);
  const [currentLocation, setCurrentLocation] = useState(alumniProfile.current_location || '');
  const [linkedinUrl, setLinkedinUrl] = useState(alumniProfile.linkedin_url);
  const [githubUrl, setGithubUrl] = useState(alumniProfile.github_url || '');
  const [bio, setBio] = useState(alumniProfile.bio || '');

  // Tag collections
  const [skills, setSkills] = useState<string[]>([...alumniProfile.skills]);
  const [newSkill, setNewSkill] = useState('');

  const [expertise, setExpertise] = useState<string[]>([...alumniProfile.expertise]);
  const [newExpertise, setNewExpertise] = useState('');

  const [mentorshipInterests, setMentorshipInterests] = useState<string[]>([
    ...(alumniProfile.mentorship_interests || []),
  ]);
  const [newInterest, setNewInterest] = useState('');

  const [achievements, setAchievements] = useState<string[]>([
    ...(alumniProfile.achievements || []),
  ]);
  const [newAchievement, setNewAchievement] = useState('');
  const [isAvailableForMentorship, setIsAvailableForMentorship] = useState<boolean>(
    alumniProfile.is_available_for_mentorship !== false
  );

  // Status & Validation
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  // Tag helper functions
  const handleAddSkill = () => {
    const val = newSkill.trim();
    if (val && !skills.includes(val)) {
      setSkills([...skills, val]);
      setNewSkill('');
    }
  };

  const handleRemoveSkill = (item: string) => {
    setSkills(skills.filter(s => s !== item));
  };

  const handleAddExpertise = () => {
    const val = newExpertise.trim();
    if (val && !expertise.includes(val)) {
      setExpertise([...expertise, val]);
      setNewExpertise('');
    }
  };

  const handleRemoveExpertise = (item: string) => {
    setExpertise(expertise.filter(e => e !== item));
  };

  const handleAddInterest = () => {
    const val = newInterest.trim();
    if (val && !mentorshipInterests.includes(val)) {
      setMentorshipInterests([...mentorshipInterests, val]);
      setNewInterest('');
    }
  };

  const handleRemoveInterest = (item: string) => {
    setMentorshipInterests(mentorshipInterests.filter(i => i !== item));
  };

  const handleAddAchievement = () => {
    const val = newAchievement.trim();
    if (val && !achievements.includes(val)) {
      setAchievements([...achievements, val]);
      setNewAchievement('');
    }
  };

  const handleRemoveAchievement = (item: string) => {
    setAchievements(achievements.filter((a) => a !== item));
  };

  // Submission & Validation
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccessMessage(null);

    // 1. Authorization Guard
    if (!isAuthorized) {
      setFormError('Security Violation: You do not have permission to modify this alumni profile.');
      return;
    }

    // 2. Field Validations
    if (!fullName.trim()) {
      setFormError('Full name is required.');
      return;
    }

    if (!db.isValidEmail(email)) {
      setFormError('Please enter a valid email address.');
      return;
    }

    if (!company.trim()) {
      setFormError('Company name is required.');
      return;
    }

    if (!jobRole.trim()) {
      setFormError('Job role or designation is required.');
      return;
    }

    if (linkedinUrl.trim() && !linkedinUrl.toLowerCase().includes('linkedin.com/')) {
      setFormError('Please enter a valid LinkedIn URL (e.g., https://linkedin.com/in/username).');
      return;
    }

    if (skills.length === 0) {
      setFormError('Please add at least one technical skill to match with student requests.');
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await db.updateAlumniProfile(profile.id, {
        full_name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        profile_image: photoUrl,
        usn: usn.toUpperCase().trim(),
        graduation_year: Number(graduationYear),
        company: company.trim(),
        job_role: jobRole.trim(),
        experience: Number(experience),
        current_location: currentLocation.trim(),
        linkedin_url: linkedinUrl.trim(),
        github_url: githubUrl.trim(),
        bio: bio.trim(),
        skills,
        expertise,
        mentorship_interests: mentorshipInterests,
        achievements,
        is_available_for_mentorship: isAvailableForMentorship,
      });

      if (res.success) {
        setSuccessMessage('Alumni mentorship profile updated in cloud!');
        setTimeout(() => {
          onSave();
          onClose();
        }, 700);
      } else {
        setFormError(res.message || 'Unable to update profile.');
      }
    } catch (err: any) {
      setFormError(err.message || 'An unexpected error occurred while saving.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-2xl my-8 overflow-hidden animate-in zoom-in-95">
        {/* Modal Header */}
        <div className="p-6 bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600/80 flex items-center justify-center text-white">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Alumni Profile Management</h3>
              <p className="text-xs text-emerald-200">
                BEC ISE Alumni Network • Batch of {alumniProfile.graduation_year} (USN: {alumniProfile.usn})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-white/10 rounded-xl text-white/80 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Security Warning if Unauthorized */}
        {!isAuthorized ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <h3 className="text-base font-bold text-slate-900">Access Denied</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              You are not authorized to edit this alumni profile. Only the verified alumni owner or an authorized administrator may modify this information.
            </p>
            <button
              onClick={onClose}
              className="px-5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold rounded-xl transition"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
            {/* Status alerts */}
            {formError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2 animate-in fade-in">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {successMessage && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{successMessage}</span>
              </div>
            )}

            {/* Verification Status Banner */}
            <div className={`p-3 rounded-2xl border text-xs flex items-center justify-between ${
              alumniProfile.verification_status === 'approved'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : alumniProfile.verification_status === 'rejected'
                ? 'bg-red-50 border-red-200 text-red-800'
                : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}>
              <div className="flex items-center gap-2">
                {alumniProfile.verification_status === 'approved' ? (
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                ) : alumniProfile.verification_status === 'rejected' ? (
                  <XCircle className="w-4 h-4 text-red-600" />
                ) : (
                  <Clock className="w-4 h-4 text-amber-600" />
                )}
                <span>
                  <strong>Department Verification:</strong> {
                    alumniProfile.verification_status === 'approved'
                      ? 'Verified BEC ISE Alumni (Visible in mentor discovery)'
                      : alumniProfile.verification_status === 'rejected'
                      ? 'Verification Rejected by Faculty Coordinator'
                      : 'Pending review by BEC ISE Faculty Lead'
                  }
                </span>
              </div>
              <span className="font-bold uppercase text-[10px] tracking-wider px-2 py-0.5 rounded-full bg-white/80 shadow-2xs">
                {alumniProfile.verification_status}
              </span>
            </div>

            {/* Profile Photo Uploader */}
            <ProfilePhotoUploader
              currentPhotoUrl={photoUrl}
              userName={fullName}
              role="alumni"
              onPhotoSelected={(url) => setPhotoUrl(url)}
              onPhotoRemoved={() => setPhotoUrl(undefined)}
            />

            {/* Basic Info: Name & Email */}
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
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Email Address *</span>
                </label>
                <input
                  type="email"
                  required
                  placeholder="pooja.kulkarni@alumni.becbgk.edu"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>
            </div>

            {/* Academic Credentials: USN & Graduation Year */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  BEC Graduation USN
                </label>
                <input
                  type="text"
                  value={usn}
                  onChange={e => setUsn(e.target.value.toUpperCase())}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Graduation Year *
                </label>
                <input
                  type="number"
                  min="1970"
                  max="2030"
                  required
                  value={graduationYear}
                  onChange={e => setGraduationYear(Number(e.target.value))}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-slate-500" />
                  <span>Phone Number</span>
                </label>
                <input
                  type="tel"
                  placeholder="+91 98860 55443"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>
            </div>

            {/* Professional Info: Company, Job Role, Experience */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Current Company *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Google / Microsoft / Cisco"
                  value={company}
                  onChange={e => setCompany(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Job Role / Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Senior Software Engineer"
                  value={jobRole}
                  onChange={e => setJobRole(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Experience (Years) *
                </label>
                <input
                  type="number"
                  min="0"
                  max="50"
                  required
                  value={experience}
                  onChange={e => setExperience(Number(e.target.value))}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>
            </div>

            {/* Location & Social Links */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-500" />
                  <span>Current Location</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Bengaluru, India"
                  value={currentLocation}
                  onChange={e => setCurrentLocation(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                  <Linkedin className="w-3.5 h-3.5 text-blue-700" />
                  <span>LinkedIn Profile *</span>
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://linkedin.com/in/username"
                  value={linkedinUrl}
                  onChange={e => setLinkedinUrl(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                  <Github className="w-3.5 h-3.5 text-slate-700" />
                  <span>GitHub Profile</span>
                </label>
                <input
                  type="url"
                  placeholder="https://github.com/username"
                  value={githubUrl}
                  onChange={e => setGithubUrl(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>
            </div>

            {/* Technical Skills & Stack */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Technical Stack & Skills (Matched with student requirements) *
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  placeholder="e.g. Distributed Systems, Java, Kubernetes, System Design"
                  value={newSkill}
                  onChange={e => setNewSkill(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddSkill())}
                  className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
                <button
                  type="button"
                  onClick={handleAddSkill}
                  className="px-3 py-1.5 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-lg hover:bg-emerald-100 flex items-center gap-1 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 min-h-[30px]">
                {skills.map((s, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200"
                  >
                    {s}
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(s)}
                      className="hover:text-red-600 transition"
                      title="Remove skill"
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
                Industry Areas of Expertise
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  placeholder="e.g. Software Architecture, Placement Preparation, DevOps"
                  value={newExpertise}
                  onChange={e => setNewExpertise(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddExpertise())}
                  className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
                <button
                  type="button"
                  onClick={handleAddExpertise}
                  className="px-3 py-1.5 bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-200 flex items-center gap-1 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {expertise.map((exp, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 text-slate-800"
                  >
                    {exp}
                    <button
                      type="button"
                      onClick={() => handleRemoveExpertise(exp)}
                      className="hover:text-red-600 transition"
                      title="Remove expertise"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Mentorship Offerings */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mentorship Offerings & Focus Areas
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  placeholder="e.g. DSA & LeetCode prep, FAANG interview guidance, System Design"
                  value={newInterest}
                  onChange={e => setNewInterest(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddInterest())}
                  className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
                <button
                  type="button"
                  onClick={handleAddInterest}
                  className="px-3 py-1.5 bg-blue-50 text-blue-700 text-xs font-semibold rounded-lg hover:bg-blue-100 flex items-center gap-1 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {mentorshipInterests.map((mi, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200"
                  >
                    {mi}
                    <button
                      type="button"
                      onClick={() => handleRemoveInterest(mi)}
                      className="hover:text-red-600 transition"
                      title="Remove offering"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Availability & Achievements */}
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-emerald-950">Mentorship Availability</p>
                <p className="text-[11px] text-emerald-800">
                  Allow BEC ISE students to see you as available in Smart Mentor Matching.
                </p>
              </div>
              <input
                type="checkbox"
                checked={isAvailableForMentorship}
                onChange={(e) => setIsAvailableForMentorship(e.target.checked)}
                className="w-4 h-4 accent-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Professional Achievements & Awards
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  placeholder="e.g. AWS Certified Solutions Architect, Google Spot Award 2025"
                  value={newAchievement}
                  onChange={(e) => setNewAchievement(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddAchievement())}
                  className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
                <button
                  type="button"
                  onClick={handleAddAchievement}
                  className="px-3 py-1.5 bg-amber-50 text-amber-800 text-xs font-semibold rounded-lg hover:bg-amber-100 flex items-center gap-1 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {achievements.map((ach, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-amber-50 text-amber-900 border border-amber-200"
                  >
                    {ach}
                    <button
                      type="button"
                      onClick={() => handleRemoveAchievement(ach)}
                      className="hover:text-red-600 transition"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Professional Bio */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Professional Bio & Note to Students
              </label>
              <textarea
                rows={3}
                placeholder="Share your journey from BEC ISE to the software industry, what drives you, and how you wish to assist juniors..."
                value={bio}
                onChange={e => setBio(e.target.value)}
                className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden resize-none"
              />
            </div>

            {/* Actions */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">
                Connected to Supabase PostgreSQL database
              </span>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm transition flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSubmitting ? 'Saving Changes...' : 'Save Profile'}</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
