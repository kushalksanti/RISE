import React, { useState } from 'react';
import { Search, Filter, CheckCircle, Briefcase, ExternalLink, Send, Sparkles } from 'lucide-react';
import { db } from '../../lib/supabase';
import { AlumniProfile, Profile } from '../../types/database';
import { getInitials } from '../../lib/utils';
import { MentorProfileModal } from '../student/MentorProfileModal';

interface MentorsExplorerPageProps {
  onConnectRequest: (mentor: AlumniProfile & { profile: Profile }) => void;
}

export const MentorsExplorerPage: React.FC<MentorsExplorerPageProps> = ({ onConnectRequest }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSkill, setSelectedSkill] = useState('');
  const [selectedCompany, setSelectedCompany] = useState('');
  const [selectedGradYear, setSelectedGradYear] = useState('');
  const [selectedMentorForView, setSelectedMentorForView] = useState<(AlumniProfile & { profile: Profile }) | null>(null);

  const verifiedAlumni = db.getApprovedAlumni();

  const allSkills = Array.from(new Set(verifiedAlumni.flatMap(a => a.skills))).sort();
  const allCompanies = Array.from(new Set(verifiedAlumni.map(a => a.company))).sort();
  const allGradYears = Array.from(new Set(verifiedAlumni.map(a => a.graduation_year))).sort((a, b) => b - a);

  const filteredAlumni = verifiedAlumni.filter(a => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = !q || (
      a.profile.full_name.toLowerCase().includes(q) ||
      a.company.toLowerCase().includes(q) ||
      a.job_role.toLowerCase().includes(q) ||
     a.skills.some((s: string) => s.toLowerCase().includes(q)) ||
a.expertise.some((e: string) => e.toLowerCase().includes(q)) ||
      a.graduation_year.toString().includes(q)
    );

    const matchesSkill = !selectedSkill || a.skills.includes(selectedSkill);
    const matchesCompany = !selectedCompany || a.company === selectedCompany;
    const matchesYear = !selectedGradYear || a.graduation_year.toString() === selectedGradYear;

    return matchesSearch && matchesSkill && matchesCompany && matchesYear;
  });

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-semibold">
            <CheckCircle className="w-3.5 h-3.5 text-blue-600" />
            <span>Verified BEC ISE Alumni Directory</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Explore Verified Alumni Mentors
          </h1>
          <p className="text-sm text-slate-600">
            Browse verified graduates from the Department of Information Science and Engineering working across software architecture, cloud platforms, AI, and cybersecurity.
          </p>
        </div>

        {/* Filter Controls */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search by name, company, skill..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>

            <select
              value={selectedSkill}
              onChange={e => setSelectedSkill(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden bg-white"
            >
              <option value="">All Technical Skills</option>
              {allSkills.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            <select
              value={selectedCompany}
              onChange={e => setSelectedCompany(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden bg-white"
            >
              <option value="">All Companies</option>
              {allCompanies.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <select
              value={selectedGradYear}
              onChange={e => setSelectedGradYear(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden bg-white"
            >
              <option value="">All Graduation Years</option>
              {allGradYears.map(y => (
                <option key={y} value={y.toString()}>Batch of {y}</option>
              ))}
            </select>
          </div>

          {(searchQuery || selectedSkill || selectedCompany || selectedGradYear) && (
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
              <span className="text-slate-500">
                Found {filteredAlumni.length} of {verifiedAlumni.length} verified mentors
              </span>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedSkill('');
                  setSelectedCompany('');
                  setSelectedGradYear('');
                }}
                className="text-blue-600 hover:underline font-semibold"
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>

        {/* Mentors Grid */}
        {filteredAlumni.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
            <Search className="w-12 h-12 text-slate-300 mx-auto mb-1" />
            <h3 className="text-base font-bold text-slate-800">
              {verifiedAlumni.length === 0
                ? 'No Verified Alumni Registered Yet'
                : 'No Mentors Match Selected Filters'}
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
              {verifiedAlumni.length === 0
                ? 'Only real BEC ISE alumni who register and receive Faculty Admin approval appear in this directory.'
                : 'Try adjusting your search criteria or resetting filters to browse all verified BEC ISE alumni.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredAlumni.map(alumni => (
              <div
                key={alumni.id}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-blue-700 to-indigo-600 text-white font-bold text-base flex items-center justify-center shrink-0">
                        {getInitials(alumni.profile.full_name)}
                      </div>
                      <div>
                        <div className="flex items-center gap-1">
                          <h3 className="font-bold text-slate-900 text-base">
                            {alumni.profile.full_name}
                          </h3>
                          <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                        </div>
                        <p className="text-xs font-semibold text-blue-700">
                          {alumni.job_role}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 mb-4 text-xs text-slate-600">
                    <p className="flex items-center gap-1.5 font-medium">
                      <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                      <span>{alumni.company} • {alumni.experience} yrs experience</span>
                    </p>
                    <p className="text-[11px] text-slate-500">
                      BEC ISE Batch of {alumni.graduation_year} (USN: {alumni.usn})
                    </p>
                  </div>

                  <div className="mb-4">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      Core Skills:
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {alumni.skills.map((s: string, idx: number) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 text-xs font-medium bg-slate-50 border border-slate-200 text-slate-700 rounded-md"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  {alumni.mentorship_interests && alumni.mentorship_interests.length > 0 && (
                    <div className="mb-4">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                        Mentorship Guidance:
                      </p>
                      <p className="text-xs text-slate-600 line-clamp-2">
                        {alumni.mentorship_interests.join(' • ')}
                      </p>
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center gap-2">
                  <button
                    onClick={() => setSelectedMentorForView(alumni)}
                    className="py-2 px-3 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
                  >
                    View Details
                  </button>
                  <button
                    onClick={() => onConnectRequest(alumni)}
                    className="flex-1 py-2 px-3 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition shadow-xs flex items-center justify-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Connect</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedMentorForView && (
        <MentorProfileModal
          mentor={selectedMentorForView}
          onClose={() => setSelectedMentorForView(null)}
          onRequestMentorship={m => {
            setSelectedMentorForView(null);
            onConnectRequest(m);
          }}
        />
      )}
    </div>
  );
};
