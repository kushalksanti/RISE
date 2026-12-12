import React, { useEffect, useMemo, useState } from 'react';
import {
  MessageSquare,
  Search,
  Plus,
  Eye,
  Shield,
  Users,
  Video,
  Film,
  Sparkles,
  CheckCircle,
  X,
  ArrowUpRight,
} from 'lucide-react';
import { ChatThreadSummary, UserRole } from '../../types/database';
import {
  db,
  getAdminSupportThreadId,
  getAllChatThreadsForAdmin,
  getDirectThreadId,
  getThreadsForUser,
} from '../../lib/supabase';
import { UserAvatar } from '../common/UserAvatar';
import { RichChatPane } from './RichChatPane';
import { ActiveCallSession } from './VideoCallStudio';

interface MessagingCenterProps {
  currentUser: {
    id: string;
    name: string;
    role: UserRole;
  };
  initialConnectionId?: string | null;
  onStartCall: (session: ActiveCallSession) => void;
}

export const MessagingCenter: React.FC<MessagingCenterProps> = ({
  currentUser,
  initialConnectionId,
  onStartCall,
}) => {
  const isAdmin = currentUser.role === 'admin' || currentUser.role === 'faculty';

  const [adminScope, setAdminScope] = useState<'oversight' | 'direct'>('oversight');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'unread' | 'media'>('all');
  const [selectedConnectionId, setSelectedConnectionId] = useState<string>(
    initialConnectionId || ''
  );
  const [showNewChatPicker, setShowNewChatPicker] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  // Sync with db changes & cross-tab updates
  useEffect(() => {
    const unsub = db.subscribe(() => setRefreshTick((v) => v + 1));
    const timer = window.setInterval(() => setRefreshTick((v) => v + 1), 2500);
    return () => {
      unsub();
      clearInterval(timer);
    };
  }, []);

  // Jump to initialConnectionId when navigated from notification or button
  useEffect(() => {
    if (!initialConnectionId) return;
    setSelectedConnectionId(initialConnectionId);
    if (isAdmin) {
      if (initialConnectionId.startsWith('admin-support-')) {
        setAdminScope('direct');
      } else {
        setAdminScope('oversight');
      }
    }
  }, [initialConnectionId, isAdmin]);

  const { userThreads, adminDirectThreads, adminOversightThreads } = useMemo(() => {
    void refreshTick;
    if (isAdmin) {
      const res = getAllChatThreadsForAdmin();
      return {
        userThreads: [] as ChatThreadSummary[],
        adminDirectThreads: res.directThreads,
        adminOversightThreads: res.oversightThreads,
      };
    }
    return {
      userThreads: getThreadsForUser(currentUser.id, currentUser.role),
      adminDirectThreads: [] as ChatThreadSummary[],
      adminOversightThreads: [] as ChatThreadSummary[],
    };
  }, [currentUser.id, currentUser.role, isAdmin, refreshTick]);

  const activeList = isAdmin
    ? adminScope === 'oversight'
      ? adminOversightThreads
      : adminDirectThreads
    : userThreads;

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeList.filter((t) => {
      if (filterMode === 'unread' && t.unreadCount === 0) return false;
      if (filterMode === 'media' && t.mediaCount === 0) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.subtitle.toLowerCase().includes(q) ||
        (t.lastMessage?.content || '').toLowerCase().includes(q)
      );
    });
  }, [activeList, filterMode, searchQuery]);

  const selectedThread = useMemo(() => {
    const found =
      activeList.find((t) => t.connectionId === selectedConnectionId) ||
      (isAdmin
        ? [...adminOversightThreads, ...adminDirectThreads].find(
            (t) => t.connectionId === selectedConnectionId
          )
        : undefined);
    return found || filteredList[0] || activeList[0] || null;
  }, [
    activeList,
    filteredList,
    selectedConnectionId,
    isAdmin,
    adminOversightThreads,
    adminDirectThreads,
  ]);

  useEffect(() => {
    if (selectedThread && selectedThread.connectionId !== selectedConnectionId) {
      setSelectedConnectionId(selectedThread.connectionId);
    }
  }, [selectedThread?.connectionId]);

  // Directory for starting new chats
  const verifiedAlumni = useMemo(() => db.getApprovedAlumni(), [refreshTick]);
  const allStudents = useMemo(() => db.getStudentProfiles(), [refreshTick]);

  const adminUnreadTotal = useMemo(
    () => adminDirectThreads.reduce((s, t) => s + t.unreadCount, 0),
    [adminDirectThreads]
  );

  const totalObservedMessages = useMemo(
    () => adminOversightThreads.reduce((s, t) => s + t.messageCount, 0),
    [adminOversightThreads]
  );

  const handlePickAlumniForStudent = (alumniUserId: string) => {
    const connId = getDirectThreadId(currentUser.id, alumniUserId);
    setSelectedConnectionId(connId);
    setShowNewChatPicker(false);
  };

  const handleOpenAdminDirectWith = (userId: string) => {
    const connId = getAdminSupportThreadId(userId);
    setAdminScope('direct');
    setSelectedConnectionId(connId);
    setShowNewChatPicker(false);
  };

  const formatTimeShort = (iso?: string) => {
    if (!iso || iso.startsWith('1970')) return '';
    const d = new Date(iso);
    const now = new Date();
    if (d.toDateString() === now.toDateString()) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  };

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      {/* Top Bar for Admin Dual Mode or Student/Alumni Quick Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-gradient-to-r from-slate-50 via-indigo-50/40 to-blue-50/40 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 to-blue-600 text-white shadow-xs">
            <MessageSquare className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              {isAdmin
                ? 'RISE Communications & Oversight Center'
                : 'RISE Messaging, Files & Video Call Hub'}
            </h3>
            <p className="text-[11px] text-slate-500">
              {isAdmin
                ? 'Observe all Student ↔ Alumni chats & media in real time, or message any student/alumni directly.'
                : 'Send messages, share files & videos, record voice clips, or start live video calls.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin ? (
            <div className="inline-flex rounded-xl bg-slate-200/70 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setAdminScope('oversight')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                  adminScope === 'oversight'
                    ? 'bg-white text-purple-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Student ↔ Alumni Chats ({adminOversightThreads.length})</span>
                <span className="rounded-full bg-purple-100 px-1.5 py-0.2 text-[10px] text-purple-800">
                  {totalObservedMessages} msgs
                </span>
              </button>
              <button
                type="button"
                onClick={() => setAdminScope('direct')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                  adminScope === 'direct'
                    ? 'bg-white text-indigo-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Shield className="h-3.5 w-3.5" />
                <span>Direct Inbox to Admin</span>
                {adminUnreadTotal > 0 && (
                  <span className="rounded-full bg-red-500 px-1.5 py-0.2 text-[10px] font-bold text-white animate-pulse">
                    {adminUnreadTotal}
                  </span>
                )}
              </button>
            </div>
          ) : (
            currentUser.role === 'student' && (
              <button
                type="button"
                onClick={() => setShowNewChatPicker(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Message Any Alumni</span>
              </button>
            )
          )}
        </div>
      </div>

      {/* Main Split-Pane Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 h-[660px]">
        {/* Left Conversation Sidebar */}
        <div className="lg:col-span-4 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50/60 overflow-hidden max-h-[260px] lg:max-h-full">
          <div className="p-3 space-y-2.5 border-b border-slate-200 bg-white">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isAdmin && adminScope === 'oversight'
                    ? 'Search student, alumni, USN, company...'
                    : 'Search conversations...'
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-2 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`rounded-lg px-2.5 py-1 transition ${
                  filterMode === 'all'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All ({activeList.length})
              </button>
              {!(isAdmin && adminScope === 'oversight') && (
                <button
                  type="button"
                  onClick={() => setFilterMode('unread')}
                  className={`rounded-lg px-2.5 py-1 transition ${
                    filterMode === 'unread'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Unread ({activeList.filter((t) => t.unreadCount > 0).length})
                </button>
              )}
              <button
                type="button"
                onClick={() => setFilterMode('media')}
                className={`rounded-lg px-2.5 py-1 flex items-center gap-1 transition ${
                  filterMode === 'media'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Film className="h-3 w-3" />
                <span>With Media</span>
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {filteredList.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                <Users className="h-8 w-8 mx-auto mb-2 opacity-30" />
                <p>No conversations match this filter.</p>
                {currentUser.role === 'student' && (
                  <button
                    type="button"
                    onClick={() => setShowNewChatPicker(true)}
                    className="mt-3 inline-flex items-center gap-1 rounded-xl bg-indigo-50 px-3 py-1.5 font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Start Chat with Alumni</span>
                  </button>
                )}
              </div>
            ) : (
              filteredList.map((thread) => {
                const isSelected = selectedThread?.connectionId === thread.connectionId;
                const isOversightItem = isAdmin && adminScope === 'oversight';
                const lastPreview = thread.lastMessage
                  ? thread.lastMessage.content ||
                    (thread.lastMessage.attachments?.length
                      ? `📎 ${thread.lastMessage.attachments[0].name}`
                      : 'Message')
                  : 'No messages yet — click to open';

                return (
                  <button
                    key={thread.connectionId}
                    type="button"
                    onClick={() => setSelectedConnectionId(thread.connectionId)}
                    className={`w-full text-left p-3.5 flex items-start gap-3 transition ${
                      isSelected
                        ? 'bg-indigo-50/90 border-l-4 border-l-indigo-600'
                        : 'hover:bg-white'
                    }`}
                  >
                    <UserAvatar
                      profile={thread.peerProfile}
                      name={thread.peerName}
                      role={thread.peerRole}
                      size="md"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-bold text-slate-900">
                          {thread.title}
                        </span>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {formatTimeShort(thread.lastMessage?.created_at)}
                        </span>
                      </div>

                      <div className="mt-0.5 flex items-center gap-1.5">
                        <span
                          className={`rounded px-1.5 py-0 text-[9px] font-bold uppercase ${
                            thread.kind === 'admin_support'
                              ? 'bg-purple-100 text-purple-800'
                              : thread.kind === 'mentorship'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {thread.kind === 'admin_support'
                            ? 'Admin'
                            : thread.kind === 'mentorship'
                            ? 'Mentorship'
                            : 'Direct'}
                        </span>
                        <span className="truncate text-[10px] text-slate-500">
                          {thread.subtitle}
                        </span>
                      </div>

                      <div className="mt-1 flex items-center justify-between gap-2">
                        <p className="truncate text-[11px] text-slate-600">
                          {thread.lastMessage ? (
                            <>
                              <span className="font-semibold text-slate-700">
                                {thread.lastMessage.sender_id === currentUser.id
                                  ? 'You: '
                                  : `${thread.lastMessage.sender_name.split(' ')[0]}: `}
                              </span>
                              {lastPreview}
                            </>
                          ) : (
                            <span className="italic text-slate-400">{lastPreview}</span>
                          )}
                        </p>

                        {isOversightItem ? (
                          <span className="shrink-0 rounded-full bg-purple-100 px-1.5 py-0.5 text-[10px] font-bold text-purple-800">
                            {thread.messageCount}
                          </span>
                        ) : (
                          thread.unreadCount > 0 && (
                            <span className="shrink-0 rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                              {thread.unreadCount}
                            </span>
                          )
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Active Chat Canvas */}
        <div className="lg:col-span-8 flex flex-col h-full overflow-hidden">
          {selectedThread ? (
            <RichChatPane
              key={selectedThread.connectionId}
              connectionId={selectedThread.connectionId}
              title={selectedThread.title}
              subtitle={selectedThread.subtitle}
              currentUser={currentUser}
              receiver={{
                id: selectedThread.peerId,
                name: selectedThread.peerName,
                role: selectedThread.peerRole,
              }}
              readOnly={isAdmin && adminScope === 'oversight'}
              onStartCall={onStartCall}
              headerExtra={
                isAdmin && adminScope === 'oversight' ? (
                  <div className="hidden sm:flex items-center gap-1.5 mr-1">
                    {selectedThread.studentId && (
                      <button
                        type="button"
                        onClick={() => handleOpenAdminDirectWith(selectedThread.studentId!)}
                        className="rounded-xl bg-blue-500/20 hover:bg-blue-500/30 border border-blue-400/30 px-2.5 py-1 text-[11px] font-semibold text-blue-100 flex items-center gap-1 transition"
                        title="Message Student directly"
                      >
                        <span>Msg Student</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    )}
                    {selectedThread.alumniId && (
                      <button
                        type="button"
                        onClick={() => handleOpenAdminDirectWith(selectedThread.alumniId!)}
                        className="rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 px-2.5 py-1 text-[11px] font-semibold text-emerald-100 flex items-center gap-1 transition"
                        title="Message Alumni directly"
                      >
                        <span>Msg Alumni</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                ) : undefined
              }
            />
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center bg-slate-50 p-8 text-center">
              <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-3xl bg-indigo-100 text-indigo-600">
                <Sparkles className="h-8 w-8" />
              </div>
              <h4 className="text-base font-bold text-slate-800">Select a Conversation</h4>
              <p className="mt-1 max-w-sm text-xs text-slate-500">
                Choose a thread on the left to send messages, share files & videos, or start a live video call.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* New Chat Picker Modal (Student -> Any Verified Alumni) */}
      {showNewChatPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-lg overflow-hidden rounded-3xl bg-white border border-slate-200 shadow-2xl">
            <div className="flex items-center justify-between bg-gradient-to-r from-blue-900 to-indigo-900 px-5 py-4 text-white">
              <div>
                <h4 className="text-sm font-bold">Start Direct Message with Verified Alumni</h4>
                <p className="text-[11px] text-blue-200">
                  All BEC ISE Student ↔ Alumni chats are supervised by Faculty Admin.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewChatPicker(false)}
                className="rounded-lg p-1 text-white/80 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto divide-y divide-slate-100 p-3">
              {verifiedAlumni.map((alm) => (
                <button
                  key={alm.id}
                  type="button"
                  onClick={() => handlePickAlumniForStudent(alm.user_id)}
                  className="w-full flex items-center justify-between gap-3 rounded-2xl p-3 text-left hover:bg-indigo-50/70 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <UserAvatar profile={alm.profile} role="alumni" size="md" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-bold text-slate-900">
                          {alm.profile.full_name}
                        </span>
                        <CheckCircle className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                      </div>
                      <p className="truncate text-xs text-slate-500">
                        {alm.job_role} at {alm.company} • Batch {alm.graduation_year}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white flex items-center gap-1">
                    <Video className="h-3 w-3" />
                    <span>Chat</span>
                  </span>
                </button>
              ))}
              {verifiedAlumni.length === 0 && (
                <p className="py-8 text-center text-xs text-slate-400">
                  No verified alumni available yet.
                </p>
              )}
              {allStudents.length < 0 && <span />}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
