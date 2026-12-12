import React from 'react';
import { X, CheckCircle, Briefcase, GraduationCap, Calendar, ExternalLink, Send, Award, Sparkles } from 'lucide-react';
import { AlumniProfile, Profile } from '../../types/database';
import { getInitials } from '../../lib/utils';

interface MentorProfileModalProps {
  mentor: (AlumniProfile & { profile: Profile }) | null;
  matchScore?: number;
  matchingSkills?: string[];
  recommendationReason?: string;
  onClose: () => void;
  onRequestMentorship: (mentor: AlumniProfile & { profile: Profile }) => void;
  hasActiveRequest?: boolean;
}

export const MentorProfileModal: React.FC<MentorProfileModalProps> = ({
  mentor,
  matchScore,
  matchingSkills = [],
  recommendationReason,
  onClose,
  onRequestMentorship,
  hasActiveRequest = false,
}) => {
  if (!mentor) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-2xl my-8 overflow-hidden animate-in zoom-in-95">
        {/* Banner */}
        <div className="h-28 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 relative p-6 flex justify-end items-start">
          <button
            onClick={onClose}
            className="p-1.5 bg-black/20 hover:bg-black/40 rounded-full text-white/90 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 pb-6 pt-0 relative">
          {/* Avatar and Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 -mt-12 mb-6">
            <div className="flex items-end gap-4">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-blue-700 to-indigo-600 text-white font-bold text-2xl flex items-center justify-center border-4 border-white shadow-md">
                {getInitials(mentor.profile.full_name)}
              </div>
              <div className="mb-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-bold text-slate-900">{mentor.profile.full_name}</h3>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                    <CheckCircle className="w-3.5 h-3.5" />
                    Verified Alumni
                  </span>
                </div>
                <p className="text-sm font-semibold text-blue-700">{mentor.job_role}</p>
                <p className="text-xs text-slate-500 font-medium">
                  {mentor.company} • {mentor.experience} years experience
                </p>
              </div>
            </div>

            {/* Match score pill if provided */}
            {matchScore !== undefined && (
              <div className="sm:self-center bg-blue-50 border border-blue-200 rounded-xl px-3 py-2 text-right">
                <div className="flex items-center gap-1.5 text-blue-800 font-bold text-sm">
                  <Sparkles className="w-4 h-4 text-blue-600" />
                  <span>{matchScore}% Match</span>
                </div>
                <p className="text-[10px] text-slate-500 font-medium">Based on your skills & goals</p>
              </div>
            )}
          </div>

          {/* Reason highlight */}
          {recommendationReason && (
            <div className="mb-6 p-3 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-blue-900 flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <span>
                <strong>Why Recommended:</strong> {recommendationReason}
              </span>
            </div>
          )}

          {/* Details Grid */}
          <div className="space-y-5 text-xs text-slate-700">
            {/* Academic Credentials */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Department</span>
                <span className="font-semibold text-slate-800">ISE (BEC Bagalkote)</span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Class of</span>
                <span className="font-semibold text-slate-800">Graduated {mentor.graduation_year}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Graduation USN</span>
                <span className="font-semibold font-mono text-slate-800">{mentor.usn}</span>
              </div>
            </div>

            {/* Technical Skills */}
            <div>
              <h4 className="font-bold text-slate-900 mb-2 uppercase text-[11px] tracking-wider">
                Technical Skills & Tools
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {mentor.skills.map((skill, idx) => {
                  const isMatched = matchingSkills.includes(skill);
                  return (
                    <span
                      key={idx}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium border ${
                        isMatched
                          ? 'bg-blue-100/80 text-blue-900 border-blue-300 font-semibold'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      {isMatched && '✓ '}
                      {skill}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Areas of Expertise */}
            <div>
              <h4 className="font-bold text-slate-900 mb-2 uppercase text-[11px] tracking-wider">
                Industry Expertise
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {mentor.expertise.map((exp, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 text-slate-800"
                  >
                    {exp}
                  </span>
                ))}
              </div>
            </div>

            {/* Mentorship Interests */}
            <div>
              <h4 className="font-bold text-slate-900 mb-2 uppercase text-[11px] tracking-wider">
                Available Guidance Areas
              </h4>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                {mentor.mentorship_interests && mentor.mentorship_interests.length > 0 ? (
                  <ul className="list-disc list-inside space-y-1 text-slate-600">
                    {mentor.mentorship_interests.map((mi, idx) => (
                      <li key={idx}>{mi}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-slate-500">
                    Open to technical interview preparation, LeetCode practice, and career roadmaps.
                  </p>
                )}
              </div>
            </div>

            {/* Verification Note */}
            {mentor.verification_notes && (
              <div className="text-[11px] text-slate-500 italic border-l-2 border-emerald-500 pl-3">
                Faculty Verification Note: {mentor.verification_notes}
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="mt-8 pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
            {mentor.linkedin_url ? (
              <a
                href={mentor.linkedin_url}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 rounded-xl transition flex items-center gap-1.5"
              >
                <ExternalLink className="w-4 h-4" />
                <span>LinkedIn Profile</span>
              </a>
            ) : <div />}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
              >
                Close
              </button>
              <button
                type="button"
                disabled={hasActiveRequest}
                onClick={() => {
                  onClose();
                  onRequestMentorship(mentor);
                }}
                className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm transition flex items-center gap-1.5 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{hasActiveRequest ? 'Request Already Sent' : 'Request Mentorship'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
