import React, { useState } from 'react';
import { 
  Briefcase, 
  CheckCircle, 
  Clock, 
  XCircle, 
  Users, 
  Target, 
  Calendar, 
  Edit3, 
  ExternalLink, 
  ShieldCheck, 
  Check, 
  X, 
  Plus, 
  Activity, 
  AlertTriangle,
  User,
  Mail,
  Phone,
  MapPin,
  Award,
  GraduationCap,
  Github,
  Linkedin,
  Shield,
  BookOpen,
  MessageSquare,
  Bell,
  Video
} from 'lucide-react';
import { db, getDirectThreadId, getThreadsForUser } from '../../lib/supabase';
import { Profile, AlumniProfile, MentorshipRequest, MentorshipConnection, MentorshipGoal } from '../../types/database';
import { getInitials, formatDate } from '../../lib/utils';
import { AlumniProfileEditor } from './AlumniProfileEditor';
import { UserAvatar } from '../common/UserAvatar';
import { MentorshipChatModal } from '../MentorshipChatModal';
import { MessagingCenter } from '../messaging/MessagingCenter';
import { ActiveCallSession, VideoCallStudio } from '../messaging/VideoCallStudio';
import { ReferralsHub } from '../career/ReferralsHub';
import { MockInterviewsHub } from '../career/MockInterviewsHub';
import { CareerRoadmapsHub } from '../career/CareerRoadmapsHub';
import { CommunityHub } from '../career/CommunityHub';
import { Search, Trash2, Map, Compass, Star } from 'lucide-react';

interface AlumniDashboardProps {
  currentUser: {
    profile: Profile;
    alumniProfile: AlumniProfile;
  };
  initialChatConnectionId?: string | null;
  openMessagesSignal?: number;
  onConsumeChatFocus?: () => void;
  onStartCall?: (session: ActiveCallSession) => void;
}

