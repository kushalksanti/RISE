import React, { useState } from 'react';
import { 
  GraduationCap, 
  Search, 
  Filter, 
  Sparkles, 
  Send, 
  CheckCircle, 
  Clock, 
  XCircle, 
  Target, 
  Users, 
  BookOpen, 
  Edit3, 
  ExternalLink,
  ChevronRight,
  Briefcase,
  User,
  Mail,
  Phone,
  Award,
  Github,
  Linkedin,
  FileText,
  MessageSquare,
  Bell,
  Video
} from 'lucide-react';
import { db, getDirectThreadId, getThreadsForUser } from '../../lib/supabase';
import { Profile, StudentProfile, AlumniProfile, MentorshipRequest, MentorshipConnection } from '../../types/database';
import { rankMentorsForStudent, calculateMentorMatch } from '../../lib/matching';
import { formatDate, getScoreColor } from '../../lib/utils';
import { UserAvatar } from '../common/UserAvatar';
import { MentorProfileModal } from './MentorProfileModal';
import { RequestMentorshipModal } from './RequestMentorshipModal';
import { StudentGoalsTracker } from './StudentGoalsTracker';
import { StudentProfileEditor } from './StudentProfileEditor';
import { MentorshipChatModal } from '../MentorshipChatModal';
import { MessagingCenter } from '../messaging/MessagingCenter';
import { ActiveCallSession, VideoCallStudio } from '../messaging/VideoCallStudio';
import { ReferralsHub } from '../career/ReferralsHub';
import { MockInterviewsHub } from '../career/MockInterviewsHub';
import { CareerRoadmapsHub } from '../career/CareerRoadmapsHub';
import { CommunityHub } from '../career/CommunityHub';
import { Star, Trash2, Map, Compass, FolderGit2 } from 'lucide-react';

