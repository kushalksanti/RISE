import React, { useState } from 'react';
import { 
  X, 
  Save, 
  Plus, 
  AlertCircle, 
  CheckCircle2, 
  ShieldAlert, 
  Shield, 
  Mail, 
  Phone, 
  MapPin, 
  Clock, 
  GraduationCap, 
  Linkedin, 
  BookOpen, 
  Award,
  Building2
} from 'lucide-react';
import { Profile, FacultyProfile } from '../../types/database';
import { db } from '../../lib/supabase';
import { ProfilePhotoUploader } from '../common/ProfilePhotoUploader';

interface FacultyProfileEditorProps {
  isOpen: boolean;
  onClose: () => void;
  profile: Profile;
  facultyProfile?: FacultyProfile | null;
  onSave: () => void;
}

export const FacultyProfileEditor: React.FC<FacultyProfileEditorProps> = ({
  isOpen,
  onClose,
  profile,
  facultyProfile,
  onSave,
}) => {
  // Check authorization
  const isAuthorized = db.canModifyProfile(profile.id);

  // Form State
  const [fullName, setFullName] = useState(profile.full_name);
  const [email, setEmail] = useState(profile.email);
  const [phone, setPhone] = useState(facultyProfile?.phone || profile.phone || '+91 8354 234060');
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(profile.profile_image);

  const [facultyId, setFacultyId] = useState(facultyProfile?.faculty_id || 'BEC-ISE-FAC-01');
  const [department, setDepartment] = useState(facultyProfile?.department || 'Department of Information Science and Engineering');
  const [designation, setDesignation] = useState(facultyProfile?.designation || 'Associate Professor & Mentorship Lead');
  const [qualification, setQualification] = useState(facultyProfile?.qualification || 'Ph.D. in Computer Science & Engineering, M.Tech (VTU)');
  const [experience, setExperience] = useState<number>(facultyProfile?.experience !== undefined ? facultyProfile.experience : 16);
  const [officeLocation, setOfficeLocation] = useState(facultyProfile?.office_location || 'Room 204, ISE Department, BEC Campus, Bagalkote');
  const [officeHours, setOfficeHours] = useState(facultyProfile?.office_hours || 'Monday – Friday, 2:30 PM – 5:00 PM');
  const [linkedinUrl, setLinkedinUrl] = useState(facultyProfile?.linkedin_url || 'https://linkedin.com/in/dr-bharati-m-bec');
  const [bio, setBio] = useState(facultyProfile?.bio || 'Serving the Department of Information Science and Engineering at BEC Bagalkote for over 16 years. Leading the RISE Mentorship Cell to ensure our students receive structured, verified guidance from alumni.');

  // Specialization tags
  const [specializations, setSpecializations] = useState<string[]>(
    facultyProfile?.specialization && facultyProfile.specialization.length > 0
      ? [...facultyProfile.specialization]
      : ['Distributed Computing', 'Cloud Architecture', 'Machine Learning Applications', 'Accreditation & Placements']
  );
  const [newSpec, setNewSpec] = useState('');

  // Status & Validation
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccessMessage(null);

    // 1. Authorization Guard
    if (!isAuthorized) {
      setFormError('Security Violation: You do not have permission to modify this faculty profile.');
      return;
    }

    // 2. Field Validations
    if (!fullName.trim()) {
      setFormError('Faculty name is required.');
      return;
    }

    if (!db.isValidEmail(email)) {
      setFormError('Please enter a valid official email address.');
      return;
    }

    if (!facultyId.trim()) {
      setFormError('Faculty employee ID is required.');
      return;
    }

    if (!designation.trim()) {
      setFormError('Academic designation is required.');
      return;
    }

    if (!qualification.trim()) {
      setFormError('Highest academic qualification is required.');
      return;
    }

    if (linkedinUrl && !linkedinUrl.toLowerCase().includes('linkedin.com/')) {
      setFormError('Please enter a valid LinkedIn URL (e.g., https://linkedin.com/in/username).');
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await db.updateFacultyProfile(profile.id, {
        full_name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        profile_image: photoUrl,
        faculty_id: facultyId.trim(),
        department: department.trim(),
        designation: designation.trim(),
        qualification: qualification.trim(),
        experience: Number(experience),
        office_location: officeLocation.trim(),
        office_hours: officeHours.trim(),
        linkedin_url: linkedinUrl.trim(),
        bio: bio.trim(),
        specialization: specializations,
      });

      if (res.success) {
        setSuccessMessage('Faculty profile updated in cloud!');
        setTimeout(() => {
          onSave();
          onClose();
        }, 700);
      } else {
        setFormError(res.message || 'Could not update faculty profile.');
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
        <div className="p-6 bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-700/80 flex items-center justify-center text-white">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Faculty Profile Management</h3>
              <p className="text-xs text-purple-200">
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
              You are not authorized to edit this faculty profile. Only the authorized faculty member or department lead may modify this information.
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
              role="faculty"
              onPhotoSelected={(url) => setPhotoUrl(url)}
              onPhotoRemoved={() => setPhotoUrl(undefined)}
            />

            {/* Basic Info: Name & Email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Faculty Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. Bharati M."
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-purple-600" />
                  <span>Official Email Address *</span>
                </label>
                <input
                  type="email"
                  required
                  placeholder="admin@becbgk.edu"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                />
              </div>
            </div>

            {/* Faculty ID, Designation, Experience */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Faculty Employee ID *
                </label>
                <input
                  type="text"
                  required
                  placeholder="BEC-ISE-FAC-01"
                  value={facultyId}
                  onChange={e => setFacultyId(e.target.value.toUpperCase())}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-hidden font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Academic Designation *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Associate Professor & Mentorship Lead"
                  value={designation}
                  onChange={e => setDesignation(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 text-amber-500" />
                  <span>Experience (Years) *</span>
                </label>
                <input
                  type="number"
                  min="0"
                  max="50"
                  required
                  value={experience}
                  onChange={e => setExperience(Number(e.target.value))}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                />
              </div>
            </div>

            {/* Department & Highest Qualification */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Department
                </label>
                <input
                  type="text"
                  value={department}
                  onChange={e => setDepartment(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-200 bg-slate-50 text-slate-700 rounded-xl font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                  <GraduationCap className="w-3.5 h-3.5 text-purple-600" />
                  <span>Highest Qualification *</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ph.D. in Computer Science & Engineering, M.Tech"
                  value={qualification}
                  onChange={e => setQualification(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                />
              </div>
            </div>

            {/* Office Location, Office Hours, Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-500" />
                  <span>Office Location</span>
                </label>
                <input
                  type="text"
                  placeholder="Room 204, ISE Department, BEC Campus"
                  value={officeLocation}
                  onChange={e => setOfficeLocation(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-slate-500" />
                  <span>Office / Mentorship Hours</span>
                </label>
                <input
                  type="text"
                  placeholder="Mon - Fri: 2:30 PM - 5:00 PM"
                  value={officeHours}
                  onChange={e => setOfficeHours(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-slate-500" />
                  <span>Department Phone / Ext</span>
                </label>
                <input
                  type="tel"
                  placeholder="+91 8354 234060"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                />
              </div>
            </div>

            {/* LinkedIn / Academic URL */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                <Linkedin className="w-3.5 h-3.5 text-blue-700" />
                <span>LinkedIn / Google Scholar / Faculty Profile URL</span>
              </label>
              <input
                type="url"
                placeholder="https://linkedin.com/in/dr-bharati-m-bec"
                value={linkedinUrl}
                onChange={e => setLinkedinUrl(e.target.value)}
                className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
              />
            </div>

            {/* Research & Mentorship Specialization */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Areas of Research, Teaching & Mentorship Specialization
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  placeholder="e.g. Distributed Systems, Machine Learning, Cloud Architecture"
                  value={newSpec}
                  onChange={e => setNewSpec(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddSpec())}
                  className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                />
                <button
                  type="button"
                  onClick={handleAddSpec}
                  className="px-3 py-1.5 bg-purple-50 text-purple-700 text-xs font-semibold rounded-lg hover:bg-purple-100 flex items-center gap-1 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 min-h-[30px]">
                {specializations.map((spec, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-purple-50 text-purple-800 border border-purple-200"
                  >
                    {spec}
                    <button
                      type="button"
                      onClick={() => handleRemoveSpec(spec)}
                      className="hover:text-red-600 transition"
                      title="Remove specialization"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Faculty Bio / Mentorship Mission */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Faculty Bio & Mentorship Mission Statement
              </label>
              <textarea
                rows={3}
                placeholder="Share your academic mission, mentorship guidance message for ISE students, and department goals..."
                value={bio}
                onChange={e => setBio(e.target.value)}
                className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-hidden resize-none"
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
                  className="px-5 py-2 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-sm transition flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSubmitting ? 'Saving Changes...' : 'Save Faculty Profile'}</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
