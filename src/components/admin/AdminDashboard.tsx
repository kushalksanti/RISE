import React, { useEffect, useState } from 'react';
import {
  Shield,
  Users,
  CheckCircle,
  Clock,
  Handshake,
  Send,
  Megaphone,
  Activity,
  Search,
  ExternalLink,
  Plus,
  Lock,
  Unlock,
  Check,
  X,
  Edit3,
  Mail,
  Phone,
  MapPin,
  Building2,
  GraduationCap,
  BookOpen,
  Award,
  Linkedin,
  UserCheck,
  MessageSquare,
  Bell,
  Flag,
  FileCheck2,
  Compass,
  Briefcase,
} from 'lucide-react';
import {
  db,
  MentorshipNotification,
  fetchUserNotifications,
  getAllChatThreadsForAdmin,
  markNotificationRead,
} from '../../lib/supabase';
import {
  Profile,
  StudentProfile,
  AlumniProfile,
  Announcement,
  MentorshipConnection,
  FacultyProfile,
} from '../../types/database';
import { getInitials, formatDate } from '../../lib/utils';
import { UserAvatar } from '../common/UserAvatar';
import { FacultyProfileEditor } from '../faculty/FacultyProfileEditor';
import { MessagingCenter } from '../messaging/MessagingCenter';
import { ActiveCallSession, VideoCallStudio } from '../messaging/VideoCallStudio';
import { RegistrationPortalsCard } from '../common/RegistrationPortalsCard';
import { CommunityHub } from '../career/CommunityHub';
import { ModerationReport } from '../../types/database';