interface StudentDashboardProps {
  currentUser: {
    profile: Profile;
    studentProfile: StudentProfile;
  };
  initialChatConnectionId?: string | null;
  openMessagesSignal?: number;
  onConsumeChatFocus?: () => void;
  onStartCall?: (session: ActiveCallSession) => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  currentUser,
  initialChatConnectionId,
  openMessagesSignal,
  onConsumeChatFocus,
  onStartCall,
}) => {
  const { profile, studentProfile } = currentUser;

  // Tabs: 'recommendations' | 'search' | 'requests' | 'connections' | 'messages' | 'goals' | 'referrals' | 'interviews' | 'roadmaps' | 'hub' | 'profile'
  const [activeTab, setActiveTab] = useState<
    | 'recommendations'
    | 'search'
    | 'requests'
    | 'connections'
    | 'messages'
    | 'goals'
    | 'referrals'
    | 'interviews'
    | 'roadmaps'
    | 'hub'
    | 'profile'
  >(initialChatConnectionId || (openMessagesSignal && openMessagesSignal > 0) ? 'messages' : 'recommendations');
  const [feedbackConn, setFeedbackConn] = useState<MentorshipConnection | null>(null);
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackAreas, setFeedbackAreas] = useState('DSA Guidance, Resume Review, Mock Interview');
  const [focusedConnectionId, setFocusedConnectionId] = useState<string | null>(
    initialChatConnectionId || null
  );
  const [localCall, setLocalCall] = useState<ActiveCallSession | null>(null);

  React.useEffect(() => {
    if (initialChatConnectionId) {
      setFocusedConnectionId(initialChatConnectionId);
      setActiveTab('messages');
      onConsumeChatFocus?.();
    }
  }, [initialChatConnectionId]);

  React.useEffect(() => {
    if (openMessagesSignal && openMessagesSignal > 0) {
      setActiveTab('messages');
    }
  }, [openMessagesSignal]);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSkillFilter, setSelectedSkillFilter] = useState('');
  const [selectedCompanyFilter, setSelectedCompanyFilter] = useState('');
  const [selectedGradYearFilter, setSelectedGradYearFilter] = useState('');

  // Modals
  const [selectedMentorForView, setSelectedMentorForView] = useState<(AlumniProfile & { profile: Profile }) | null>(null);
  const [selectedMentorForRequest, setSelectedMentorForRequest] = useState<(AlumniProfile & { profile: Profile }) | null>(null);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);

  // Active mentorship chat modal state (student <-> mentor or student <-> admin)
  const [activeChat, setActiveChat] = useState<{
    connectionId: string;
    title: string;
    receiverId: string;
  } | null>(null);

  // Data fetching from db
  const allApprovedAlumni = db.getApprovedAlumni();
  const rankedMentors = rankMentorsForStudent(studentProfile, allApprovedAlumni);
  const allRequests = db.getRequests().filter(r => r.student_id === profile.id);
  const myConnections = db.getConnections().filter(c => c.student_id === profile.id);
  const myThreads = getThreadsForUser(profile.id, 'student');
  const unreadMessagesCount = myThreads.reduce((sum, t) => sum + t.unreadCount, 0);
  const unreadMessageNotifs = db
    .getNotifications(profile.id, 'student')
    .filter((n) => !n.is_read && (n.type === 'message' || n.type === 'call'));

  // Distinct values for filters
  const allSkills = Array.from(new Set(allApprovedAlumni.flatMap(a => a.skills))).sort();
  const allCompanies = Array.from(new Set(allApprovedAlumni.map(a => a.company))).sort();
  const allGradYears = Array.from(new Set(allApprovedAlumni.map(a => a.graduation_year))).sort((a, b) => b - a);

  // Filtered Alumni for Search Tab
  const filteredAlumni = allApprovedAlumni.filter(alumni => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = !q || (
      alumni.profile.full_name.toLowerCase().includes(q) ||
      alumni.company.toLowerCase().includes(q) ||
      alumni.job_role.toLowerCase().includes(q) ||
      alumni.skills.some((s: string) => s.toLowerCase().includes(q)) ||
      alumni.expertise.some((e: string) => e.toLowerCase().includes(q)) || 
      alumni.graduation_year.toString().includes(q)
    );

    const matchesSkill = !selectedSkillFilter || alumni.skills.includes(selectedSkillFilter);
    const matchesCompany = !selectedCompanyFilter || alumni.company === selectedCompanyFilter;
    const matchesGradYear = !selectedGradYearFilter || alumni.graduation_year.toString() === selectedGradYearFilter;

    return matchesSearch && matchesSkill && matchesCompany && matchesGradYear;
  });

  const hasActiveRequest = (alumniId: string) => {
    return allRequests.some(
      r => r.alumni_id === alumniId && (r.status === 'pending' || r.status === 'accepted')
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Welcome & Student Profile Header Card */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-4">
              <UserAvatar
                src={profile.profile_image}
                name={profile.full_name}
                role="student"
                size="xl"
                className="shadow-md border-2 border-white ring-2 ring-blue-500/20"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                    Welcome back, {profile.full_name}!
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
                    BEC ISE Student
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-medium mt-1">
                  USN: <span className="font-mono text-slate-700 font-semibold">{studentProfile.usn}</span> • {studentProfile.semester}th Semester • {studentProfile.department}
                </p>
                <p className="text-xs text-slate-600 mt-2 max-w-2xl italic">
                  "{studentProfile.career_goals}"
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start lg:self-center">
              <button
                type="button"
                onClick={() =>
                  setActiveChat({
                    connectionId: `admin-support-${profile.id}`,
                    title: 'Message Faculty / Admin Coordinator',
                    receiverId: 'admin',
                  })
                }
                className="px-3.5 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl transition flex items-center gap-1.5"
              >
                <MessageSquare className="w-4 h-4 text-indigo-600" />
                <span>Message Admin</span>
              </button>
              <button
                onClick={() => setActiveTab('profile')}
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition flex items-center gap-1.5"
              >
                <User className="w-4 h-4 text-slate-600" />
                <span>View Profile</span>
              </button>
              <button
                onClick={() => setIsEditProfileOpen(true)}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition flex items-center gap-1.5"
              >
                <Edit3 className="w-4 h-4" />
                <span>Edit Profile & Photo</span>
              </button>
            </div>
          </div>

          {/* Student Skills & Interests Tags */}
          <div className="mt-6 pt-6 border-t border-slate-100 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-1">
              Your Skills:
            </span>
            {studentProfile.skills.map((s, idx) => (
              <span
                key={idx}
                className="px-2.5 py-0.5 rounded-lg text-xs font-medium bg-blue-50 text-blue-800 border border-blue-200"
              >
                {s}
              </span>
            ))}
            <span className="text-slate-300 mx-2">•</span>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-1">
              Interests:
            </span>
            {studentProfile.interests.map((it, idx) => (
              <span
                key={idx}
                className="px-2.5 py-0.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-700"
              >
                {it}
              </span>
            ))}
          </div>
        </div>

        {/* Unread Message / Call Alert Banner for Student */}
        {unreadMessageNotifs.length > 0 && activeTab !== 'messages' && (
          <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-blue-50 p-4 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
                <Bell className="w-4 h-4 text-indigo-600 animate-pulse" />
                <span>You have {unreadMessageNotifs.length} new message notification{unreadMessageNotifs.length > 1 ? 's' : ''}</span>
              </span>
            </div>
            {unreadMessageNotifs.slice(0, 3).map((notif) => (
              <div
                key={notif.id}
                className="flex items-center justify-between gap-3 rounded-xl bg-white px-3.5 py-2 text-xs border border-indigo-100"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 truncate">{notif.title}</p>
                  <p className="text-slate-600 truncate">{notif.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    db.markNotificationAsRead(notif.id);
                    if (notif.connection_id) setFocusedConnectionId(notif.connection_id);
                    setActiveTab('messages');
                  }}
                  className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-indigo-700 transition"
                >
                  Open Chat
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Dashboard Navigation Tabs */}
        <div className="flex border-b border-slate-200 bg-white rounded-2xl px-4 shadow-xs overflow-x-auto">
          <button
            onClick={() => setActiveTab('recommendations')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'recommendations'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>Recommended Mentors ({rankedMentors.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('search')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'search'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Search className="w-4 h-4" />
            <span>Search & Filter All Mentors</span>
          </button>

          <button
            onClick={() => setActiveTab('requests')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'requests'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Send className="w-4 h-4" />
            <span>Sent Requests ({allRequests.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('connections')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'connections'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Connected Mentors ({myConnections.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('messages')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'messages'
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Video className="w-4 h-4 text-indigo-600" />
            <span>Messages & Calls</span>
            {unreadMessagesCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-red-500 text-white">
                {unreadMessagesCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('goals')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'goals'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Target className="w-4 h-4 text-emerald-600" />
            <span>Goals & Progress</span>
          </button>

          <button
            onClick={() => setActiveTab('referrals')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'referrals'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Briefcase className="w-4 h-4 text-blue-600" />
            <span>Jobs & Referrals</span>
          </button>

          <button
            onClick={() => setActiveTab('interviews')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'interviews'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Video className="w-4 h-4 text-purple-600" />
            <span>Mock Interviews</span>
          </button>

          <button
            onClick={() => setActiveTab('roadmaps')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'roadmaps'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Map className="w-4 h-4 text-amber-600" />
            <span>Roadmaps</span>
          </button>

          <button
            onClick={() => setActiveTab('hub')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'hub'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Compass className="w-4 h-4 text-emerald-600" />
            <span>Career Hub & Events</span>
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'profile'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <User className="w-4 h-4 text-blue-600" />
            <span>My Complete Profile</span>
          </button>
        </div>

        {/* Tab: My Complete Profile */}
        {activeTab === 'profile' && (
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-xs animate-in fade-in">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
              <div className="flex items-center gap-4">
                <UserAvatar
                  src={profile.profile_image}
                  name={profile.full_name}
                  role="student"
                  size="2xl"
                  className="border-4 border-white ring-2 ring-blue-500/20 shadow-md"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-2xl font-bold text-slate-900">{profile.full_name}</h2>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
                      BEC ISE Student
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 font-mono">
                    USN: <strong className="text-slate-800">{studentProfile.usn}</strong> • {studentProfile.semester}th Semester
                  </p>
                  <p className="text-xs text-slate-500">
                    {studentProfile.department} • Basaveshwar Engineering College, Bagalkote
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsEditProfileOpen(true)}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition flex items-center gap-1.5 shadow-xs"
              >
                <Edit3 className="w-4 h-4" />
                <span>Edit Profile & Photo</span>
              </button>
            </div>

            {/* Profile Details Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Column 1: Academic & Contact */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Academic & Contact Info
                </h3>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[11px]">College Email:</span>
                    <span className="font-semibold text-slate-800 break-all">{profile.email}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">Contact Phone:</span>
                    <span className="font-semibold text-slate-800">{studentProfile.phone || profile.phone || 'Not specified'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">Current CGPA:</span>
                    <span className="font-semibold text-slate-800">{studentProfile.cgpa ? `${studentProfile.cgpa} / 10.0` : 'Not specified'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">Enrolled Department:</span>
                    <span className="font-semibold text-slate-800">{studentProfile.department}</span>
                  </div>
                </div>

                {/* Portfolios */}
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider pt-2">
                  Portfolios & Profiles
                </h3>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2 text-xs">
                  {studentProfile.github_url ? (
                    <a
                      href={studentProfile.github_url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 text-slate-700 hover:text-blue-600 font-semibold transition"
                    >
                      <Github className="w-4 h-4 text-slate-800" />
                      <span className="truncate">{studentProfile.github_url}</span>
                    </a>
                  ) : (
                    <p className="text-slate-400 italic text-[11px]">No GitHub URL added</p>
                  )}

                  {studentProfile.linkedin_url ? (
                    <a
                      href={studentProfile.linkedin_url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 text-blue-700 hover:underline font-semibold transition"
                    >
                      <Linkedin className="w-4 h-4 text-blue-700" />
                      <span className="truncate">{studentProfile.linkedin_url}</span>
                    </a>
                  ) : (
                    <p className="text-slate-400 italic text-[11px]">No LinkedIn URL added</p>
                  )}
                </div>
              </div>

              {/* Column 2 & 3: Goals, Bio, Skills & Mentorship Focus */}
              <div className="md:col-span-2 space-y-5">
                {/* Career Goals Callout */}
                <div className="p-5 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-1.5 text-xs">
                  <h4 className="font-bold text-blue-900 flex items-center gap-1.5 text-sm">
                    <Target className="w-4 h-4 text-blue-600" />
                    <span>Career Goals & Placement Ambitions</span>
                  </h4>
                  <p className="text-slate-700 leading-relaxed">
                    {studentProfile.career_goals}
                  </p>
                </div>

                {/* Bio */}
                {studentProfile.bio && (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs space-y-1">
                    <span className="font-semibold text-slate-700 block">About Me:</span>
                    <p className="text-slate-600 leading-relaxed">{studentProfile.bio}</p>
                  </div>
                )}

                {/* Technical Skills */}
                <div>
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Verified Technical Skills
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {studentProfile.skills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1 rounded-xl text-xs font-semibold bg-blue-100 text-blue-900 border border-blue-200"
                      >
                        ✓ {skill}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Areas of Interest */}
                <div>
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Areas of Academic & Tech Interest
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {studentProfile.interests.map((interest, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1 rounded-xl text-xs font-medium bg-slate-100 text-slate-800 border border-slate-200"
                      >
                        {interest}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Preferred Mentorship Areas */}
                {studentProfile.preferred_mentorship_areas && studentProfile.preferred_mentorship_areas.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                      Preferred Mentorship Focus Areas
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {studentProfile.preferred_mentorship_areas.map((area, idx) => (
                        <span
                          key={idx}
                          className="px-3 py-1 rounded-xl text-xs font-medium bg-indigo-50 text-indigo-800 border border-indigo-200"
                        >
                          {area}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Student Projects Showcase */}
                {studentProfile.projects && studentProfile.projects.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <FolderGit2 className="w-4 h-4 text-blue-600" />
                      <span>Projects & Portfolio</span>
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {studentProfile.projects.map((proj) => (
                        <div
                          key={proj.id}
                          className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-bold text-slate-900">{proj.title}</p>
                            {proj.repoUrl && (
                              <a
                                href={proj.repoUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-blue-600 hover:underline font-semibold"
                              >
                                Repo
                              </a>
                            )}
                          </div>
                          {proj.description && <p className="text-slate-600">{proj.description}</p>}
                          <div className="flex flex-wrap gap-1">
                            {proj.techStack.map((t, i) => (
                              <span key={i} className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-semibold">
                                {t}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab 1: Recommended Mentors (Skill-Based Matching) */}
        {activeTab === 'recommendations' && (
          <div className="space-y-6">
            <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-4 flex items-center justify-between text-xs text-blue-900">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-5 h-5 text-blue-600 shrink-0" />
                <span>
                  <strong>Algorithm Recommendation:</strong> Mentors are ranked based on the real overlap between your skills (<strong>{studentProfile.skills.slice(0, 3).join(', ')}</strong>), career ambitions, and verified alumni technical expertise.
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {rankedMentors.map((match) => {
                const { alumni, matchScore, matchingSkills, recommendationReason } = match;
                const scoreColors = getScoreColor(matchScore);
                const isSent = hasActiveRequest(alumni.user_id);

                return (
                  <div
                    key={alumni.id}
                    className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      {/* Top Match Badge */}
                      <div className="flex items-center justify-between mb-4">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1 ${scoreColors.bg} ${scoreColors.text} border ${scoreColors.border}`}>
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>{matchScore}% Match</span>
                        </span>
                        <span className="text-[11px] font-semibold text-slate-400">
                          Batch of {alumni.graduation_year}
                        </span>
                      </div>

                      {/* Mentor Identity */}
                      <div className="flex items-start gap-3.5 mb-4">
                        <UserAvatar
                          src={alumni.profile.profile_image}
                          name={alumni.profile.full_name}
                          role="alumni"
                          size="lg"
                          className="shadow-xs"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1">
                            <h3 className="font-bold text-slate-900 text-base truncate">
                              {alumni.profile.full_name}
                            </h3>
                            <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                          </div>
                          <p className="text-xs font-semibold text-blue-700 truncate">
                            {alumni.job_role}
                          </p>
                          <p className="text-xs text-slate-500">
                            {alumni.company} • {alumni.experience} yrs exp
                          </p>
                        </div>
                      </div>

                      {/* Transparent Rule-Based Match Reason */}
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 mb-3 text-[11px] text-slate-600">
                        <span className="font-semibold text-slate-800 block mb-0.5">Matching Reason:</span>
                        <span>{recommendationReason}</span>
                      </div>

                      {/* Matching Skills */}
                      <div className="mb-4">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                          Overlapping Technical Skills:
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {matchingSkills.length > 0 ? (
                            matchingSkills.map((sk, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-md"
                              >
                                ✓ {sk}
                              </span>
                            ))
                          ) : (
                            alumni.skills.slice(0, 3).map((sk, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 text-xs font-medium bg-slate-100 text-slate-700 rounded-md"
                              >
                                {sk}
                              </span>
                            ))
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="pt-4 border-t border-slate-100 flex items-center gap-2">
                      <button
                        onClick={() => setSelectedMentorForView(alumni)}
                        className="py-2 px-3 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
                      >
                        Profile
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFocusedConnectionId(getDirectThreadId(profile.id, alumni.user_id));
                          setActiveTab('messages');
                        }}
                        className="py-2 px-3 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl transition flex items-center gap-1"
                        title="Message or Video Call Alumni"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Chat</span>
                      </button>
                      <button
                        disabled={isSent}
                        onClick={() => setSelectedMentorForRequest(alumni)}
                        className="flex-1 py-2 px-3 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition shadow-xs disabled:opacity-50 flex items-center justify-center gap-1.5"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{isSent ? 'Pending' : 'Request'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 2: Search & Multi-Filter Mentors */}
        {activeTab === 'search' && (
          <div className="space-y-6">
            {/* Filter Controls Bar */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
                <Filter className="w-4 h-4 text-blue-600" />
                <span>Search & Filter Alumni Mentors</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search name, role, tech..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <select
                  value={selectedSkillFilter}
                  onChange={e => setSelectedSkillFilter(e.target.value)}
                  className="px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden bg-white"
                >
                  <option value="">All Technical Skills</option>
                  {allSkills.map(sk => (
                    <option key={sk} value={sk}>
                      {sk}
                    </option>
                  ))}
                </select>

                <select
                  value={selectedCompanyFilter}
                  onChange={e => setSelectedCompanyFilter(e.target.value)}
                  className="px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden bg-white"
                >
                  <option value="">All Companies</option>
                  {allCompanies.map(c => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                <select
                  value={selectedGradYearFilter}
                  onChange={e => setSelectedGradYearFilter(e.target.value)}
                  className="px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden bg-white"
                >
                  <option value="">All Graduation Years</option>
                  {allGradYears.map(yr => (
                    <option key={yr} value={yr.toString()}>
                      Batch of {yr}
                    </option>
                  ))}
                </select>
              </div>

              {(searchQuery || selectedSkillFilter || selectedCompanyFilter || selectedGradYearFilter) && (
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                  <span className="text-slate-500">
                    Showing {filteredAlumni.length} of {allApprovedAlumni.length} verified mentors
                  </span>
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedSkillFilter('');
                      setSelectedCompanyFilter('');
                      setSelectedGradYearFilter('');
                    }}
                    className="text-blue-600 hover:underline font-semibold"
                  >
                    Reset Filters
                  </button>
                </div>
              )}
            </div>

            {/* Mentors Grid or Empty State */}
            {filteredAlumni.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
                <Search className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-slate-800">No Mentors Match Your Search</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                  Try broadening your search query or resetting filters to discover all available BEC ISE alumni.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredAlumni.map((alumni) => {
                  const match = calculateMentorMatch(studentProfile, alumni);
                  const isSent = hasActiveRequest(alumni.user_id);

                  return (
                    <div
                      key={alumni.id}
                      className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700">
                            {match.matchScore}% Match
                          </span>
                          <span className="text-xs font-medium text-slate-400">
                            Class of {alumni.graduation_year}
                          </span>
                        </div>

                        <div className="flex items-start gap-3.5 mb-4">
                          <UserAvatar
                            src={alumni.profile.profile_image}
                            name={alumni.profile.full_name}
                            role="alumni"
                            size="lg"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1">
                              <h3 className="font-bold text-slate-900 text-base truncate">
                                {alumni.profile.full_name}
                              </h3>
                              <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                            </div>
                            <p className="text-xs font-semibold text-blue-700 truncate">
                              {alumni.job_role}
                            </p>
                            <p className="text-xs text-slate-500">
                              {alumni.company} • {alumni.experience} yrs
                            </p>
                          </div>
                        </div>

                        <div className="mb-4">
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                            Skills & Expertise:
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {alumni.skills.slice(0, 4).map((sk: string, idx: number) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 text-xs font-medium bg-slate-50 border border-slate-200 text-slate-700 rounded-md"
                              >
                                {sk}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex items-center gap-2">
                        <button
                          onClick={() => setSelectedMentorForView(alumni)}
                          className="py-2 px-3 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
                        >
                          Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setFocusedConnectionId(getDirectThreadId(profile.id, alumni.user_id));
                            setActiveTab('messages');
                          }}
                          className="py-2 px-3 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl transition flex items-center gap-1"
                          title="Message or Video Call Alumni"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Chat</span>
                        </button>
                        <button
                          disabled={isSent}
                          onClick={() => setSelectedMentorForRequest(alumni)}
                          className="flex-1 py-2 px-3 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition shadow-xs disabled:opacity-50 flex items-center justify-center gap-1.5"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{isSent ? 'Pending' : 'Request'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Sent Requests (Pending, Accepted, Rejected) */}
        {activeTab === 'requests' && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-slate-900">Your Mentorship Requests</h3>

            {allRequests.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-xs text-slate-500">
                You have not sent any mentorship requests yet. Check out Recommended Mentors to get started.
              </div>
            ) : (
              allRequests.map(req => {
                const isAccepted = req.status === 'accepted';
                const isRejected = req.status === 'rejected';

                return (
                  <div
                    key={req.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <UserAvatar
                          src={req.alumni?.profile.profile_image}
                          name={req.alumni?.profile.full_name || 'Alumni'}
                          role="alumni"
                          size="md"
                        />
                        <div>
                          <h4 className="text-sm font-bold text-slate-900">
                            {req.alumni?.profile.full_name}
                          </h4>
                          <p className="text-xs text-slate-500">
                            {req.alumni?.alumni_profile.job_role} at {req.alumni?.alumni_profile.company}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-start sm:self-auto">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                            isAccepted
                              ? 'bg-emerald-100 text-emerald-800'
                              : isRejected
                              ? 'bg-red-100 text-red-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {isAccepted && <CheckCircle className="w-3.5 h-3.5" />}
                          {isRejected && <XCircle className="w-3.5 h-3.5" />}
                          {!isAccepted && !isRejected && <Clock className="w-3.5 h-3.5" />}
                          <span>{req.status}</span>
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {formatDate(req.created_at)}
                        </span>
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl text-xs space-y-1">
                      <p className="text-slate-700">
                        <strong>Your Message:</strong> "{req.message}"
                      </p>
                      <p className="text-blue-700 font-medium">
                        <strong>Target Goal:</strong> {req.mentorship_goal}
                      </p>
                    </div>

                    {req.response_note && (
                      <div className="p-3 bg-blue-50/80 border border-blue-200/80 rounded-xl text-xs text-blue-900">
                        <strong>Mentor's Response:</strong> "{req.response_note}"
                      </div>
                    )}

                    {isAccepted && (
                      <div className="pt-2 flex justify-end">
                        <button
                          onClick={() => setActiveTab('goals')}
                          className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1 transition"
                        >
                          <span>Manage Mentorship Goals</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Tab 4: Connected Mentors */}
        {activeTab === 'connections' && (
          <div className="space-y-6">
            <h3 className="text-base font-bold text-slate-900">Active Mentorship Connections</h3>

            {myConnections.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-xs text-slate-500">
                No active mentorship connections yet. Once an alumni accepts your request, your connection will appear here.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {myConnections.map(conn => {
                  const mentorName = conn.alumni?.profile.full_name || 'Alumni Mentor';
                  const mentorId = conn.alumni?.profile.id || conn.alumni_id || 'alumni';

                  return (
                    <div
                      key={conn.id}
                      className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <UserAvatar
                            src={conn.alumni?.profile.profile_image}
                            name={mentorName}
                            role="alumni"
                            size="lg"
                          />
                          <div>
                            <h4 className="text-base font-bold text-slate-900">
                              {mentorName}
                            </h4>
                            <p className="text-xs font-semibold text-blue-700">
                              {conn.alumni?.alumni_profile.job_role}
                            </p>
                            <p className="text-xs text-slate-500">
                              {conn.alumni?.alumni_profile.company} • Batch {conn.alumni?.alumni_profile.graduation_year}
                            </p>
                          </div>
                        </div>

                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                          Active
                        </span>
                      </div>

                      <div className="text-xs text-slate-600 space-y-1">
                        <p>
                          <strong>Email:</strong> {conn.alumni?.profile.email}
                        </p>
                        <p>
                          <strong>Connected Since:</strong> {formatDate(conn.created_at)}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                        {conn.alumni?.alumni_profile.linkedin_url ? (
                          <a
                            href={conn.alumni?.alumni_profile.linkedin_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs text-blue-600 hover:underline flex items-center gap-1 font-semibold"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>LinkedIn</span>
                          </a>
                        ) : <div />}

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setActiveChat({
                                connectionId: conn.id,
                                title: `Chat with ${mentorName}`,
                                receiverId: mentorId,
                              })
                            }
                            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition flex items-center gap-1.5"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>Message</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveTab('goals')}
                            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl transition"
                          >
                            Goals
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setFeedbackConn(conn);
                              setFeedbackRating(5);
                              setFeedbackComment('');
                            }}
                            className="px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold rounded-xl transition flex items-center gap-1"
                          >
                            <Star className="w-3.5 h-3.5" />
                            <span>Feedback</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Remove connection with ${mentorName}?`)) {
                                void db.removeConnection(conn.id);
                              }
                            }}
                            className="p-2 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl transition"
                            title="Remove connection"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab: Messages & Video Calls */}
        {activeTab === 'messages' && (
          <MessagingCenter
            currentUser={{
              id: profile.id,
              name: profile.full_name,
              role: 'student',
            }}
            initialConnectionId={focusedConnectionId}
            onStartCall={(session) => {
              if (onStartCall) onStartCall(session);
              else setLocalCall(session);
            }}
          />
        )}

        {/* Tab 5: Goals & Progress Tracking */}
        {activeTab === 'goals' && (
          <StudentGoalsTracker connections={myConnections} />
        )}

        {activeTab === 'referrals' && (
          <ReferralsHub
            currentUser={{ id: profile.id, name: profile.full_name, role: 'student' }}
            defaultResumeUrl={studentProfile.resume_url || ''}
          />
        )}

        {activeTab === 'interviews' && (
          <MockInterviewsHub
            currentUser={{ id: profile.id, name: profile.full_name, role: 'student' }}
          />
        )}

        {activeTab === 'roadmaps' && (
          <CareerRoadmapsHub
            currentUser={{ id: profile.id, name: profile.full_name, role: 'student' }}
          />
        )}

        {activeTab === 'hub' && (
          <CommunityHub
            currentUser={{ id: profile.id, name: profile.full_name, role: 'student' }}
            onNavigateTab={(t) => setActiveTab(t as any)}
          />
        )}
      </div>

      {/* Feedback Modal */}
      {feedbackConn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 space-y-4 text-xs">
            <h3 className="text-base font-bold text-slate-900">
              Share Mentorship Feedback for {feedbackConn.alumni?.profile.full_name}
            </h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!feedbackComment.trim()) return;
                await db.submitFeedback({
                  connectionId: feedbackConn.id,
                  alumniId: feedbackConn.alumni_id,
                  rating: feedbackRating,
                  comment: feedbackComment.trim(),
                  helpfulAreas: feedbackAreas
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                });
                setFeedbackConn(null);
              }}
              className="space-y-4"
            >
              <div>
                <label className="font-semibold block mb-1">Rating (1 to 5 Stars)</label>
                <select
                  value={feedbackRating}
                  onChange={(e) => setFeedbackRating(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                >
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>
                      {r} Star{r > 1 ? 's' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold block mb-1">Helpful Areas (comma-separated)</label>
                <input
                  value={feedbackAreas}
                  onChange={(e) => setFeedbackAreas(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Feedback *</label>
                <textarea
                  rows={3}
                  required
                  value={feedbackComment}
                  onChange={(e) => setFeedbackComment(e.target.value)}
                  placeholder="How did this mentor help your placement or technical growth?"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl resize-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setFeedbackConn(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold"
                >
                  Submit Feedback
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {!onStartCall && (
        <VideoCallStudio session={localCall} onClose={() => setLocalCall(null)} />
      )}

      {/* Modals */}
      {selectedMentorForView && (
        <MentorProfileModal
          mentor={selectedMentorForView}
          matchScore={calculateMentorMatch(studentProfile, selectedMentorForView).matchScore}
          matchingSkills={calculateMentorMatch(studentProfile, selectedMentorForView).matchingSkills}
          recommendationReason={calculateMentorMatch(studentProfile, selectedMentorForView).recommendationReason}
          onClose={() => setSelectedMentorForView(null)}
          onRequestMentorship={m => setSelectedMentorForRequest(m)}
          hasActiveRequest={hasActiveRequest(selectedMentorForView.user_id)}
        />
      )}

      {selectedMentorForRequest && (
        <RequestMentorshipModal
          isOpen={true}
          mentor={selectedMentorForRequest}
          studentId={profile.id}
          onClose={() => setSelectedMentorForRequest(null)}
          onSuccess={() => {
            setActiveTab('requests');
          }}
        />
      )}

      {isEditProfileOpen && (
        <StudentProfileEditor
          isOpen={true}
          profile={profile}
          studentProfile={studentProfile}
          onClose={() => setIsEditProfileOpen(false)}
          onSave={() => {
            // Re-render
          }}
        />
      )}

      {/* Mentorship Chat Modal */}
      {activeChat && (
        <MentorshipChatModal
          isOpen={!!activeChat}
          onClose={() => setActiveChat(null)}
          connectionId={activeChat.connectionId}
          threadTitle={activeChat.title}
          currentUser={{
            id: profile.id,
            name: profile.full_name,
            role: 'student',
          }}
          receiverId={activeChat.receiverId}
        />
      )}
    </div>
  );
};