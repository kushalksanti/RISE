import React, { useMemo, useState } from 'react';
import {
  Map,
  Bookmark,
  BookmarkCheck,
  Plus,
  ExternalLink,
  Lightbulb,
  FolderGit2,
  X,
  Search,
  Trash2,
} from 'lucide-react';
import { db } from '../../lib/supabase';
import { RoadmapResource, UserRole } from '../../types/database';
import { formatDate } from '../../lib/utils';

interface CareerRoadmapsHubProps {
  currentUser: {
    id: string;
    name: string;
    role: UserRole;
  };
  isVerifiedAlumni?: boolean;
}

export const CareerRoadmapsHub: React.FC<CareerRoadmapsHubProps> = ({
  currentUser,
  isVerifiedAlumni = false,
}) => {
  const isAlumni = currentUser.role === 'alumni';
  const [filterMode, setFilterMode] = useState<'all' | 'saved'>('all');
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [skillsText, setSkillsText] = useState('Java, DSA, System Design, SQL');
  const [projectsText, setProjectsText] = useState('Distributed URL Shortener\nReal-time Chat Platform with WebSockets');
  const [resourcesText, setResourcesText] = useState('NeetCode 150 | https://neetcode.io | Practice\nSystem Design Primer | https://github.com/donnemartin/system-design-primer | Article');
  const [interviewAdvice, setInterviewAdvice] = useState('');
  const [experienceSummary, setExperienceSummary] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const roadmaps = db.getRoadmaps();
  const savedIds = db.getSavedRoadmapIds();

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return roadmaps.filter((rm) => {
      if (filterMode === 'saved' && !savedIds.includes(rm.id)) return false;
      if (!q) return true;
      return (
        rm.title.toLowerCase().includes(q) ||
        rm.target_role.toLowerCase().includes(q) ||
        (rm.required_skills || []).some((s) => s.toLowerCase().includes(q)) ||
        (rm.alumni_name || '').toLowerCase().includes(q)
      );
    });
  }, [roadmaps, savedIds, filterMode, search]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !targetRole.trim() || !interviewAdvice.trim()) return;

    const requiredSkills = skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const projectSuggestions = projectsText
      .split('\n')
      .map((p) => p.trim())
      .filter(Boolean);

    const learningResources: RoadmapResource[] = resourcesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [rTitle, rUrl, rType] = line.split('|').map((p) => p.trim());
        return {
          title: rTitle || 'Learning Resource',
          url: rUrl || '',
          type: (['Article', 'Video', 'Course', 'Practice', 'Book'].includes(rType)
            ? rType
            : 'Article') as RoadmapResource['type'],
        };
      });

    setSubmitting(true);
    const res = await db.createRoadmap({
      title: title.trim(),
      target_role: targetRole.trim(),
      required_skills: requiredSkills,
      learning_resources: learningResources,
      project_suggestions: projectSuggestions,
      interview_advice: interviewAdvice.trim(),
      experience_summary: experienceSummary.trim(),
    });
    setSubmitting(false);

    if (res.ok) {
      setTitle('');
      setTargetRole('');
      setInterviewAdvice('');
      setExperienceSummary('');
      setShowCreate(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <Map className="w-5 h-5 text-blue-600" />
            <span>Alumni Career Roadmaps</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Role-specific skill blueprints, project ideas, learning links, and interview strategies curated by BEC ISE alumni.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-3 py-1.5 rounded-lg transition ${
                filterMode === 'all' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              All Roadmaps ({roadmaps.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('saved')}
              className={`px-3 py-1.5 rounded-lg transition ${
                filterMode === 'saved' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              Saved ({savedIds.length})
            </button>
          </div>

          {isAlumni && (
            <button
              type="button"
              disabled={!isVerifiedAlumni}
              onClick={() => setShowCreate(true)}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition flex items-center gap-1.5 disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>Share Roadmap</span>
            </button>
          )}
        </div>
      </div>

      {/* Search */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by target role (SDE, Cloud Architect, ML Engineer), skill, or alumni..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-xs text-slate-500">
          {filterMode === 'saved'
            ? 'You have not saved any career roadmaps yet.'
            : 'No career roadmaps published yet.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filtered.map((rm) => {
            const isSaved = savedIds.includes(rm.id);
            const isOwner = rm.alumni_id === currentUser.id;
            return (
              <div
                key={rm.id}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-blue-100 text-blue-800">
                        Target: {rm.target_role}
                      </span>
                      <h3 className="text-base font-bold text-slate-900 mt-1.5">{rm.title}</h3>
                      <p className="text-xs text-slate-500">
                        By {rm.alumni_name} {rm.alumni_company ? `• ${rm.alumni_company}` : ''}{' '}
                        {rm.alumni_batch ? `• Batch ${rm.alumni_batch}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => db.toggleSaveRoadmap(rm.id)}
                        className={`p-2 rounded-xl border text-xs font-semibold transition ${
                          isSaved
                            ? 'bg-amber-50 border-amber-300 text-amber-700'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                        title={isSaved ? 'Remove from saved' : 'Save roadmap'}
                      >
                        {isSaved ? (
                          <BookmarkCheck className="w-4 h-4" />
                        ) : (
                          <Bookmark className="w-4 h-4" />
                        )}
                      </button>
                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => db.deleteRoadmap(rm.id)}
                          className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100"
                          title="Delete roadmap"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {rm.experience_summary && (
                    <p className="text-xs text-slate-600 leading-relaxed">{rm.experience_summary}</p>
                  )}

                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      Required Core Skills
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {(rm.required_skills || []).map((sk, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-0.5 rounded-lg text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>

                  {rm.project_suggestions && rm.project_suggestions.length > 0 && (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs space-y-1">
                      <p className="font-bold text-slate-800 flex items-center gap-1.5">
                        <FolderGit2 className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Recommended Projects</span>
                      </p>
                      <ul className="list-disc pl-4 text-slate-600 space-y-0.5">
                        {rm.project_suggestions.map((p, i) => (
                          <li key={i}>{p}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {rm.learning_resources && rm.learning_resources.length > 0 && (
                    <div className="space-y-1.5 text-xs">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Curated Learning Resources
                      </p>
                      <div className="space-y-1">
                        {rm.learning_resources.map((res, i) => (
                          <div
                            key={i}
                            className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-blue-50/70 border border-blue-100"
                          >
                            <span className="font-semibold text-blue-900 truncate">
                              [{res.type}] {res.title}
                            </span>
                            {res.url && (
                              <a
                                href={res.url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-blue-600 hover:underline flex items-center gap-1 shrink-0 font-semibold"
                              >
                                <span>Open</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 text-xs text-indigo-950 space-y-1">
                    <p className="font-bold flex items-center gap-1.5">
                      <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                      <span>Interview Preparation Advice</span>
                    </p>
                    <p className="leading-relaxed">{rm.interview_advice}</p>
                  </div>
                </div>

                <p className="text-[10px] text-slate-400 pt-2 border-t border-slate-100">
                  Published {formatDate(rm.created_at)}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Roadmap Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="p-5 bg-gradient-to-r from-blue-900 to-indigo-900 text-white flex items-center justify-between">
              <h3 className="text-base font-bold">Share Career Roadmap</h3>
              <button type="button" onClick={() => setShowCreate(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-3.5 max-h-[75vh] overflow-y-auto text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold block mb-1">Roadmap Title *</label>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Product-Based SDE Roadmap 2026"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Target Job Role *</label>
                  <input
                    required
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    placeholder="e.g. Backend Software Engineer"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>
              <div>
                <label className="font-semibold block mb-1">Required Skills (comma-separated) *</label>
                <input
                  required
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Project Suggestions (one per line)</label>
                <textarea
                  rows={2}
                  value={projectsText}
                  onChange={(e) => setProjectsText(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl resize-none"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">
                  Learning Resources (one per line: Title | URL | Type)
                </label>
                <textarea
                  rows={3}
                  value={resourcesText}
                  onChange={(e) => setResourcesText(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl resize-none font-mono text-[11px]"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Interview Preparation Advice *</label>
                <textarea
                  rows={2}
                  required
                  value={interviewAdvice}
                  onChange={(e) => setInterviewAdvice(e.target.value)}
                  placeholder="How to structure DSA prep, resume bullets, and system design rounds..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl resize-none"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Your Career Journey Summary</label>
                <textarea
                  rows={2}
                  value={experienceSummary}
                  onChange={(e) => setExperienceSummary(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl resize-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold"
                >
                  {submitting ? 'Publishing...' : 'Publish Roadmap'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
