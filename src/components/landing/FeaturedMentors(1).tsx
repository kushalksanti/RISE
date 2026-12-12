import React, { useState } from 'react';
import { Briefcase, MapPin, CheckCircle, ArrowRight, Star, ExternalLink, Sparkles } from 'lucide-react';
import { db } from '../../lib/supabase';
import { AlumniProfile, Profile } from '../../types/database';
import { getInitials } from '../../lib/utils';

interface FeaturedMentorsProps {
  onSelectMentor: (mentor: AlumniProfile & { profile: Profile }) => void;
  onExploreAll: () => void;
  onRegisterAlumni?: () => void;
}

export const FeaturedMentors: React.FC<FeaturedMentorsProps> = ({
  onSelectMentor,
  onExploreAll,
  onRegisterAlumni,
}) => {
  const verifiedAlumni = db.getApprovedAlumni();

  return (
    <section className="py-16 lg:py-24 bg-slate-50 border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-semibold mb-2">
              <CheckCircle className="w-3.5 h-3.5 text-blue-600" />
              <span>Verified BEC ISE Alumni</span>
            </div>
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Meet Our Mentors
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Experienced graduates from the Department of Information Science & Engineering ready to guide you.
            </p>
          </div>
          <button
            onClick={onExploreAll}
            className="self-start md:self-auto text-sm font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 group"
          >
            <span>View All Mentors</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        {verifiedAlumni.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-3 shadow-xs">
            <CheckCircle className="w-10 h-10 text-emerald-500 mx-auto" />
            <h3 className="text-lg font-bold text-slate-900">No Verified Alumni Registered Yet</h3>
            <p className="text-xs sm:text-sm text-slate-500 max-w-lg mx-auto">
              Only real BEC ISE alumni verified by the Faculty Admin appear here. Use the Alumni Registration Link to submit your authentic profile for verification.
            </p>
            {onRegisterAlumni && (
              <button
                type="button"
                onClick={onRegisterAlumni}
                className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs"
              >
                <span>Register as Real Alumni</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {verifiedAlumni.slice(0, 3).map((alumni) => (
            <div
              key={alumni.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:shadow-md hover:border-blue-300 transition-all flex flex-col justify-between"
            >
              <div>
                {/* Header: Avatar, Name, Verification */}
                <div className="flex items-start gap-4 mb-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-blue-700 to-indigo-600 text-white font-bold text-base flex items-center justify-center shrink-0 shadow-sm">
                    {getInitials(alumni.profile.full_name)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-bold text-slate-900 text-base truncate">
                        {alumni.profile.full_name}
                      </h3>
                      <span title="Verified ISE Alumni">
                        <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                      </span>
                    </div>
                    <p className="text-xs font-medium text-blue-700">
                      {alumni.job_role}
                    </p>
                    <p className="text-xs text-slate-500 font-medium flex items-center gap-1 mt-0.5">
                      <Briefcase className="w-3 h-3 text-slate-400" />
                      <span>{alumni.company}</span>
                      <span className="text-slate-300">•</span>
                      <span>{alumni.experience} yrs exp</span>
                    </p>
                  </div>
                </div>

                {/* Batch and Department Tag */}
                <div className="flex flex-wrap gap-1.5 mb-3">
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                    Batch of {alumni.graduation_year}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700">
                    BEC ISE USN: {alumni.usn}
                  </span>
                </div>

                {/* Skills Preview */}
                <div className="mb-4">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    Core Technical Skills
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {alumni.skills.slice(0, 4).map((skill: string, sIdx: number) => (
                      <span
                        key={sIdx}
                        className="px-2 py-0.5 text-xs font-medium bg-slate-50 border border-slate-200 text-slate-700 rounded-md"
                      >
                        {skill}
                      </span>
                    ))}
                    {alumni.skills.length > 4 && (
                      <span className="px-1.5 py-0.5 text-[11px] text-slate-400 font-medium">
                        +{alumni.skills.length - 4} more
                      </span>
                    )}
                  </div>
                </div>

                {/* Mentorship Focus */}
                <div className="mb-4">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    Mentorship Areas
                  </p>
                  <p className="text-xs text-slate-600 line-clamp-2">
                    {alumni.mentorship_interests?.join(' • ') || alumni.expertise.join(' • ')}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-100 flex items-center gap-2">
                <button
                  onClick={() => onSelectMentor(alumni)}
                  className="flex-1 py-2 px-3 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition shadow-xs"
                >
                  View Profile & Connect
                </button>
                {alumni.linkedin_url && (
                  <a
                    href={alumni.linkedin_url}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 text-slate-400 hover:text-blue-700 hover:bg-slate-100 rounded-xl transition"
                    title="LinkedIn Profile"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
        )}
      </div>
    </section>
  );
};
