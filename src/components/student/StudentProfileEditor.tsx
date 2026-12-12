import React, { useState } from 'react';
import { 
  X, 
  Save, 
  Plus, 
  AlertCircle, 
  CheckCircle2, 
  ShieldAlert, 
  GraduationCap, 
  Mail, 
  Phone, 
  Award, 
  Github, 
  Linkedin, 
  FileText,
  Trash2
} from 'lucide-react';
import { Profile, StudentProfile, StudentProject } from '../../types/database';
import { db } from '../../lib/supabase';
import { ProfilePhotoUploader } from '../common/ProfilePhotoUploader';

interface StudentProfileEditorProps {
  isOpen: boolean;
  onClose: () => void;
  profile: Profile;
  studentProfile: StudentProfile;
  onSave: () => void;
}

export const StudentProfileEditor: React.FC<StudentProfileEditorProps> = ({
  isOpen,
  onClose,
  profile,
  studentProfile,
  onSave,
}) => {
  // Check authorization
  const isAuthorized = db.canModifyProfile(profile.id);

  // Form State
  const [fullName, setFullName] = useState(profile.full_name);
  const [email, setEmail] = useState(profile.email);
  const [phone, setPhone] = useState(studentProfile.phone || profile.phone || '');
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(profile.profile_image);
  
  const [usn, setUsn] = useState(studentProfile.usn);
  const [semester, setSemester] = useState(studentProfile.semester);
  const [department, setDepartment] = useState(studentProfile.department || 'Information Science and Engineering');
  const [cgpa, setCgpa] = useState<string>(studentProfile.cgpa ? studentProfile.cgpa.toString() : '');
  const [githubUrl, setGithubUrl] = useState(studentProfile.github_url || '');
  const [linkedinUrl, setLinkedinUrl] = useState(studentProfile.linkedin_url || '');
  const [resumeUrl, setResumeUrl] = useState(studentProfile.resume_url || '');
  const [preferredCareerDomain, setPreferredCareerDomain] = useState(
    studentProfile.preferred_career_domain || ''
  );
  const [bio, setBio] = useState(studentProfile.bio || '');
  const [careerGoals, setCareerGoals] = useState(studentProfile.career_goals);
  const [projects, setProjects] = useState<StudentProject[]>(
    Array.isArray(studentProfile.projects) ? [...studentProfile.projects] : []
  );
  const [newProjTitle, setNewProjTitle] = useState('');
  const [newProjDesc, setNewProjDesc] = useState('');
  const [newProjTech, setNewProjTech] = useState('');
  const [newProjRepo, setNewProjRepo] = useState('');

  // Tag collections
  const [skills, setSkills] = useState<string[]>([...studentProfile.skills]);
  const [newSkill, setNewSkill] = useState('');

  const [interests, setInterests] = useState<string[]>([...studentProfile.interests]);
  const [newInterest, setNewInterest] = useState('');

  const [preferredAreas, setPreferredAreas] = useState<string[]>([
    ...(studentProfile.preferred_mentorship_areas || []),
  ]);
  const [newArea, setNewArea] = useState('');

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

  const handleAddInterest = () => {
    const val = newInterest.trim();
    if (val && !interests.includes(val)) {
      setInterests([...interests, val]);
      setNewInterest('');
    }
  };

  const handleRemoveInterest = (item: string) => {
    setInterests(interests.filter(i => i !== item));
  };

  const handleAddArea = () => {
    const val = newArea.trim();
    if (val && !preferredAreas.includes(val)) {
      setPreferredAreas([...preferredAreas, val]);
      setNewArea('');
    }
  };

  const handleRemoveArea = (item: string) => {
    setPreferredAreas(preferredAreas.filter(a => a !== item));
  };

  const handleAddProject = () => {
    if (!newProjTitle.trim()) return;
    setProjects([
      ...projects,
      {
        id: `proj_${Date.now()}`,
        title: newProjTitle.trim(),
        description: newProjDesc.trim(),
        techStack: newProjTech
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        repoUrl: newProjRepo.trim() || undefined,
      },
    ]);
    setNewProjTitle('');
    setNewProjDesc('');
    setNewProjTech('');
    setNewProjRepo('');
  };

  const handleRemoveProject = (id: string) => {
    setProjects(projects.filter((p) => p.id !== id));
  };

  // Submission & Validation
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccessMessage(null);

    // 1. Authorization Guard
    if (!isAuthorized) {
      setFormError('Security Violation: You do not have permission to modify this profile.');
      return;
    }

    // 2. Field Validations
    if (!fullName.trim()) {
      setFormError('Full name is required.');
      return;
    }

    if (!db.isValidEmail(email)) {
      setFormError('Please enter a valid email address (e.g., student@becbgk.edu).');
      return;
    }

    if (!usn.trim()) {
      setFormError('BEC USN is required.');
      return;
    }

    if (skills.length === 0) {
      setFormError('Please add at least one technical skill to power mentor recommendations.');
      return;
    }

    if (!careerGoals.trim()) {
      setFormError('Career goals and placement ambitions cannot be blank.');
      return;
    }

    if (cgpa && (isNaN(Number(cgpa)) || Number(cgpa) < 0 || Number(cgpa) > 10)) {
      setFormError('CGPA must be a valid number between 0.00 and 10.00.');
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await db.updateStudentProfile(profile.id, {
        full_name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        profile_image: photoUrl,
        usn: usn.toUpperCase().trim(),
        semester: Number(semester),
        department,
        cgpa: cgpa ? Number(cgpa) : undefined,
        career_goals: careerGoals.trim(),
        preferred_career_domain: preferredCareerDomain.trim(),
        skills,
        interests,
        preferred_mentorship_areas: preferredAreas,
        projects,
        github_url: githubUrl.trim(),
        linkedin_url: linkedinUrl.trim(),
        resume_url: resumeUrl.trim(),
        bio: bio.trim(),
      });

      if (res.success) {
        setSuccessMessage('Student profile, projects, and skills updated in cloud!');
        setTimeout(() => {
          onSave();
          onClose();
        }, 700);
      } else {
        setFormError(res.message || 'Failed to save profile.');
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
        <div className="p-6 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-700/80 flex items-center justify-center text-white">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Student Profile Management</h3>
              <p className="text-xs text-blue-200">
                Department of ISE • Basaveshwar Engineering College, Bagalkote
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
              You are not authorized to edit this student profile. Only the profile owner or an authorized department administrator may modify this information.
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

            {/* Profile Photo Uploader */}
            <ProfilePhotoUploader
              currentPhotoUrl={photoUrl}
              userName={fullName}
              role="student"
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
                  placeholder="e.g. Siddharth Hiremath"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-blue-600" />
                  <span>College / Email Address *</span>
                </label>
                <input
                  type="email"
                  required
                  placeholder="siddharth.2ba21is045@becbgk.edu"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>
            </div>

            {/* USN, Semester, Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  BEC USN *
                </label>
                <input
                  type="text"
                  required
                  placeholder="2BA21IS045"
                  value={usn}
                  onChange={e => setUsn(e.target.value.toUpperCase())}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Current Semester *
                </label>
                <select
                  value={semester}
                  onChange={e => setSemester(Number(e.target.value))}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden bg-white"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map(s => (
                    <option key={s} value={s}>{s}th Semester</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-slate-500" />
                  <span>Phone Number</span>
                </label>
                <input
                  type="tel"
                  placeholder="+91 94812 34567"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>
            </div>

            {/* Department & CGPA */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Academic Department
                </label>
                <input
                  type="text"
                  value={department}
                  onChange={e => setDepartment(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-200 bg-slate-50 text-slate-700 rounded-xl font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 text-amber-500" />
                  <span>Current CGPA</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="10"
                  placeholder="8.85"
                  value={cgpa}
                  onChange={e => setCgpa(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>
            </div>

            {/* Social / Portfolio Links */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                  <Github className="w-3.5 h-3.5 text-slate-700" />
                  <span>GitHub Profile URL</span>
                </label>
                <input
                  type="url"
                  placeholder="https://github.com/username"
                  value={githubUrl}
                  onChange={e => setGithubUrl(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                  <Linkedin className="w-3.5 h-3.5 text-blue-700" />
                  <span>LinkedIn Profile URL</span>
                </label>
                <input
                  type="url"
                  placeholder="https://linkedin.com/in/username"
                  value={linkedinUrl}
                  onChange={e => setLinkedinUrl(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>
            </div>

            {/* Technical Skills (Algorithm Driver) */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Technical Skills (Powers Rule-Based Mentor Recommendations) *
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  placeholder="e.g. Java, Python, React, Cloud Computing, DSA"
                  value={newSkill}
                  onChange={e => setNewSkill(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddSkill())}
                  className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
                <button
                  type="button"
                  onClick={handleAddSkill}
                  className="px-3 py-1.5 bg-blue-50 text-blue-700 text-xs font-semibold rounded-lg hover:bg-blue-100 flex items-center gap-1 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 min-h-[30px]">
                {skills.map((s, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-blue-50 text-blue-800 border border-blue-200"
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

            {/* Areas of Interest */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Areas of Interest
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  placeholder="e.g. Full Stack Development, Artificial Intelligence, System Design"
                  value={newInterest}
                  onChange={e => setNewInterest(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddInterest())}
                  className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
                <button
                  type="button"
                  onClick={handleAddInterest}
                  className="px-3 py-1.5 bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-200 flex items-center gap-1 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {interests.map((it, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 text-slate-800"
                  >
                    {it}
                    <button
                      type="button"
                      onClick={() => handleRemoveInterest(it)}
                      className="hover:text-red-600 transition"
                      title="Remove interest"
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
                Preferred Mentorship Areas
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  placeholder="e.g. DSA & LeetCode prep, FAANG interview guidance, Resume review"
                  value={newArea}
                  onChange={e => setNewArea(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddArea())}
                  className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
                <button
                  type="button"
                  onClick={handleAddArea}
                  className="px-3 py-1.5 bg-indigo-50 text-indigo-700 text-xs font-semibold rounded-lg hover:bg-indigo-100 flex items-center gap-1 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {preferredAreas.map((area, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200"
                  >
                    {area}
                    <button
                      type="button"
                      onClick={() => handleRemoveArea(area)}
                      className="hover:text-red-600 transition"
                      title="Remove area"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Career Domain, Resume & Projects */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Preferred Career Domain
                </label>
                <input
                  type="text"
                  placeholder="e.g. Backend Engineering, AI/ML, Cloud"
                  value={preferredCareerDomain}
                  onChange={(e) => setPreferredCareerDomain(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Resume Link (Google Drive / PDF URL)
                </label>
                <input
                  type="url"
                  placeholder="https://drive.google.com/..."
                  value={resumeUrl}
                  onChange={(e) => setResumeUrl(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Student Projects Showcase
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Project title"
                  value={newProjTitle}
                  onChange={(e) => setNewProjTitle(e.target.value)}
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                />
                <input
                  type="text"
                  placeholder="Tech stack (comma-separated)"
                  value={newProjTech}
                  onChange={(e) => setNewProjTech(e.target.value)}
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                />
                <input
                  type="text"
                  placeholder="Short project summary"
                  value={newProjDesc}
                  onChange={(e) => setNewProjDesc(e.target.value)}
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                />
                <div className="flex gap-2">
                  <input
                    type="url"
                    placeholder="GitHub repo URL (optional)"
                    value={newProjRepo}
                    onChange={(e) => setNewProjRepo(e.target.value)}
                    className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddProject}
                    className="px-3 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700"
                  >
                    Add
                  </button>
                </div>
              </div>
              {projects.length > 0 && (
                <div className="space-y-1.5">
                  {projects.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 truncate">{p.title}</p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {p.techStack.join(', ')} {p.description ? `• ${p.description}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveProject(p.id)}
                        className="text-rose-500 hover:text-rose-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Career Goals */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Career Goals & Placement Ambitions *
              </label>
              <textarea
                rows={2}
                required
                placeholder="Describe your target company types, placement objectives, and what you aim to achieve through alumni mentorship..."
                value={careerGoals}
                onChange={e => setCareerGoals(e.target.value)}
                className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden resize-none"
              />
            </div>

            {/* Student Bio */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Personal Bio / Summary
              </label>
              <textarea
                rows={2}
                placeholder="A brief intro about your academic background, passions, and extracurricular activities..."
                value={bio}
                onChange={e => setBio(e.target.value)}
                className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden resize-none"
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
                  className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm transition flex items-center gap-1.5 disabled:opacity-50"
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