interface AdminDashboardProps {
  initialChatConnectionId?: string | null;
  openMessagesSignal?: number;
  onConsumeChatFocus?: () => void;
  onStartCall?: (session: ActiveCallSession) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  initialChatConnectionId,
  openMessagesSignal,
  onConsumeChatFocus,
  onStartCall,
}) => {
  const [activeTab, setActiveTab] = useState<
    'verification' | 'users' | 'moderation' | 'audit' | 'announcements' | 'activities' | 'hub' | 'messages' | 'faculty-profile'
  >(initialChatConnectionId || (openMessagesSignal && openMessagesSignal > 0) ? 'messages' : 'verification');
  const [resolvingReport, setResolvingReport] = useState<ModerationReport | null>(null);
  const [reportResolutionStatus, setReportResolutionStatus] = useState<ModerationReport['status']>('resolved_action_taken');
  const [reportResolutionNote, setReportResolutionNote] = useState('');
  const [suspendReportedUser, setSuspendReportedUser] = useState(false);
  const [focusedConnectionId, setFocusedConnectionId] = useState<string | null>(
    initialChatConnectionId || null
  );
  const [localCall, setLocalCall] = useState<ActiveCallSession | null>(null);
  const [isEditFacultyProfileOpen, setIsEditFacultyProfileOpen] = useState(false);

  useEffect(() => {
    if (initialChatConnectionId) {
      setFocusedConnectionId(initialChatConnectionId);
      setActiveTab('messages');
      onConsumeChatFocus?.();
    }
  }, [initialChatConnectionId]);

  useEffect(() => {
    if (openMessagesSignal && openMessagesSignal > 0) {
      setActiveTab('messages');
    }
  }, [openMessagesSignal]);

  // Search and filter in user management tables
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | 'student' | 'alumni' | 'faculty'>('all');
  const [verificationFilter, setVerificationFilter] = useState<
    'all' | 'pending' | 'approved' | 'rejected'
  >('pending');

  // Verification modal / note state
  const [selectedAlumniForAction, setSelectedAlumniForAction] = useState<
    (AlumniProfile & { profile: Profile }) | null
  >(null);
  const [verificationAction, setVerificationAction] = useState<'approved' | 'rejected' | 'pending'>(
    'approved'
  );
  const [verificationNotes, setVerificationNotes] = useState('');

  // Announcement creation
  const [isAddingAnnouncement, setIsAddingAnnouncement] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annDesc, setAnnDesc] = useState('');
  const [annCategory, setAnnCategory] = useState<'Event' | 'Webinar' | 'Opportunity' | 'General'>(
    'General'
  );

  // Unread notifications state
  const [notifications, setNotifications] = useState<MentorshipNotification[]>([]);

  // Data
  const stats = db.getStatistics();
  const allProfiles: Profile[] = db.getProfiles();
  const allAlumni: (AlumniProfile & { profile: Profile })[] = db.getAlumniProfiles();
  const allStudents: StudentProfile[] = db.getStudentProfiles();
  const allFaculty: FacultyProfile[] = db.getFacultyProfiles();
  const announcements: Announcement[] = db.getAnnouncements();
  const connections: MentorshipConnection[] = db.getConnections();

  // Choose the faculty/admin profile used by the dashboard.
  const currentSessionProfile = db.getCurrentUser()?.profile;
  const activeFacultyUser =
    (currentSessionProfile &&
      (currentSessionProfile.role === 'admin' || currentSessionProfile.role === 'faculty')
      ? currentSessionProfile
      : null) ??
    allProfiles.find((profile: Profile) => profile.role === 'admin' || profile.role === 'faculty') ??
    allProfiles[0];

  const adminThreadSummary = getAllChatThreadsForAdmin();
  const adminUnreadMsgsCount = adminThreadSummary.directThreads.reduce(
    (sum, t) => sum + t.unreadCount,
    0
  );
  const moderationReports = db.getModerationReports();
  const openReportsCount = moderationReports.filter(
    (r) => r.status === 'open' || r.status === 'under_review'
  ).length;
  const auditLogs = db.getAuditLogs();
  const referrals = db.getReferrals();
  const referralRequests = db.getReferralRequests();

  const activeFacultyId = activeFacultyUser?.id ?? 'admin';
  const activeFacultyRole: 'admin' | 'faculty' =
    activeFacultyUser?.role === 'faculty' ? 'faculty' : 'admin';

  useEffect(() => {
    let active = true;
    const loadNotifications = () => {
      fetchUserNotifications({ userId: activeFacultyId, role: activeFacultyRole }).then((items) => {
        if (active) setNotifications(items);
      });
    };

    loadNotifications();
    const timer = setInterval(loadNotifications, 3000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [activeFacultyId, activeFacultyRole]);

  if (!activeFacultyUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md rounded-2xl bg-white border border-slate-200 p-6 text-center">
          <h2 className="text-lg font-bold text-slate-900">Faculty profile not found</h2>
          <p className="mt-2 text-sm text-slate-600">
            Please create a faculty or admin profile before opening the admin dashboard.
          </p>
        </div>
      </div>
    );
  }

  const activeFacultyProfile = allFaculty.find(
    (faculty: FacultyProfile) => faculty.user_id === activeFacultyUser.id
  );

  const unreadNotifications = notifications.filter((n) => !n.read);

  // Current logged in Faculty/Admin Profile
  const handleConfirmVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAlumniForAction) return;

    await db.updateAlumniVerification(
      selectedAlumniForAction.user_id,
      verificationAction,
      verificationNotes
    );

    setSelectedAlumniForAction(null);
    setVerificationNotes('');
  };

  const handleOpenVerifyModal = (
    alumni: AlumniProfile & { profile: Profile },
    action: 'approved' | 'rejected'
  ) => {
    setSelectedAlumniForAction(alumni);
    setVerificationAction(action);
    setVerificationNotes(
      action === 'approved'
        ? `Verified against BEC ISE convocation roll. USN ${alumni.usn} confirmed for class of ${alumni.graduation_year}.`
        : `Verification incomplete. USN or graduation year details could not be verified in the ISE department ledger.`
    );
  };

  const handleToggleSuspendUser = async (userId: string, currentStatus?: string) => {
    const action = currentStatus === 'suspended' ? 'activate' : 'suspend';
    if (window.confirm(`Are you sure you want to ${action} this user account?`)) {
      await db.toggleUserStatus(userId);
    }
  };

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annDesc.trim()) return;

    await db.createAnnouncement({
      title: annTitle.trim(),
      description: annDesc.trim(),
      category: annCategory,
    });

    setAnnTitle('');
    setAnnDesc('');
    setIsAddingAnnouncement(false);
  };

  // Filtered Alumni for Verification Table
  const filteredAlumniForVerification = allAlumni.filter((a) => {
    const matchesFilter =
      verificationFilter === 'all' || a.verification_status === verificationFilter;
    const q = userSearchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      a.profile.full_name.toLowerCase().includes(q) ||
      a.profile.email.toLowerCase().includes(q) ||
      a.company.toLowerCase().includes(q) ||
      a.usn.toLowerCase().includes(q);
    return matchesFilter && matchesSearch;
  });

  const specializations: string[] =
    activeFacultyProfile?.specialization && activeFacultyProfile.specialization.length > 0
      ? (activeFacultyProfile.specialization as string[])
      : [
          'Distributed Computing',
          'Cloud Architecture',
          'Machine Learning Applications',
          'Accreditation & Placements',
        ];

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Admin Header */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="relative group shrink-0">
              <UserAvatar profile={activeFacultyUser} size="xl" role="admin" />
              <button
                onClick={() => setIsEditFacultyProfileOpen(true)}
                className="absolute inset-0 bg-slate-900/40 rounded-2xl opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-[10px] font-bold"
                title="Change Faculty Photo"
              >
                Edit
              </button>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  {activeFacultyUser.full_name}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-100 text-purple-800">
                  {activeFacultyProfile?.designation || 'Faculty Coordinator'}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium bg-slate-100 text-slate-600">
                  {activeFacultyProfile?.faculty_id || 'BEC-ISE-FAC-01'}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-1">
                Department of Information Science and Engineering • Basaveshwar Engineering College, Bagalkote
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start md:self-center">
            <button
              onClick={() => setIsEditFacultyProfileOpen(true)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition flex items-center gap-1.5"
            >
              <Edit3 className="w-4 h-4 text-purple-600" />
              <span>Edit Faculty Profile & Photo</span>
            </button>
            <button
              onClick={() => setIsAddingAnnouncement(true)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-xs transition flex items-center gap-1.5"
            >
              <Megaphone className="w-4 h-4" />
              <span>Post Announcement</span>
            </button>
          </div>
        </div>

        {/* Unread Message Notifications Banner */}
        {unreadNotifications.length > 0 && (
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/80 p-4 space-y-2 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
                <Bell className="w-4 h-4 text-indigo-600" />
                <span>New Message Notifications ({unreadNotifications.length} unread)</span>
              </span>
            </div>
            {unreadNotifications.slice(0, 4).map((notif) => (
              <div
                key={notif.id}
                className="flex items-center justify-between gap-3 rounded-xl bg-white px-3.5 py-2 text-xs border border-indigo-100"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 truncate">{notif.title}</p>
                  <p className="text-slate-600 truncate">{notif.message}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {notif.connection_id && (
                    <button
                      type="button"
                      onClick={async () => {
                        await markNotificationRead(notif.id);
                        setNotifications((prev) =>
                          prev.map((item) => (item.id === notif.id ? { ...item, read: true } : item))
                        );
                        setFocusedConnectionId(notif.connection_id);
                        setActiveTab('messages');
                      }}
                      className="rounded-lg bg-purple-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-purple-700 transition"
                    >
                      Open Chat
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      await markNotificationRead(notif.id);
                      setNotifications((prev) =>
                        prev.map((item) => (item.id === notif.id ? { ...item, read: true } : item))
                      );
                    }}
                    className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700 transition"
                  >
                    Mark Read
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 6 Key Overview Metrics Cards (Section 8) */}
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Registered Students
            </span>
            <div className="flex items-center justify-between mt-2">
              <span className="text-2xl font-extrabold text-slate-900">{stats.totalStudents}</span>
              <Users className="w-4 h-4 text-blue-600" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Registered Alumni
            </span>
            <div className="flex items-center justify-between mt-2">
              <span className="text-2xl font-extrabold text-slate-900">{stats.totalAlumni}</span>
              <Shield className="w-4 h-4 text-indigo-600" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-emerald-200 bg-emerald-50/20 p-4 shadow-xs">
            <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider block">
              Verified Alumni
            </span>
            <div className="flex items-center justify-between mt-2">
              <span className="text-2xl font-extrabold text-emerald-800">{stats.verifiedAlumni}</span>
              <CheckCircle className="w-4 h-4 text-emerald-600" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-amber-200 bg-amber-50/20 p-4 shadow-xs">
            <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wider block">
              Pending Verification
            </span>
            <div className="flex items-center justify-between mt-2">
              <span className="text-2xl font-extrabold text-amber-800">{stats.pendingAlumni}</span>
              <Clock className="w-4 h-4 text-amber-600" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Active Connections
            </span>
            <div className="flex items-center justify-between mt-2">
              <span className="text-2xl font-extrabold text-slate-900">
                {stats.activeConnections}
              </span>
              <Handshake className="w-4 h-4 text-blue-600" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Pending Requests
            </span>
            <div className="flex items-center justify-between mt-2">
              <span className="text-2xl font-extrabold text-slate-900">
                {stats.pendingRequests}
              </span>
              <Send className="w-4 h-4 text-purple-600" />
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 bg-white rounded-2xl px-4 shadow-xs overflow-x-auto">
          <button
            onClick={() => setActiveTab('verification')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'verification'
                ? 'border-purple-600 text-purple-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>Alumni Verification Queue ({stats.pendingAlumni} pending)</span>
          </button>

          <button
            onClick={() => setActiveTab('users')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'users'
                ? 'border-purple-600 text-purple-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Users ({allProfiles.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('moderation')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'moderation'
                ? 'border-rose-600 text-rose-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Flag className="w-4 h-4 text-rose-600" />
            <span>Moderation Reports</span>
            {openReportsCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-600 text-white">
                {openReportsCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('audit')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'audit'
                ? 'border-purple-600 text-purple-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileCheck2 className="w-4 h-4" />
            <span>Audit Log ({auditLogs.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('announcements')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'announcements'
                ? 'border-purple-600 text-purple-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Megaphone className="w-4 h-4" />
            <span>Department Announcements ({announcements.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('activities')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'activities'
                ? 'border-purple-600 text-purple-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Mentorship & Referrals</span>
          </button>

          <button
            onClick={() => setActiveTab('hub')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'hub'
                ? 'border-purple-600 text-purple-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Compass className="w-4 h-4 text-emerald-600" />
            <span>Events & Library</span>
          </button>

          <button
            onClick={() => setActiveTab('messages')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'messages'
                ? 'border-purple-600 text-purple-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <MessageSquare className="w-4 h-4 text-purple-600" />
            <span>Support Inbox</span>
            {adminUnreadMsgsCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-red-500 text-white">
                {adminUnreadMsgsCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('faculty-profile')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'faculty-profile'
                ? 'border-purple-600 text-purple-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>Faculty Coordinator Profile</span>
          </button>
        </div>

        {/* Tab 1: Alumni Verification Table */}
        {activeTab === 'verification' && (
          <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs space-y-4 p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Alumni Verification Table</h3>
                <p className="text-xs text-slate-500">
                  Review BEC ISE graduation USN, year, current employer, and LinkedIn credentials before approving.
                </p>
              </div>

              {/* Status Filter buttons */}
              <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
                <button
                  onClick={() => setVerificationFilter('pending')}
                  className={`px-3 py-1.5 rounded-lg transition ${
                    verificationFilter === 'pending'
                      ? 'bg-white text-amber-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Pending ({allAlumni.filter((a) => a.verification_status === 'pending').length})
                </button>
                <button
                  onClick={() => setVerificationFilter('approved')}
                  className={`px-3 py-1.5 rounded-lg transition ${
                    verificationFilter === 'approved'
                      ? 'bg-white text-emerald-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Approved ({allAlumni.filter((a) => a.verification_status === 'approved').length})
                </button>
                <button
                  onClick={() => setVerificationFilter('all')}
                  className={`px-3 py-1.5 rounded-lg transition ${
                    verificationFilter === 'all'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All ({allAlumni.length})
                </button>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-semibold uppercase text-[10px]">
                    <th className="py-3 px-4">Alumni Details</th>
                    <th className="py-3 px-4">BEC USN & Batch</th>
                    <th className="py-3 px-4">Company & Role</th>
                    <th className="py-3 px-4">Experience</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Verification Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredAlumniForVerification.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">
                        No alumni records found in this category.
                      </td>
                    </tr>
                  ) : (
                    filteredAlumniForVerification.map((alumni) => {
                      const isApp = alumni.verification_status === 'approved';
                      const isPend = alumni.verification_status === 'pending';
                      const isRej = alumni.verification_status === 'rejected';

                      return (
                        <tr key={alumni.id} className="hover:bg-slate-50/60 transition">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <UserAvatar profile={alumni.profile} size="sm" role="alumni" />
                              <div>
                                <span className="font-bold text-slate-900 block">
                                  {alumni.profile.full_name}
                                </span>
                                <span className="text-[11px] text-slate-400">
                                  {alumni.profile.email}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td className="py-3 px-4">
                            <span className="font-mono font-semibold text-slate-800 block">
                              {alumni.usn}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              Class of {alumni.graduation_year}
                            </span>
                          </td>

                          <td className="py-3 px-4">
                            <span className="font-semibold text-slate-900 block">
                              {alumni.company}
                            </span>
                            <span className="text-slate-500 text-[11px]">{alumni.job_role}</span>
                          </td>

                          <td className="py-3 px-4">
                            <span>{alumni.experience} Years</span>
                          </td>

                          <td className="py-3 px-4">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                isApp
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : isRej
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {alumni.verification_status}
                            </span>
                          </td>

                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {alumni.linkedin_url && (
                                <a
                                  href={alumni.linkedin_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg transition"
                                  title="Inspect LinkedIn Profile"
                                >
                                  <ExternalLink className="w-4 h-4" />
                                </a>
                              )}

                              {isPend && (
                                <>
                                  <button
                                    onClick={() => handleOpenVerifyModal(alumni, 'approved')}
                                    className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold text-xs flex items-center gap-1 transition"
                                    title="Approve verification"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                    <span>Approve</span>
                                  </button>
                                  <button
                                    onClick={() => handleOpenVerifyModal(alumni, 'rejected')}
                                    className="px-2.5 py-1.5 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg font-semibold text-xs flex items-center gap-1 transition"
                                    title="Reject verification"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                    <span>Reject</span>
                                  </button>
                                </>
                              )}

                              {isApp && (
                                <button
                                  onClick={() => handleOpenVerifyModal(alumni, 'rejected')}
                                  className="px-2 py-1 text-[11px] text-red-600 hover:bg-red-50 rounded-lg transition"
                                >
                                  Revoke
                                </button>
                              )}

                              {isRej && (
                                <button
                                  onClick={() => handleOpenVerifyModal(alumni, 'approved')}
                                  className="px-2 py-1 text-[11px] text-emerald-700 hover:bg-emerald-50 rounded-lg transition"
                                >
                                  Re-Approve
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 2: User Management (Students, Alumni, and Faculty) */}
        {activeTab === 'users' && (
          <div className="space-y-6">
            <RegistrationPortalsCard
              compact
              onOpenStudentRegister={() => window.open('/?register=student', '_blank')}
              onOpenAlumniRegister={() => window.open('/?register=alumni', '_blank')}
              onOpenFacultyRegister={() => window.open('/?register=faculty', '_blank')}
            />
          <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-5 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">User Account Management</h3>
                <p className="text-xs text-slate-500">
                  Manage student, alumni, and faculty accounts. Enforce governance, monitor compliance, and manage platform access.
                </p>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Filter by name, email, USN, faculty ID..."
                  value={userSearchQuery}
                  onChange={(e) => setUserSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                />
              </div>
            </div>

            {/* Role Filter Pills */}
            <div className="flex flex-wrap gap-2 pt-1 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setUserRoleFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                  userRoleFilter === 'all'
                    ? 'bg-purple-700 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All Accounts ({allProfiles.length})
              </button>
              <button
                type="button"
                onClick={() => setUserRoleFilter('student')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                  userRoleFilter === 'student'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                }`}
              >
                Students ({allStudents.length})
              </button>
              <button
                type="button"
                onClick={() => setUserRoleFilter('alumni')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                  userRoleFilter === 'alumni'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                }`}
              >
                Alumni ({allAlumni.length})
              </button>
              <button
                type="button"
                onClick={() => setUserRoleFilter('faculty')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                  userRoleFilter === 'faculty'
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'bg-purple-50 text-purple-700 hover:bg-purple-100'
                }`}
              >
                Faculty / Coordinators (
                {allProfiles.filter((p) => p.role === 'admin' || p.role === 'faculty').length})
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-semibold uppercase text-[10px]">
                    <th className="py-3 px-4">Name & Email</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Academic Details / Org / Role Info</th>
                    <th className="py-3 px-4">Account Status</th>
                    <th className="py-3 px-4 text-right">Administrative Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {allProfiles
                    .filter((p) => {
                      if (userRoleFilter === 'student') return p.role === 'student';
                      if (userRoleFilter === 'alumni') return p.role === 'alumni';
                      if (userRoleFilter === 'faculty')
                        return p.role === 'faculty' || p.role === 'admin';
                      return true;
                    })
                    .filter((p) => {
                      if (!userSearchQuery.trim()) return true;
                      const q = userSearchQuery.toLowerCase().trim();
                      const studentObj = allStudents.find((s) => s.user_id === p.id);
                      const alumniObj = allAlumni.find((a) => a.user_id === p.id);
                      const facultyObj = allFaculty.find((f) => f.user_id === p.id);

                      return (
                        p.full_name.toLowerCase().includes(q) ||
                        p.email.toLowerCase().includes(q) ||
                        studentObj?.usn.toLowerCase().includes(q) ||
                        alumniObj?.company.toLowerCase().includes(q) ||
                        alumniObj?.usn.toLowerCase().includes(q) ||
                        facultyObj?.faculty_id.toLowerCase().includes(q)
                      );
                    })
                    .map((u) => {
                      const studentObj = allStudents.find((s) => s.user_id === u.id);
                      const alumniObj = allAlumni.find((a) => a.user_id === u.id);
                      const facultyObj = allFaculty.find((f) => f.user_id === u.id);
                      const isSuspended = u.status === 'suspended';
                      const isSelf = u.id === activeFacultyUser.id;

                      return (
                        <tr key={u.id} className="hover:bg-slate-50/60 transition">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2.5">
                              <UserAvatar profile={u} size="sm" role={u.role} />
                              <div>
                                <span className="font-bold text-slate-900 block">
                                  {u.full_name}
                                </span>
                                <span className="text-[11px] text-slate-400">{u.email}</span>
                              </div>
                            </div>
                          </td>

                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                u.role === 'student'
                                  ? 'bg-blue-100 text-blue-800'
                                  : u.role === 'alumni'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-purple-100 text-purple-800'
                              }`}
                            >
                              {u.role === 'admin' ? 'Faculty Admin' : u.role}
                            </span>
                          </td>

                          <td className="py-3 px-4 text-[11px]">
                            {studentObj ? (
                              <span>
                                USN: <strong className="font-mono">{studentObj.usn}</strong> •{' '}
                                {studentObj.semester}th Sem
                              </span>
                            ) : alumniObj ? (
                              <span>
                                {alumniObj.company} • Batch {alumniObj.graduation_year} (USN:{' '}
                                {alumniObj.usn})
                              </span>
                            ) : facultyObj ? (
                              <span>
                                ID: <strong className="font-mono">{facultyObj.faculty_id}</strong> •{' '}
                                {facultyObj.designation}
                              </span>
                            ) : (
                              <span>Department Faculty Coordinator</span>
                            )}
                          </td>

                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                isSuspended
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {u.status || 'active'}
                            </span>
                          </td>

                          <td className="py-3 px-4 text-right">
                            {isSelf ? (
                              <span className="text-[11px] font-semibold text-slate-400 italic">
                                Current Active Session
                              </span>
                            ) : (
                              <button
                                onClick={() => handleToggleSuspendUser(u.id, u.status)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1 ml-auto ${
                                  isSuspended
                                    ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                    : 'bg-red-50 text-red-700 hover:bg-red-100'
                                }`}
                              >
                                {isSuspended ? (
                                  <>
                                    <Unlock className="w-3.5 h-3.5" />
                                    <span>Reactivate</span>
                                  </>
                                ) : (
                                  <>
                                    <Lock className="w-3.5 h-3.5" />
                                    <span>Suspend</span>
                                  </>
                                )}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
          </div>
        )}

        {/* Tab 3: Announcements */}
        {activeTab === 'announcements' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Department Announcements</h3>
                <p className="text-xs text-slate-500">
                  Broadcast notices and webinars to all students and alumni on RISE.
                </p>
              </div>

              <button
                onClick={() => setIsAddingAnnouncement(true)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl transition flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>New Announcement</span>
              </button>
            </div>

            <div className="space-y-4">
              {announcements.map((ann) => (
                <div
                  key={ann.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 uppercase">
                        {ann.category || 'General'}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900">{ann.title}</h4>
                    </div>
                    <span className="text-[11px] text-slate-400">{formatDate(ann.created_at)}</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{ann.description}</p>
                  <p className="text-[10px] text-slate-400">
                    Posted by: {ann.author_name || 'Department of ISE'}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 4: Activities and Mentorship Connections */}
        {activeTab === 'activities' && (
          <div className="space-y-6">
            <h3 className="text-base font-bold text-slate-900">Active Mentorship Connections</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {connections.map((conn) => {
                const goals = db.getGoals(conn.id);
                const completed = goals.filter((g: any) => g.status === 'Completed').length;
                const studentName = conn.student?.profile.full_name || 'Student';
                const alumniName = conn.alumni?.profile.full_name || 'Alumni';

                return (
                  <div
                    key={conn.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-blue-700">
                        {studentName} ↔ {alumniName}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        Active Connection
                      </span>
                    </div>

                    <div className="text-xs text-slate-600 space-y-1">
                      <p>
                        <strong>Student:</strong> {conn.student?.student_profile.usn} (
                        {conn.student?.student_profile.semester}th Sem)
                      </p>
                      <p>
                        <strong>Alumni Mentor:</strong> {conn.alumni?.alumni_profile.company} (
                        {conn.alumni?.alumni_profile.job_role})
                      </p>
                      <p>
                        <strong>Goals Milestone Progress:</strong> {completed} of {goals.length}{' '}
                        completed
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                      <span>Private conversations remain confidential</span>
                      <span className="font-semibold text-emerald-700">Privacy Protected</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Referral Activity Review */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-blue-600" />
                  <span>Referral & Opportunity Activity ({referrals.length} posted • {referralRequests.length} requests)</span>
                </h3>
              </div>
              {referrals.length === 0 ? (
                <p className="text-xs text-slate-400">No job or referral opportunities posted yet.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {referrals.slice(0, 6).map((ref) => (
                    <div
                      key={ref.id}
                      className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 truncate">
                          {ref.title} • {ref.company}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Posted by {ref.alumni_name} • Status: {ref.status}
                        </p>
                      </div>
                      {ref.status !== 'removed' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await db.updateReferralStatus(ref.id, 'removed');
                            await db.logAdminAction('remove_referral', 'referral_opportunity', ref.id, {
                              title: ref.title,
                            });
                          }}
                          className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-semibold hover:bg-rose-100 shrink-0"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab: Privacy-Safe Moderation Reports Queue */}
        {activeTab === 'moderation' && (
          <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-5 shadow-xs">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Flag className="w-4 h-4 text-rose-600" />
                <span>Reported Accounts & Content Moderation Queue</span>
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                In accordance with RISE-BEC user privacy policy, private chats are never globally exposed. Only user-submitted reports and their captured evidence snapshots appear here for documented review.
              </p>
            </div>

            {moderationReports.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-2xl">
                No moderation reports submitted.
              </div>
            ) : (
              <div className="space-y-4">
                {moderationReports.map((rep) => (
                  <div
                    key={rep.id}
                    className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-rose-100 text-rose-800">
                          {rep.target_type}
                        </span>
                        <span className="font-bold text-slate-900">{rep.reason}</span>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          rep.status === 'open'
                            ? 'bg-amber-100 text-amber-800'
                            : rep.status === 'under_review'
                            ? 'bg-blue-100 text-blue-800'
                            : rep.status === 'resolved_action_taken'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {rep.status.replace(/_/g, ' ')}
                      </span>
                    </div>

                    <p className="text-slate-600">
                      Reported by <strong>{rep.reporter_name}</strong>
                      {rep.reported_user_name ? (
                        <>
                          {' '}
                          against <strong>{rep.reported_user_name}</strong>
                        </>
                      ) : null}{' '}
                      • {formatDate(rep.created_at)}
                    </p>

                    {rep.details && <p className="text-slate-700">{rep.details}</p>}

                    {rep.evidence_snapshot && (
                      <div className="p-3.5 rounded-xl bg-white border border-rose-200 space-y-2">
                        <p className="font-bold text-rose-900">Captured Evidence Snapshot:</p>
                        {rep.evidence_snapshot.message_content && (
                          <p className="text-slate-800">
                            <strong>{rep.evidence_snapshot.message_sender_name}:</strong> &ldquo;
                            {rep.evidence_snapshot.message_content}&rdquo;
                          </p>
                        )}
                        {rep.evidence_snapshot.context_messages &&
                          rep.evidence_snapshot.context_messages.length > 0 && (
                            <div className="pt-2 border-t border-slate-100 space-y-1 text-[11px] text-slate-500">
                              <span className="font-semibold block">Immediate Context:</span>
                              {rep.evidence_snapshot.context_messages.map((cm, idx) => (
                                <p key={idx}>
                                  <strong>{cm.sender_name}:</strong> {cm.content}
                                </p>
                              ))}
                            </div>
                          )}
                      </div>
                    )}

                    {rep.resolution_note && (
                      <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
                        <strong>Moderation Resolution:</strong> {rep.resolution_note}
                      </div>
                    )}

                    {(rep.status === 'open' || rep.status === 'under_review') && (
                      <div className="flex flex-wrap justify-end gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            setResolvingReport(rep);
                            setReportResolutionStatus('dismissed');
                            setReportResolutionNote('Reviewed report; no policy violation confirmed.');
                            setSuspendReportedUser(false);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100"
                        >
                          Dismiss
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setResolvingReport(rep);
                            setReportResolutionStatus('resolved_action_taken');
                            setReportResolutionNote('Policy violation confirmed. Administrative action logged.');
                            setSuspendReportedUser(Boolean(rep.reported_user_id));
                          }}
                          className="px-3.5 py-1.5 rounded-lg bg-rose-600 text-white font-bold hover:bg-rose-700"
                        >
                          Review &amp; Take Action
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab: Admin Audit Log */}
        {activeTab === 'audit' && (
          <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-xs">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-purple-600" />
                <span>Administrative Audit Log</span>
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Tamper-evident log of alumni verifications, suspensions, restorations, announcements, and moderation decisions.
              </p>
            </div>
            {auditLogs.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">No administrative actions recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 uppercase text-[10px]">
                      <th className="py-2.5 px-3">Timestamp</th>
                      <th className="py-2.5 px-3">Admin</th>
                      <th className="py-2.5 px-3">Action</th>
                      <th className="py-2.5 px-3">Target</th>
                      <th className="py-2.5 px-3">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {auditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                          {new Date(log.created_at).toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-slate-800">{log.admin_name}</td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-800 font-mono text-[11px]">
                            {log.action}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">
                          {log.target_type} ({log.target_id.slice(0, 8)})
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 max-w-xs truncate">
                          {JSON.stringify(log.details || {})}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab: Events & Knowledge Library */}
        {activeTab === 'hub' && (
          <CommunityHub
            currentUser={{
              id: activeFacultyId,
              name: activeFacultyUser.full_name,
              role: activeFacultyRole,
            }}
          />
        )}

        {/* Tab: Messages & Oversight Center */}
        {activeTab === 'messages' && (
          <MessagingCenter
            currentUser={{
              id: activeFacultyId,
              name: activeFacultyUser.full_name,
              role: activeFacultyRole,
            }}
            initialConnectionId={focusedConnectionId}
            onStartCall={(session) => {
              if (onStartCall) onStartCall(session);
              else setLocalCall(session);
            }}
          />
        )}

        {/* Tab 5: Faculty Coordinator Profile */}
        {activeTab === 'faculty-profile' && (
          <div className="space-y-6">
            {/* Top Overview Card */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                <div className="flex items-center gap-5">
                  <UserAvatar profile={activeFacultyUser} size="xl" role="admin" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                        {activeFacultyUser.full_name}
                      </h2>
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-800 flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5" />
                        {activeFacultyProfile?.designation ||
                          'Associate Professor & Mentorship Lead'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 font-medium mt-1">
                      {activeFacultyProfile?.department ||
                        'Department of Information Science and Engineering'}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5 font-mono">
                      Faculty ID: {activeFacultyProfile?.faculty_id || 'BEC-ISE-FAC-01'} •{' '}
                      {activeFacultyProfile?.experience || 16} Years Academic Experience
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setIsEditFacultyProfileOpen(true)}
                  className="px-5 py-2.5 text-xs font-bold text-white bg-purple-700 hover:bg-purple-800 rounded-xl shadow-xs transition flex items-center gap-2 self-start sm:self-auto"
                >
                  <Edit3 className="w-4 h-4" />
                  <span>Edit Faculty Profile & Photo</span>
                </button>
              </div>
            </div>

            {/* Information Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Card 1: Academic & Contact Identity */}
              <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4 text-xs">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-purple-600" />
                  <span>Academic Qualifications & Contact</span>
                </h3>

                <div className="space-y-3">
                  <div>
                    <span className="text-slate-400 block text-[11px]">
                      Academic Qualifications
                    </span>
                    <span className="font-semibold text-slate-800">
                      {activeFacultyProfile?.qualification ||
                        'Ph.D. in Computer Science & Engineering, M.Tech (VTU)'}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-400 block text-[11px]">
                      Teaching & Mentoring Experience
                    </span>
                    <span className="font-semibold text-slate-800">
                      {activeFacultyProfile?.experience || 16} Years in Higher Technical Education
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-400 block text-[11px]">
                      Official Department Email
                    </span>
                    <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      {activeFacultyUser.email}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-400 block text-[11px]">
                      Department Contact Phone
                    </span>
                    <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      {activeFacultyProfile?.phone ||
                        activeFacultyUser.phone ||
                        '+91 8354 234060'}
                    </span>
                  </div>
                </div>

                {activeFacultyProfile?.linkedin_url && (
                  <div className="pt-3 border-t border-slate-100">
                    <a
                      href={activeFacultyProfile.linkedin_url}
                      target="_blank"
                      rel="noreferrer"
                      className="p-2.5 rounded-xl bg-purple-50 text-purple-700 hover:bg-purple-100 transition text-xs font-semibold flex items-center justify-between"
                    >
                      <span className="flex items-center gap-2">
                        <Linkedin className="w-4 h-4" />
                        <span>Academic Profile / LinkedIn</span>
                      </span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
              </div>

              {/* Card 2: Office Location & Accessibility */}
              <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4 text-xs">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-purple-600" />
                  <span>Department Office & Hours</span>
                </h3>

                <div className="space-y-3">
                  <div>
                    <span className="text-slate-400 block text-[11px]">
                      Office / Cabin Location
                    </span>
                    <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {activeFacultyProfile?.office_location ||
                        'Room 204, ISE Department, Administrative Block, BEC Campus, Bagalkote'}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-400 block text-[11px]">
                      Student Consultation & Mentorship Hours
                    </span>
                    <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {activeFacultyProfile?.office_hours || 'Monday – Friday, 2:30 PM – 5:00 PM'}
                    </span>
                  </div>

                  <div className="p-3 bg-purple-50/70 border border-purple-200/60 rounded-xl space-y-1">
                    <span className="font-bold text-purple-900 block text-[11px]">
                      Platform Governance Role:
                    </span>
                    <p className="text-[11px] text-purple-800 leading-relaxed">
                      Authorised to verify ISE alumni profiles against college convocation rolls,
                      oversee student-mentor connections, and broadcast department announcements.
                    </p>
                  </div>
                </div>
              </div>

              {/* Card 3: Research & Mentorship Specializations */}
              <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <Award className="w-4 h-4 text-purple-600" />
                  <span>Research & Mentorship Domains</span>
                </h3>

                <p className="text-[11px] text-slate-500">
                  Focus areas overseen by the coordinator for student guidance and industry alignment:
                </p>

                <div className="flex flex-wrap gap-2">
                  {specializations.map((spec: string, idx: number) => (
                    <span
                      key={idx}
                      className="px-3 py-1 rounded-xl text-xs font-semibold bg-purple-50 text-purple-800 border border-purple-200"
                    >
                      {spec}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Department Vision Statement / Bio Card */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-xs space-y-3">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-purple-600" />
                <span>Department Mentorship Mission & Vision</span>
              </h3>
              <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                {activeFacultyProfile?.bio ||
                  'Serving the Department of Information Science and Engineering at BEC Bagalkote for over 16 years. Leading the RISE Mentorship Cell to ensure our students receive structured, verified guidance from alumni, bridge academia with industry practices, and build impactful careers.'}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Verification Confirmation Modal */}
      {selectedAlumniForAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md p-6 space-y-4 animate-in zoom-in-95">
            <h3 className="text-base font-bold text-slate-900">
              {verificationAction === 'approved'
                ? 'Approve Alumni Verification'
                : 'Reject Alumni Verification'}
            </h3>
            <div className="text-xs text-slate-600 space-y-1 bg-slate-50 p-3 rounded-xl">
              <p>
                <strong>Name:</strong> {selectedAlumniForAction.profile.full_name}
              </p>
              <p>
                <strong>Graduation USN:</strong> {selectedAlumniForAction.usn}
              </p>
              <p>
                <strong>Batch:</strong> {selectedAlumniForAction.graduation_year}
              </p>
              <p>
                <strong>Company:</strong> {selectedAlumniForAction.company} (
                {selectedAlumniForAction.job_role})
              </p>
            </div>

            <form onSubmit={handleConfirmVerification} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Faculty Verification Note (Recorded in database):
                </label>
                <textarea
                  rows={3}
                  required
                  value={verificationNotes}
                  onChange={(e) => setVerificationNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-hidden resize-none"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedAlumniForAction(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`px-5 py-2 text-xs font-semibold text-white rounded-xl shadow-sm transition ${
                    verificationAction === 'approved'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  Confirm {verificationAction === 'approved' ? 'Approval' : 'Rejection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Post Announcement Modal */}
      {isAddingAnnouncement && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md p-6 space-y-4 animate-in zoom-in-95">
            <h3 className="text-base font-bold text-slate-900">Post Department Announcement</h3>

            <form onSubmit={handlePostAnnouncement} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                <select
                  value={annCategory}
                  onChange={(e) => setAnnCategory(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden bg-white"
                >
                  <option value="Event">Event</option>
                  <option value="Webinar">Webinar</option>
                  <option value="Opportunity">Opportunity</option>
                  <option value="General">General Notice</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mock Technical Interview Drive 2026"
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Provide date, time, target semesters, and instructions..."
                  value={annDesc}
                  onChange={(e) => setAnnDesc(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden resize-none"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddingAnnouncement(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm transition"
                >
                  Broadcast Notice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Faculty Profile Modal */}
      {isEditFacultyProfileOpen && (
        <FacultyProfileEditor
          isOpen={true}
          profile={activeFacultyUser}
          facultyProfile={activeFacultyProfile}
          onClose={() => setIsEditFacultyProfileOpen(false)}
          onSave={() => {
            // State updates reactively
          }}
        />
      )}

      {/* Resolve Moderation Report Modal */}
      {resolvingReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md p-6 space-y-4 text-xs">
            <h3 className="text-base font-bold text-slate-900">Document Moderation Decision</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await db.resolveModerationReport({
                  reportId: resolvingReport.id,
                  status: reportResolutionStatus,
                  resolutionNote: reportResolutionNote.trim(),
                  suspendUserId: suspendReportedUser ? resolvingReport.reported_user_id : undefined,
                });
                setResolvingReport(null);
              }}
              className="space-y-4"
            >
              <div>
                <label className="font-semibold block mb-1">Decision Status</label>
                <select
                  value={reportResolutionStatus}
                  onChange={(e) => setReportResolutionStatus(e.target.value as any)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                >
                  <option value="under_review">Under Review</option>
                  <option value="resolved_action_taken">Resolved — Action Taken</option>
                  <option value="dismissed">Dismissed</option>
                </select>
              </div>
              {resolvingReport.reported_user_id && (
                <label className="flex items-center gap-2 font-semibold text-rose-700">
                  <input
                    type="checkbox"
                    checked={suspendReportedUser}
                    onChange={(e) => setSuspendReportedUser(e.target.checked)}
                  />
                  <span>Suspend reported user account ({resolvingReport.reported_user_name})</span>
                </label>
              )}
              <div>
                <label className="font-semibold block mb-1">Documented Resolution Note *</label>
                <textarea
                  rows={3}
                  required
                  value={reportResolutionNote}
                  onChange={(e) => setReportResolutionNote(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl resize-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResolvingReport(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold"
                >
                  Save &amp; Log Decision
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {!onStartCall && (
        <VideoCallStudio session={localCall} onClose={() => setLocalCall(null)} />
      )}
    </div>
  );
};
