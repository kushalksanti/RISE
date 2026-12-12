import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  ExternalLink,
  Plus,
  Sparkles,
  Star,
  Trophy,
  Users,
  Video,
  X,
  Trash2,
} from 'lucide-react';
import { db } from '../../lib/supabase';
import { AlumniStory, EventWebinar, KnowledgeResource, UserRole } from '../../types/database';
import { formatDate } from '../../lib/utils';
import { UserAvatar } from '../common/UserAvatar';

interface CommunityHubProps {
  currentUser: {
    id: string;
    name: string;
    role: UserRole;
  };
  isVerifiedAlumni?: boolean;
  onNavigateTab?: (tab: string) => void;
}

export const CommunityHub: React.FC<CommunityHubProps> = ({
  currentUser,
  isVerifiedAlumni = false,
  onNavigateTab,
}) => {
  const isAlumni = currentUser.role === 'alumni';
  const isAdmin = currentUser.role === 'admin' || currentUser.role === 'faculty';
  const canPublish = (isAlumni && isVerifiedAlumni) || isAdmin;

  const [section, setSection] = useState<
    'hub' | 'stories' | 'library' | 'events' | 'recognition'
  >('hub');

  // Story modal
  const [showStoryModal, setShowStoryModal] = useState(false);
  const [storyTitle, setStoryTitle] = useState('');
  const [storyCategory, setStoryCategory] = useState<AlumniStory['category']>('Career Journey');
  const [storySummary, setStorySummary] = useState('');
  const [storyContent, setStoryContent] = useState('');
  const [storyTags, setStoryTags] = useState('Placements, BEC ISE, Engineering');

  // Knowledge resource modal
  const [showResourceModal, setShowResourceModal] = useState(false);
  const [resTitle, setResTitle] = useState('');
  const [resCategory, setResCategory] = useState<KnowledgeResource['category']>('DSA & Coding');
  const [resDesc, setResDesc] = useState('');
  const [resUrl, setResUrl] = useState('');
  const [resTags, setResTags] = useState('Notes, Prep, ISE');

  // Event modal
  const [showEventModal, setShowEventModal] = useState(false);
  const [evTitle, setEvTitle] = useState('');
  const [evSpeaker, setEvSpeaker] = useState(currentUser.name);
  const [evSpeakerRole, setEvSpeakerRole] = useState('BEC ISE Alumni Speaker');
  const [evType, setEvType] = useState<EventWebinar['event_type']>('Webinar');
  const [evDesc, setEvDesc] = useState('');
  const [evDate, setEvDate] = useState('');
  const [evLink, setEvLink] = useState('');
  const [evLocation, setEvLocation] = useState('Online / Google Meet');

  const stories = db.getStories();
  const resources = db.getKnowledgeResources();
  const events = db.getEvents();
  const leaderboard = db.getAlumniRecognitionStats();
  const stats = db.getStatistics();

  const handlePublishStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storyTitle.trim() || !storySummary.trim() || !storyContent.trim()) return;
    await db.createStory({
      title: storyTitle.trim(),
      category: storyCategory,
      summary: storySummary.trim(),
      content: storyContent.trim(),
      tags: storyTags.split(',').map((t) => t.trim()).filter(Boolean),
    });
    setStoryTitle('');
    setStorySummary('');
    setStoryContent('');
    setShowStoryModal(false);
    setSection('stories');
  };

  const handlePublishResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resTitle.trim() || !resDesc.trim()) return;
    await db.createKnowledgeResource({
      title: resTitle.trim(),
      category: resCategory,
      description: resDesc.trim(),
      resource_url: resUrl.trim() || undefined,
      tags: resTags.split(',').map((t) => t.trim()).filter(Boolean),
    });
    setResTitle('');
    setResDesc('');
    setResUrl('');
    setShowResourceModal(false);
    setSection('library');
  };

  const handlePublishEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evTitle.trim() || !evDesc.trim() || !evDate) return;
    await db.createEvent({
      title: evTitle.trim(),
      speaker_name: evSpeaker.trim(),
      speaker_role: evSpeakerRole.trim(),
      event_type: evType,
      description: evDesc.trim(),
      event_date: new Date(evDate).toISOString(),
      meeting_link: evLink.trim() || undefined,
      location: evLocation.trim(),
    });
    setEvTitle('');
    setEvDesc('');
    setEvLink('');
    setShowEventModal(false);
    setSection('events');
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation bar */}
      <div className="bg-white rounded-3xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 text-xs font-bold">
          {[
            { id: 'hub', label: 'Career Connection Hub' },
            { id: 'stories', label: `Success Stories (${stories.length})` },
            { id: 'library', label: `Knowledge Library (${resources.length})` },
            { id: 'events', label: `Events & Webinars (${events.length})` },
            { id: 'recognition', label: 'Alumni Recognition' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id as any)}
              className={`px-3.5 py-2 rounded-xl transition ${
                section === item.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {canPublish && (
          <div className="flex flex-wrap gap-2">
            {isAlumni && (
              <button
                type="button"
                onClick={() => setShowStoryModal(true)}
                className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Share Story</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowResourceModal(true)}
              className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-bold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Resource</span>
            </button>
            <button
              type="button"
              onClick={() => setShowEventModal(true)}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Host Event</span>
            </button>
          </div>
        )}
      </div>

      {/* 1. Career Connection Hub Overview */}
      {section === 'hub' && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-blue-950 via-indigo-900 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-sm">
            <span className="px-3 py-1 rounded-full bg-white/10 text-blue-200 text-[11px] font-bold uppercase tracking-wider">
              RISE-BEC Career Connection Hub
            </span>
            <h2 className="text-2xl font-black mt-3">
              Mentorship, Referrals & Skill-Based Alumni Networking
            </h2>
            <p className="text-xs sm:text-sm text-blue-100/90 mt-2 max-w-2xl leading-relaxed">
              Your central workspace connecting BEC ISE students, verified alumni mentors, job/internship referrals, mock interviews, career roadmaps, and department knowledge resources.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
              <div className="rounded-2xl bg-white/10 p-4 border border-white/10">
                <p className="text-[11px] text-blue-200 font-semibold">Verified Mentors</p>
                <p className="text-2xl font-black mt-1">{stats.verifiedAlumni}</p>
              </div>
              <div className="rounded-2xl bg-white/10 p-4 border border-white/10">
                <p className="text-[11px] text-blue-200 font-semibold">Open Referrals & Jobs</p>
                <p className="text-2xl font-black mt-1">{stats.openReferrals}</p>
              </div>
              <div className="rounded-2xl bg-white/10 p-4 border border-white/10">
                <p className="text-[11px] text-blue-200 font-semibold">Roadmaps & Notes</p>
                <p className="text-2xl font-black mt-1">{db.getRoadmaps().length + resources.length}</p>
              </div>
              <div className="rounded-2xl bg-white/10 p-4 border border-white/10">
                <p className="text-[11px] text-blue-200 font-semibold">Upcoming Events</p>
                <p className="text-2xl font-black mt-1">{events.length}</p>
              </div>
            </div>

            {onNavigateTab && (
              <div className="mt-6 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onNavigateTab('referrals')}
                  className="px-4 py-2 rounded-xl bg-white text-blue-900 text-xs font-bold hover:bg-blue-50 transition"
                >
                  Explore Referrals & Jobs
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('interviews')}
                  className="px-4 py-2 rounded-xl bg-indigo-500/30 border border-indigo-300/30 text-white text-xs font-bold hover:bg-indigo-500/40 transition"
                >
                  Book Mock Interview
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('roadmaps')}
                  className="px-4 py-2 rounded-xl bg-emerald-500/30 border border-emerald-300/30 text-white text-xs font-bold hover:bg-emerald-500/40 transition"
                >
                  Browse Career Roadmaps
                </button>
              </div>
            )}
          </div>

          {/* Quick Preview of Top Contributors & Upcoming Events */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-500" />
                  <span>Top Contributing Alumni</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setSection('recognition')}
                  className="text-xs font-semibold text-blue-600 hover:underline"
                >
                  View All
                </button>
              </div>
              {leaderboard.slice(0, 3).map((item, idx) => (
                <div
                  key={item.alumni.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200/70"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-amber-100 text-amber-800 text-xs font-black flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        {item.alumni.profile.full_name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {item.alumni.job_role} @ {item.alumni.company}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-emerald-700">{item.score} pts</span>
                </div>
              ))}
              {leaderboard.length === 0 && (
                <p className="text-xs text-slate-400 py-4 text-center">No verified alumni yet.</p>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-indigo-600" />
                  <span>Upcoming Webinars & Talks</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setSection('events')}
                  className="text-xs font-semibold text-blue-600 hover:underline"
                >
                  View All
                </button>
              </div>
              {events.slice(0, 3).map((ev) => (
                <div
                  key={ev.id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">{ev.title}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
                      {ev.event_type}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {ev.speaker_name} • {new Date(ev.event_date).toLocaleString()}
                  </p>
                </div>
              ))}
              {events.length === 0 && (
                <p className="text-xs text-slate-400 py-4 text-center">No events scheduled yet.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. Alumni Achievements & Success Stories */}
      {section === 'stories' && (
        <div className="space-y-4">
          {stories.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-xs text-slate-500">
              No alumni stories shared yet. Verified alumni can inspire juniors by sharing their journey!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {stories.map((st) => (
                <div
                  key={st.id}
                  className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-100 text-amber-800">
                        {st.category}
                      </span>
                      <h3 className="text-base font-bold text-slate-900 mt-1.5">{st.title}</h3>
                      <p className="text-xs text-slate-500">
                        {st.alumni_name} • {st.alumni_role} @ {st.alumni_company}
                      </p>
                    </div>
                    {st.alumni_id === currentUser.id && (
                      <button
                        type="button"
                        onClick={() => db.deleteStory(st.id)}
                        className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-blue-900 bg-blue-50/70 p-3 rounded-xl">
                    {st.summary}
                  </p>
                  <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                    {st.content}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(st.tags || []).map((t, i) => (
                      <span key={i} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px]">
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. Department Knowledge Library */}
      {section === 'library' && (
        <div className="space-y-4">
          {resources.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-xs text-slate-500">
              The Department Knowledge Library has no resources yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {resources.map((kr) => (
                <div
                  key={kr.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-indigo-100 text-indigo-800">
                        {kr.category}
                      </span>
                      {(kr.author_id === currentUser.id || isAdmin) && (
                        <button
                          type="button"
                          onClick={() => db.deleteKnowledgeResource(kr.id)}
                          className="p-1 rounded text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                      <BookOpen className="w-4 h-4 text-indigo-600 shrink-0" />
                      <span>{kr.title}</span>
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed">{kr.description}</p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-[11px] text-slate-400">By {kr.author_name}</span>
                    {kr.resource_url && (
                      <a
                        href={kr.resource_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 hover:underline font-bold flex items-center gap-1"
                      >
                        <span>Open Resource</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. Events & Webinars */}
      {section === 'events' && (
        <div className="space-y-4">
          {events.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-xs text-slate-500">
              No upcoming events or webinars published yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {events.map((ev) => {
                const regs = ev.registered_user_ids || [];
                const isRegistered = regs.includes(currentUser.id);
                return (
                  <div
                    key={ev.id}
                    className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800">
                          {ev.event_type}
                        </span>
                        <h3 className="text-base font-bold text-slate-900 mt-1.5">{ev.title}</h3>
                        <p className="text-xs font-semibold text-indigo-700">
                          Speaker: {ev.speaker_name} ({ev.speaker_role})
                        </p>
                      </div>
                      <span className="text-[11px] text-slate-500 flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        {regs.length} going
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">{ev.description}</p>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-xs text-slate-700 space-y-1">
                      <p className="flex items-center gap-1.5 font-semibold">
                        <Calendar className="w-3.5 h-3.5 text-blue-600" />
                        <span>{new Date(ev.event_date).toLocaleString()}</span>
                      </p>
                      {ev.location && <p>Location: {ev.location}</p>}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                      {ev.meeting_link ? (
                        <a
                          href={ev.meeting_link}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-bold flex items-center gap-1 hover:bg-indigo-100"
                        >
                          <Video className="w-3.5 h-3.5" />
                          <span>Join Link</span>
                        </a>
                      ) : (
                        <span />
                      )}

                      <button
                        type="button"
                        onClick={() => db.toggleEventRegistration(ev.id)}
                        className={`px-4 py-1.5 rounded-xl text-xs font-bold transition ${
                          isRegistered
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-blue-600 text-white hover:bg-blue-700'
                        }`}
                      >
                        {isRegistered ? 'Registered ✓ (Cancel)' : 'Register for Event'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 5. Alumni Contribution Recognition */}
      {section === 'recognition' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-5">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-500" />
              <span>BEC ISE Alumni Contribution Recognition</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Recognizing verified alumni who actively mentor students, share referrals, conduct mock interviews, and publish career roadmaps.
            </p>
          </div>

          {leaderboard.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">No verified alumni contributors yet.</p>
          ) : (
            <div className="space-y-3">
              {leaderboard.map((item, idx) => (
                <div
                  key={item.alumni.id}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`w-9 h-9 rounded-xl font-black text-sm flex items-center justify-center shrink-0 ${
                        idx === 0
                          ? 'bg-amber-400 text-amber-950'
                          : idx === 1
                          ? 'bg-slate-300 text-slate-900'
                          : idx === 2
                          ? 'bg-orange-200 text-orange-900'
                          : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      #{idx + 1}
                    </div>
                    <UserAvatar
                      profile={item.alumni.profile}
                      name={item.alumni.profile.full_name}
                      role="alumni"
                      size="md"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-slate-900">
                          {item.alumni.profile.full_name}
                        </h4>
                        {item.score >= 50 && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold flex items-center gap-1">
                            <Sparkles className="w-3 h-3" /> Top Mentor
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {item.alumni.job_role} @ {item.alumni.company} • Batch {item.alumni.graduation_year}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-700">
                    <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200">
                      {item.menteeCount} Mentees
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200">
                      {item.referralCount} Referrals
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200">
                      {item.interviewCount} Mocks
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200">
                      {item.roadmapCount + item.storyCount} Guides
                    </span>
                    {item.avgRating !== null && (
                      <span className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 flex items-center gap-1">
                        <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                        {item.avgRating} ({item.feedbackCount})
                      </span>
                    )}
                    <span className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold">
                      {item.score} pts
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      {showStoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="text-base font-bold">Share Alumni Achievement or Story</h3>
              <button type="button" onClick={() => setShowStoryModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handlePublishStory} className="p-6 space-y-3.5 text-xs">
              <div>
                <label className="font-semibold block mb-1">Title *</label>
                <input
                  required
                  value={storyTitle}
                  onChange={(e) => setStoryTitle(e.target.value)}
                  placeholder="e.g. From BEC ISE to Google Cloud: Lessons Learned"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Category *</label>
                <select
                  value={storyCategory}
                  onChange={(e) => setStoryCategory(e.target.value as any)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                >
                  <option value="Career Journey">Career Journey</option>
                  <option value="Achievement">Professional Achievement</option>
                  <option value="Placement Experience">Placement Experience</option>
                  <option value="Technical Accomplishment">Technical Accomplishment</option>
                  <option value="Advice">Advice for Juniors</option>
                </select>
              </div>
              <div>
                <label className="font-semibold block mb-1">Key Takeaway / Summary *</label>
                <input
                  required
                  value={storySummary}
                  onChange={(e) => setStorySummary(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Full Story & Advice *</label>
                <textarea
                  rows={4}
                  required
                  value={storyContent}
                  onChange={(e) => setStoryContent(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl resize-none"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Tags (comma-separated)</label>
                <input
                  value={storyTags}
                  onChange={(e) => setStoryTags(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowStoryModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold"
                >
                  Publish Story
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showResourceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="p-5 bg-indigo-900 text-white flex items-center justify-between">
              <h3 className="text-base font-bold">Add to Department Knowledge Library</h3>
              <button type="button" onClick={() => setShowResourceModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handlePublishResource} className="p-6 space-y-3.5 text-xs">
              <div>
                <label className="font-semibold block mb-1">Resource Title *</label>
                <input
                  required
                  value={resTitle}
                  onChange={(e) => setResTitle(e.target.value)}
                  placeholder="e.g. Complete OS & DBMS Interview Cheatsheet"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Category *</label>
                <select
                  value={resCategory}
                  onChange={(e) => setResCategory(e.target.value as any)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                >
                  <option value="DSA & Coding">DSA & Coding</option>
                  <option value="System Design">System Design</option>
                  <option value="Resume & Prep">Resume & Prep</option>
                  <option value="Core CS Notes">Core CS Notes</option>
                  <option value="Higher Studies">Higher Studies</option>
                  <option value="Projects">Projects</option>
                </select>
              </div>
              <div>
                <label className="font-semibold block mb-1">Description *</label>
                <textarea
                  rows={3}
                  required
                  value={resDesc}
                  onChange={(e) => setResDesc(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl resize-none"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Resource URL (Docs / GitHub / Drive)</label>
                <input
                  type="url"
                  value={resUrl}
                  onChange={(e) => setResUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Tags</label>
                <input
                  value={resTags}
                  onChange={(e) => setResTags(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowResourceModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
                >
                  Publish Resource
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEventModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="p-5 bg-emerald-900 text-white flex items-center justify-between">
              <h3 className="text-base font-bold">Publish Event / Webinar</h3>
              <button type="button" onClick={() => setShowEventModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handlePublishEvent} className="p-6 space-y-3.5 text-xs">
              <div>
                <label className="font-semibold block mb-1">Event Title *</label>
                <input
                  required
                  value={evTitle}
                  onChange={(e) => setEvTitle(e.target.value)}
                  placeholder="e.g. Cloud & Kubernetes Deep-Dive for Final Years"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold block mb-1">Speaker Name *</label>
                  <input
                    required
                    value={evSpeaker}
                    onChange={(e) => setEvSpeaker(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Speaker Role *</label>
                  <input
                    required
                    value={evSpeakerRole}
                    onChange={(e) => setEvSpeakerRole(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold block mb-1">Event Type *</label>
                  <select
                    value={evType}
                    onChange={(e) => setEvType(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="Webinar">Webinar</option>
                    <option value="Alumni Talk">Alumni Talk</option>
                    <option value="Workshop">Workshop</option>
                    <option value="Placement Prep">Placement Prep</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold block mb-1">Date & Time *</label>
                  <input
                    type="datetime-local"
                    required
                    value={evDate}
                    onChange={(e) => setEvDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>
              <div>
                <label className="font-semibold block mb-1">Meeting Link</label>
                <input
                  type="url"
                  value={evLink}
                  onChange={(e) => setEvLink(e.target.value)}
                  placeholder="https://meet.google.com/..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Location / Platform</label>
                <input
                  value={evLocation}
                  onChange={(e) => setEvLocation(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Description *</label>
                <textarea
                  rows={3}
                  required
                  value={evDesc}
                  onChange={(e) => setEvDesc(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl resize-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEventModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                >
                  Publish Event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