export const AlumniDashboard: React.FC<AlumniDashboardProps> = ({
  currentUser,
  initialChatConnectionId,
  openMessagesSignal,
  onConsumeChatFocus,
  onStartCall,
}) => {
  const { profile, alumniProfile } = currentUser;

  const [activeTab, setActiveTab] = useState<
    'requests' | 'students' | 'discover' | 'messages' | 'goals' | 'activities' | 'referrals' | 'interviews' | 'roadmaps' | 'hub' | 'profile'
  >(
    initialChatConnectionId || (openMessagesSignal && openMessagesSignal > 0) ? 'messages' : 'requests'
  );
  const [studentSearch, setStudentSearch] = useState('');
  const [focusedConnectionId, setFocusedConnectionId] = useState<string | null>(
    initialChatConnectionId || null
  );
  const [localCall, setLocalCall] = useState<ActiveCallSession | null>(null);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);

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

  // Active mentorship chat modal state
  const [activeChat, setActiveChat] = useState<{
    connectionId: string;
    title: string;
    receiverId: string;
  } | null>(null);

  // Response note state for request acceptance/rejection modal
  const [respondingReq, setRespondingReq] = useState<MentorshipRequest | null>(null);
  const [responseAction, setResponseAction] = useState<'accepted' | 'rejected'>('accepted');
  const [responseNote, setResponseNote] = useState('');

  // Activity logging state
  const [loggingActivityConnId, setLoggingActivityConnId] = useState<string>('');
  const [activityDescription, setActivityDescription] = useState('');
  const [isLoggingActivity, setIsLoggingActivity] = useState(false);

  // Database queries
  const isApproved = alumniProfile.verification_status === 'approved';
  const isPending = alumniProfile.verification_status === 'pending';
  const isRejected = alumniProfile.verification_status === 'rejected';

  const myRequests = db.getRequests().filter(r => r.alumni_id === profile.id);
  const pendingRequests = myRequests.filter(r => r.status === 'pending');
  const myConnections = db.getConnections().filter(c => c.alumni_id === profile.id);
  const myActivities = db.getActivities();
  const myThreads = getThreadsForUser(profile.id, 'alumni');
  const unreadMessagesCount = myThreads.reduce((sum, t) => sum + t.unreadCount, 0);
  const unreadMessageNotifs = db
    .getNotifications(profile.id, 'alumni')
    .filter((n) => !n.is_read && (n.type === 'message' || n.type === 'call'));

  const handleOpenRespond = (req: MentorshipRequest, action: 'accepted' | 'rejected') => {
    setRespondingReq(req);
    setResponseAction(action);
    setResponseNote(
      action === 'accepted'
        ? "Glad to connect! Looking forward to reviewing your technical goals and guiding your placement preparation."
        : "Thank you for reaching out. Unfortunately, I have reached my mentorship capacity for this semester."
    );
  };

  const handleConfirmResponse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!respondingReq) return;

    db.respondToRequest(respondingReq.id, responseAction, responseNote);
    setRespondingReq(null);
    setResponseNote('');
  };

  const handleLogActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loggingActivityConnId || !activityDescription.trim()) return;

    db.logActivity({
      connectionId: loggingActivityConnId,
      description: activityDescription.trim(),
      date: new Date().toISOString(),
    });

    setActivityDescription('');
    setIsLoggingActivity(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Verification Status Warning / Banner */}
        {isPending && (
          <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3">
              <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
              <div>
                <h4 className="text-sm font-bold">Profile Pending Faculty Verification</h4>
                <p className="text-xs text-amber-800/90 mt-0.5 leading-relaxed">
                  Your alumni profile is awaiting approval by the BEC ISE faculty coordinator. In accordance with platform security policies, you cannot receive or accept student requests until verification is complete.
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-200 text-amber-900 shrink-0">
              Pending Review
            </span>
          </div>
        )}

        {isRejected && (
          <div className="p-4 sm:p-5 rounded-2xl bg-red-50 border border-red-200 text-red-900 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <XCircle className="w-5 h-5 text-red-600 shrink-0" />
              <div>
                <h4 className="text-sm font-bold">Verification Incomplete</h4>
                <p className="text-xs text-red-800 mt-0.5">
                  The faculty coordinator requested additional confirmation: {alumniProfile.verification_notes || 'Please contact ise_hod@becbgk.edu'}.
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-red-200 text-red-900 shrink-0">
              Rejected
            </span>
          </div>
        )}

        {/* Profile Card */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-4">
              <div className="relative group shrink-0">
                <UserAvatar profile={profile} size="xl" role="alumni" />
                <button
                  onClick={() => setIsEditProfileOpen(true)}
                  className="absolute inset-0 bg-slate-900/40 rounded-2xl opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-[10px] font-bold"
                  title="Change Profile Photo"
                >
                  Edit
                </button>
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                    Welcome, {profile.full_name}!
                  </h1>
                  {isApproved ? (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
                      <CheckCircle className="w-3.5 h-3.5" />
                      Verified ISE Alumni
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                      Verification Pending
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 font-medium mt-1">
                  {alumniProfile.job_role} at <span className="font-semibold text-slate-800">{alumniProfile.company}</span> • {alumniProfile.experience} years experience • Batch of {alumniProfile.graduation_year} (USN: {alumniProfile.usn})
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
                onClick={() => setIsEditProfileOpen(true)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition flex items-center gap-1.5"
              >
                <Edit3 className="w-4 h-4 text-emerald-600" />
                <span>Edit Profile & Photo</span>
              </button>
            </div>
          </div>

          {/* Alumni Skills & Mentorship focus */}
          <div className="mt-6 pt-6 border-t border-slate-100 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-1">
              Your Tech Stack:
            </span>
            {alumniProfile.skills.map((s, idx) => (
              <span
                key={idx}
                className="px-2.5 py-0.5 rounded-lg text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200"
              >
                {s}
              </span>
            ))}
            <span className="text-slate-300 mx-2">•</span>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-1">
              Mentorship Areas:
            </span>
            {(alumniProfile.mentorship_interests || []).map((m, idx) => (
              <span
                key={idx}
                className="px-2.5 py-0.5 rounded-lg text-xs font-medium bg-blue-50 text-blue-800 border border-blue-200"
              >
                {m}
              </span>
            ))}
          </div>
        </div>

        {/* Unread Message Notifications Banner for Alumni */}
        {unreadMessageNotifs.length > 0 && activeTab !== 'messages' && (
          <div className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 p-4 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                <Bell className="w-4 h-4 text-emerald-600 animate-pulse" />
                <span>New Message Notifications ({unreadMessageNotifs.length} unread)</span>
              </span>
            </div>
            {unreadMessageNotifs.slice(0, 3).map((notif) => (
              <div
                key={notif.id}
                className="flex items-center justify-between gap-3 rounded-xl bg-white px-3.5 py-2 text-xs border border-emerald-100"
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
                  className="shrink-0 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 transition"
                >
                  Reply Now
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 bg-white rounded-2xl px-4 shadow-xs overflow-x-auto">
          <button
            onClick={() => setActiveTab('requests')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'requests'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Incoming Requests ({pendingRequests.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('students')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'students'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Connected Students ({myConnections.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('discover')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'discover'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Search className="w-4 h-4" />
            <span>Discover Students</span>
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
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Target className="w-4 h-4" />
            <span>Manage Student Goals</span>
          </button>

          <button
            onClick={() => setActiveTab('activities')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'activities'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Activity Log</span>
          </button>

          <button
            onClick={() => setActiveTab('referrals')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'referrals'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            <span>Referrals & Jobs</span>
          </button>

          <button
            onClick={() => setActiveTab('interviews')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'interviews'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Video className="w-4 h-4" />
            <span>Mock Interviews</span>
          </button>

          <button
            onClick={() => setActiveTab('roadmaps')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'roadmaps'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Map className="w-4 h-4" />
            <span>Roadmaps</span>
          </button>

          <button
            onClick={() => setActiveTab('hub')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'hub'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Compass className="w-4 h-4" />
            <span>Career Hub & Stories</span>
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'profile'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <User className="w-4 h-4" />
            <span>My Complete Profile</span>
          </button>
        </div>

        {/* Tab 1: Incoming Mentorship Requests */}
        {activeTab === 'requests' && (
          <div className="space-y-4">
            {!isApproved ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
                <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-3" />
                <h3 className="text-base font-bold text-slate-800">Verification Required</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 leading-relaxed">
                  As per Section 7 of RISE guidelines, alumni accounts must be verified by an authorized BEC ISE faculty administrator before accessing or accepting student mentorship requests.
                </p>
              </div>
            ) : pendingRequests.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-xs text-slate-500">
                You have no pending mentorship requests at this time.
              </div>
            ) : (
              pendingRequests.map(req => (
                <div
                  key={req.id}
                  className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 font-bold text-base flex items-center justify-center shrink-0">
                        {getInitials(req.student?.profile.full_name || 'Student')}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-base font-bold text-slate-900">
                            {req.student?.profile.full_name}
                          </h4>
                          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-50 text-blue-800 font-mono">
                            {req.student?.student_profile.usn}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {req.student?.student_profile.semester}th Sem • {req.student?.student_profile.department}
                        </p>
                        <p className="text-xs text-slate-700 mt-2">
                          <strong>Student Career Goal:</strong> {req.student?.student_profile.career_goals}
                        </p>
                      </div>
                    </div>

                    <span className="text-[11px] text-slate-400 self-start sm:self-auto">
                      Received {formatDate(req.created_at)}
                    </span>
                  </div>

                  {/* Student Skills */}
                  <div className="flex flex-wrap gap-1">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1 self-center">
                      Skills:
                    </span>
                    {(req.student?.student_profile.skills || []).map((sk :string, idx: number) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 text-xs font-medium bg-slate-100 text-slate-700 rounded-md"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>

                  {/* Message & Proposed Goal */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                    <p className="text-slate-800">
                      <strong>Personal Message:</strong> "{req.message}"
                    </p>
                    <p className="text-blue-800 font-semibold">
                      <strong>Target Mentorship Goal:</strong> "{req.mentorship_goal}"
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="pt-2 flex justify-end gap-2">
                    <button
                      onClick={() => handleOpenRespond(req, 'rejected')}
                      className="px-4 py-2 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 rounded-xl transition flex items-center gap-1.5"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Decline</span>
                    </button>
                    <button
                      onClick={() => handleOpenRespond(req, 'accepted')}
                      className="px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition shadow-xs flex items-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Accept Mentorship</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 2: Connected Students */}
        {activeTab === 'students' && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-slate-900">Your Connected ISE Mentees</h3>

            {myConnections.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-xs text-slate-500">
                You have no active student mentees connected yet. Accept incoming mentorship requests to begin.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {myConnections.map(conn => {
                  const menteeName = conn.student?.profile.full_name || 'Student';
                  const menteeId = conn.student?.profile.id || conn.student_id || 'student';

                  return (
                    <div
                      key={conn.id}
                      className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-xl bg-blue-600 text-white font-bold flex items-center justify-center shrink-0">
                            {getInitials(menteeName)}
                          </div>
                          <div>
                            <h4 className="text-base font-bold text-slate-900">
                              {menteeName}
                            </h4>
                            <p className="text-xs text-slate-500 font-mono">
                              USN: {conn.student?.student_profile.usn} • {conn.student?.student_profile.semester}th Sem ISE
                            </p>
                          </div>
                        </div>

                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                          Active
                        </span>
                      </div>

                      <div className="p-3 bg-slate-50 rounded-xl text-xs space-y-1.5">
                        <p className="text-slate-800">
                          <strong>Career Goal:</strong> {conn.student?.student_profile.career_goals}
                        </p>
                        <p className="text-slate-600">
                          <strong>Student Email:</strong> {conn.student?.profile.email}
                        </p>
                      </div>

                      <div className="pt-2 flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setActiveChat({
                              connectionId: conn.id,
                              title: `Chat with ${menteeName}`,
                              receiverId: menteeId,
                            })
                          }
                          className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition flex items-center gap-1.5"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Message Mentee</span>
                        </button>
                        <button
                          onClick={() => {
                            setLoggingActivityConnId(conn.id);
                            setIsLoggingActivity(true);
                          }}
                          className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition flex items-center gap-1.5"
                        >
                          <Activity className="w-3.5 h-3.5" />
                          <span>Log Session</span>
                        </button>
                        <button
                          onClick={() => setActiveTab('goals')}
                          className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl transition"
                        >
                          View Goals
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Remove mentorship connection with ${menteeName}?`)) {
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
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab: Discover Eligible BEC ISE Students */}
        {activeTab === 'discover' && (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Discover Eligible BEC ISE Students</h3>
                <p className="text-xs text-slate-500">
                  Explore student skills, career ambitions, and projects to offer targeted guidance or referral opportunities.
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search name, USN, skills, domain..."
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>
            </div>

            {!isApproved ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500">
                Faculty verification is required before browsing the student directory.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {db
                  .getStudentProfiles()
                  .filter((st) => st.profile && st.profile.status !== 'suspended')
                  .filter((st) => {
                    const q = studentSearch.toLowerCase().trim();
                    if (!q) return true;
                    return (
                      (st.profile?.full_name || '').toLowerCase().includes(q) ||
                      st.usn.toLowerCase().includes(q) ||
                      (st.preferred_career_domain || '').toLowerCase().includes(q) ||
                      (st.skills || []).some((s) => s.toLowerCase().includes(q))
                    );
                  })
                  .map((st) => (
                    <div
                      key={st.id}
                      className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3 flex flex-col justify-between"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center gap-3">
                          <UserAvatar
                            profile={st.profile}
                            name={st.profile?.full_name || 'Student'}
                            role="student"
                            size="md"
                          />
                          <div className="min-w-0">
                            <h4 className="text-sm font-bold text-slate-900 truncate">
                              {st.profile?.full_name}
                            </h4>
                            <p className="text-[11px] font-mono text-slate-500">
                              {st.usn} • {st.semester}th Sem ISE
                            </p>
                          </div>
                        </div>
                        {st.preferred_career_domain && (
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-800">
                            Domain: {st.preferred_career_domain}
                          </span>
                        )}
                        <p className="text-xs text-slate-600 line-clamp-2">{st.career_goals}</p>
                        <div className="flex flex-wrap gap-1">
                          {(st.skills || []).slice(0, 5).map((sk, i) => (
                            <span
                              key={i}
                              className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium"
                            >
                              {sk}
                            </span>
                          ))}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setFocusedConnectionId(getDirectThreadId(st.user_id, profile.id));
                          setActiveTab('messages');
                        }}
                        className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Message Student</span>
                      </button>
                    </div>
                  ))}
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
              role: 'alumni',
            }}
            initialConnectionId={focusedConnectionId}
            onStartCall={(session) => {
              if (onStartCall) onStartCall(session);
              else setLocalCall(session);
            }}
          />
        )}

        {/* Tab 3: Manage Goals */}
        {activeTab === 'goals' && (
          <div className="space-y-6">
            {myConnections.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-xs text-slate-500">
                Connect with students first to track and review their mentorship goals.
              </div>
            ) : (
              myConnections.map(conn => {
                const goals = db.getGoals(conn.id);

                return (
                  <div key={conn.id} className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                      <div>
                        <h4 className="text-base font-bold text-slate-900">
                          Goals for {conn.student?.profile.full_name} ({conn.student?.student_profile.usn})
                        </h4>
                        <p className="text-xs text-slate-500">
                          {goals.filter(g => g.status === 'Completed').length} of {goals.length} goals completed
                        </p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {goals.map(goal => (
                        <div
                          key={goal.id}
                          className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <h5 className="text-sm font-bold text-slate-900">{goal.title}</h5>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase bg-blue-100 text-blue-800">
                                {goal.status}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 mt-1">{goal.description}</p>
                            <p className="text-[11px] text-slate-400 mt-1">
                              Target Date: {formatDate(goal.target_date)}
                            </p>
                          </div>

                          <div className="flex items-center gap-3 w-full sm:w-56 self-end sm:self-auto">
                            <input
                              type="range"
                              min={0}
                              max={100}
                              step={5}
                              value={goal.progress}
                              onChange={e => db.updateGoal(goal.id, { progress: Number(e.target.value) })}
                              className="w-full accent-emerald-600 h-1.5 bg-slate-200 rounded-lg cursor-pointer"
                            />
                            <span className="text-xs font-bold text-slate-700 w-10 text-right">
                              {goal.progress}%
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Tab 4: Activities Log */}
        {activeTab === 'activities' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Mentorship Activity Log</h3>
              <button
                onClick={() => {
                  setLoggingActivityConnId(myConnections[0]?.id || '');
                  setIsLoggingActivity(true);
                }}
                disabled={myConnections.length === 0}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl transition flex items-center gap-1.5 disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>Log Mentorship Session</span>
              </button>
            </div>

            <div className="space-y-3">
              {myActivities.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-xs text-slate-500">
                  No mentorship sessions logged yet.
                </div>
              ) : (
                myActivities.map(act => (
                  <div
                    key={act.id}
                    className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex items-start gap-3"
                  >
                    <Activity className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0 text-xs">
                      <p className="text-slate-800 font-medium">{act.activity_description}</p>
                      <p className="text-[10px] text-slate-400 mt-1">
                        Recorded on {formatDate(act.activity_date)}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Tab 5: My Complete Profile */}
        {activeTab === 'referrals' && (
          <ReferralsHub
            currentUser={{ id: profile.id, name: profile.full_name, role: 'alumni' }}
            isVerifiedAlumni={isApproved}
          />
        )}

        {activeTab === 'interviews' && (
          <MockInterviewsHub
            currentUser={{ id: profile.id, name: profile.full_name, role: 'alumni' }}
          />
        )}

        {activeTab === 'roadmaps' && (
          <CareerRoadmapsHub
            currentUser={{ id: profile.id, name: profile.full_name, role: 'alumni' }}
            isVerifiedAlumni={isApproved}
          />
        )}

        {activeTab === 'hub' && (
          <CommunityHub
            currentUser={{ id: profile.id, name: profile.full_name, role: 'alumni' }}
            isVerifiedAlumni={isApproved}
            onNavigateTab={(t) => setActiveTab(t as any)}
          />
        )}

        {activeTab === 'profile' && (
          <div className="space-y-6">
            {/* Top Profile Summary Card */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                <div className="flex items-center gap-5">
                  <UserAvatar profile={profile} size="xl" role="alumni" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                        {profile.full_name}
                      </h2>
                      {isApproved ? (
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1.5">
                          <CheckCircle className="w-3.5 h-3.5" />
                          Verified BEC ISE Alumni
                        </span>
                      ) : isPending ? (
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" />
                          Faculty Verification Pending
                        </span>
                      ) : (
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800 flex items-center gap-1.5">
                          <XCircle className="w-3.5 h-3.5" />
                          Action Required
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 font-medium mt-1">
                      {alumniProfile.job_role} at <span className="font-bold text-slate-900">{alumniProfile.company}</span> • {alumniProfile.experience} years industry experience
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Batch of {alumniProfile.graduation_year} • USN: {alumniProfile.usn} • {alumniProfile.current_location || 'Bangalore, India'}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setIsEditProfileOpen(true)}
                  className="px-5 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs transition flex items-center gap-2 self-start sm:self-auto"
                >
                  <Edit3 className="w-4 h-4" />
                  <span>Edit Profile & Photo</span>
                </button>
              </div>
            </div>

            {/* Profile Information Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column: Personal, Contact & Academic */}
              <div className="space-y-6">
                {/* Personal & Contact Details */}
                <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                    <User className="w-4 h-4 text-emerald-600" />
                    <span>Personal & Contact Info</span>
                  </h3>

                  <div className="space-y-3 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Full Name</span>
                      <span className="font-semibold text-slate-800">{profile.full_name}</span>
                    </div>

                    <div>
                      <span className="text-slate-400 block text-[11px]">Email Address</span>
                      <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        {profile.email}
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-400 block text-[11px]">Contact Phone</span>
                      <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        {alumniProfile.phone || profile.phone || '+91 98450 12345'}
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-400 block text-[11px]">Current Location</span>
                      <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {alumniProfile.current_location || 'Bangalore, Karnataka, India'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
                    {alumniProfile.linkedin_url && (
                      <a
                        href={alumniProfile.linkedin_url}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2.5 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 transition text-xs font-semibold flex items-center justify-between"
                      >
                        <span className="flex items-center gap-2">
                          <Linkedin className="w-4 h-4" />
                          <span>LinkedIn Profile</span>
                        </span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}

                    {alumniProfile.github_url && (
                      <a
                        href={alumniProfile.github_url}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2.5 rounded-xl bg-slate-100 text-slate-800 hover:bg-slate-200 transition text-xs font-semibold flex items-center justify-between"
                      >
                        <span className="flex items-center gap-2">
                          <Github className="w-4 h-4" />
                          <span>GitHub Profile</span>
                        </span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>

                {/* Academic Identity */}
                <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-3 text-xs">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-emerald-600" />
                    <span>BEC ISE Heritage</span>
                  </h3>

                  <div>
                    <span className="text-slate-400 block text-[11px]">Institution</span>
                    <span className="font-semibold text-slate-800">Basaveshwar Engineering College, Bagalkote</span>
                  </div>

                  <div>
                    <span className="text-slate-400 block text-[11px]">Department</span>
                    <span className="font-semibold text-slate-800">Information Science & Engineering</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-slate-400 block text-[11px]">USN</span>
                      <span className="font-semibold font-mono text-slate-800">{alumniProfile.usn}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Graduation Batch</span>
                      <span className="font-semibold text-slate-800">{alumniProfile.graduation_year}</span>
                    </div>
                  </div>

                  {alumniProfile.verification_notes && (
                    <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600">
                      <span className="font-bold block text-slate-700">Verification Ledger Note:</span>
                      {alumniProfile.verification_notes}
                    </div>
                  )}
                </div>
              </div>

              {/* Middle & Right Column: Professional Experience, Skills, Offerings & Bio */}
              <div className="lg:col-span-2 space-y-6">
                {/* Professional Career */}
                <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-xs space-y-4">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-emerald-600" />
                    <span>Professional Profile & Experience</span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl">
                      <span className="text-[11px] text-slate-500 font-medium block">Current Company</span>
                      <span className="text-sm font-bold text-slate-900 mt-0.5 block">{alumniProfile.company}</span>
                    </div>

                    <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl">
                      <span className="text-[11px] text-slate-500 font-medium block">Job Role</span>
                      <span className="text-sm font-bold text-slate-900 mt-0.5 block">{alumniProfile.job_role}</span>
                    </div>

                    <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl">
                      <span className="text-[11px] text-slate-500 font-medium block">Industry Experience</span>
                      <span className="text-sm font-bold text-emerald-700 mt-0.5 block">{alumniProfile.experience} Years</span>
                    </div>
                  </div>
                </div>

                {/* Technical Skills & Specializations */}
                <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-xs space-y-5">
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-2">
                      <Award className="w-4 h-4 text-emerald-600" />
                      <span>Technical Stack & Languages</span>
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {alumniProfile.skills.map((s, i) => (
                        <span
                          key={i}
                          className="px-3 py-1 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-2">
                      <Briefcase className="w-4 h-4 text-blue-600" />
                      <span>Areas of Professional Expertise</span>
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {(alumniProfile.expertise || []).map((e, i) => (
                        <span
                          key={i}
                          className="px-3 py-1 rounded-xl text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200"
                        >
                          {e}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-2">
                      <Target className="w-4 h-4 text-purple-600" />
                      <span>Mentorship Offerings for Students</span>
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {(alumniProfile.mentorship_interests || []).map((m, i) => (
                        <span
                          key={i}
                          className="px-3 py-1 rounded-xl text-xs font-semibold bg-purple-50 text-purple-800 border border-purple-200"
                        >
                          {m}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Professional Bio / Guidance Message */}
                <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-xs space-y-3">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-emerald-600" />
                    <span>Professional Bio & Guidance Philosophy</span>
                  </h3>
                  <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                    {alumniProfile.bio || 
                      `Proud alumnus of BEC ISE. Committed to assisting current department juniors with industry-aligned skill building, coding practice, interview preparation, and real-world system architecture.`}
                  </p>
                </div>

                {/* Achievements & Mentorship Feedback */}
                {alumniProfile.achievements && alumniProfile.achievements.length > 0 && (
                  <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-xs space-y-3">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                      <Award className="w-4 h-4 text-amber-500" />
                      <span>Professional Achievements</span>
                    </h3>
                    <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                      {alumniProfile.achievements.map((ach, i) => (
                        <li key={i}>{ach}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {db.getFeedbacks().filter((f) => f.alumni_id === profile.id).length > 0 && (
                  <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-xs space-y-3">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                      <Star className="w-4 h-4 text-amber-500" />
                      <span>Student Mentorship Feedback</span>
                    </h3>
                    <div className="space-y-2.5">
                      {db
                        .getFeedbacks()
                        .filter((f) => f.alumni_id === profile.id)
                        .map((fb) => (
                          <div key={fb.id} className="p-3 rounded-xl bg-amber-50/50 border border-amber-200/70 text-xs space-y-1">
                            <div className="flex items-center justify-between font-bold text-slate-900">
                              <span>{fb.student_name}</span>
                              <span className="text-amber-700">{fb.rating} / 5 ★</span>
                            </div>
                            <p className="text-slate-700">{fb.comment}</p>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Response Note Modal (Accept / Reject) */}
      {respondingReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md p-6 space-y-4 animate-in zoom-in-95">
            <h3 className="text-base font-bold text-slate-900">
              {responseAction === 'accepted' ? 'Accept Mentorship Request' : 'Decline Request'}
            </h3>
            <p className="text-xs text-slate-600">
              Student: <strong>{respondingReq.student?.profile.full_name}</strong> (USN: {respondingReq.student?.student_profile.usn})
            </p>

            <form onSubmit={handleConfirmResponse} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Response Note / Message to Student:
                </label>
                <textarea
                  rows={3}
                  required
                  value={responseNote}
                  onChange={e => setResponseNote(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden resize-none"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRespondingReq(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`px-5 py-2 text-xs font-semibold text-white rounded-xl shadow-sm transition ${
                    responseAction === 'accepted'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  Confirm {responseAction === 'accepted' ? 'Acceptance' : 'Decline'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Log Activity Modal */}
      {isLoggingActivity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md p-6 space-y-4 animate-in zoom-in-95">
            <h3 className="text-base font-bold text-slate-900">Log Mentorship Interaction</h3>

            <form onSubmit={handleLogActivity} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Select Mentee Connection:
                </label>
                <select
                  value={loggingActivityConnId}
                  onChange={e => setLoggingActivityConnId(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-white"
                >
                  {myConnections.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.student?.profile.full_name} ({c.student?.student_profile.usn})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Interaction Summary:
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="e.g. Conducted 40-minute mock technical interview covering BFS/DFS and discussed placement timeline."
                  value={activityDescription}
                  onChange={e => setActivityDescription(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden resize-none"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsLoggingActivity(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm transition"
                >
                  Save Activity Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Profile Modal */}
      {isEditProfileOpen && (
        <AlumniProfileEditor
          isOpen={true}
          profile={profile}
          alumniProfile={alumniProfile}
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
            role: 'alumni',
          }}
          receiverId={activeChat.receiverId}
        />
      )}

      {!onStartCall && (
        <VideoCallStudio session={localCall} onClose={() => setLocalCall(null)} />
      )}
    </div>
  );
};