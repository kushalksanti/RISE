import { RealtimeChannel } from '@supabase/supabase-js';
import {
  AdminAuditLog,
  AlumniProfile,
  AlumniStory,
  Announcement,
  CallSessionRecord,
  CallSignalPayload,
  CareerRoadmap,
  ChatAttachment,
  ChatMessage,
  ChatThreadSummary,
  CurrentUserSession,
  EventWebinar,
  FacultyProfile,
  KnowledgeResource,
  MentorshipActivity,
  MentorshipConnection,
  MentorshipFeedback,
  MentorshipGoal,
  MentorshipRequest,
  MockInterview,
  ModerationReport,
  NotificationItem,
  Profile,
  ReferralOpportunity,
  ReferralRequest,
  StudentProfile,
  UserRole,
} from '../types/database';
import { registerCloudMediaUploader } from './mediaStorage';
import {
  clearSupabaseConfig,
  dataUrlToBlob,
  getCloudClient,
  getSupabaseConfig,
  isSupabaseConfigured,
  isValidEmailAddress,
  resetSupabaseConfig,
  saveSupabaseConfig,
  SupabaseRuntimeConfig,
  updateSupabaseConfig,
  uploadCloudFile,
  validatePasswordStrength,
  validateStakeholderRegistration,
} from './supabaseClient';

export type { ChatMessage, SupabaseRuntimeConfig };
export {
  clearSupabaseConfig,
  getCloudClient,
  getSupabaseConfig,
  isSupabaseConfigured,
  resetSupabaseConfig,
  saveSupabaseConfig,
  updateSupabaseConfig,
  validatePasswordStrength,
  validateStakeholderRegistration,
};

export interface MentorshipNotification {
  id: string;
  recipient_id?: string;
  recipient_role?: UserRole;
  connection_id: string;
  sender_id?: string;
  sender_name?: string;
  sender_role?: UserRole;
  type?: NotificationItem['type'];
  title: string;
  message: string;
  created_at: string;
  read: boolean;
}

// =========================================================================
// Rate Limiting & Pending Registration Helpers
// =========================================================================

const PENDING_REG_KEY = 'rise_pending_registration_v1';
const OTP_RATE_LIMIT_KEY = 'rise_otp_rate_limit_v1';
const OTP_MAX_REQUESTS = 5;
const OTP_WINDOW_MS = 15 * 60 * 1000;
const OTP_COOLDOWN_MS = 60 * 1000;

interface PendingRegistrationPayload {
  email: string;
  role: 'student' | 'alumni' | 'faculty';
  fullName: string;
  data: Record<string, any>;
  createdAt: number;
}

function savePendingRegistration(payload: PendingRegistrationPayload): void {
  try {
    sessionStorage.setItem(PENDING_REG_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage errors
  }
}

function loadPendingRegistration(email?: string): PendingRegistrationPayload | null {
  try {
    const raw = sessionStorage.getItem(PENDING_REG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingRegistrationPayload;
    if (email && parsed.email.toLowerCase() !== email.toLowerCase()) return null;
    return parsed;
  } catch {
    return null;
  }
}

function clearPendingRegistration(): void {
  try {
    sessionStorage.removeItem(PENDING_REG_KEY);
  } catch {
    // Ignore
  }
}

export function checkOtpRateLimit(email: string): {
  allowed: boolean;
  waitSeconds: number;
  remainingAttempts: number;
  reason?: string;
} {
  const cleanEmail = (email || '').trim().toLowerCase();
  const now = Date.now();
  try {
    const raw = sessionStorage.getItem(OTP_RATE_LIMIT_KEY);
    const map: Record<string, number[]> = raw ? JSON.parse(raw) : {};
    const recent = (map[cleanEmail] || []).filter((ts) => now - ts < OTP_WINDOW_MS);

    if (recent.length > 0) {
      const last = recent[recent.length - 1];
      const sinceLast = now - last;
      if (sinceLast < OTP_COOLDOWN_MS) {
        const waitSeconds = Math.ceil((OTP_COOLDOWN_MS - sinceLast) / 1000);
        return {
          allowed: false,
          waitSeconds,
          remainingAttempts: Math.max(0, OTP_MAX_REQUESTS - recent.length),
          reason: `Please wait ${waitSeconds}s before requesting another verification code.`,
        };
      }
    }

    if (recent.length >= OTP_MAX_REQUESTS) {
      const oldest = recent[0];
      const waitSeconds = Math.ceil((OTP_WINDOW_MS - (now - oldest)) / 1000);
      return {
        allowed: false,
        waitSeconds,
        remainingAttempts: 0,
        reason: `Too many OTP requests. Please try again in ${Math.ceil(waitSeconds / 60)} minute(s).`,
      };
    }

    return {
      allowed: true,
      waitSeconds: 0,
      remainingAttempts: OTP_MAX_REQUESTS - recent.length,
    };
  } catch {
    return { allowed: true, waitSeconds: 0, remainingAttempts: OTP_MAX_REQUESTS };
  }
}

function recordOtpRequest(email: string): void {
  const cleanEmail = (email || '').trim().toLowerCase();
  const now = Date.now();
  try {
    const raw = sessionStorage.getItem(OTP_RATE_LIMIT_KEY);
    const map: Record<string, number[]> = raw ? JSON.parse(raw) : {};
    const recent = (map[cleanEmail] || []).filter((ts) => now - ts < OTP_WINDOW_MS);
    recent.push(now);
    map[cleanEmail] = recent;
    sessionStorage.setItem(OTP_RATE_LIMIT_KEY, JSON.stringify(map));
  } catch {
    // Ignore
  }
}

// =========================================================================
// In-Memory Cloud Cache & Reactive Listeners
// =========================================================================

interface CloudStoreState {
  authReady: boolean;
  cloudConnected: boolean;
  syncError: string | null;
  currentUser: CurrentUserSession | null;
  profiles: Profile[];
  studentProfiles: StudentProfile[];
  alumniProfiles: AlumniProfile[];
  facultyProfiles: FacultyProfile[];
  requests: MentorshipRequest[];
  connections: MentorshipConnection[];
  goals: MentorshipGoal[];
  activities: MentorshipActivity[];
  feedbacks: MentorshipFeedback[];
  announcements: Announcement[];
  notifications: NotificationItem[];
  messages: ChatMessage[];
  callSessions: CallSessionRecord[];
  referrals: ReferralOpportunity[];
  referralRequests: ReferralRequest[];
  mockInterviews: MockInterview[];
  roadmaps: CareerRoadmap[];
  savedRoadmapIds: string[];
  stories: AlumniStory[];
  knowledgeResources: KnowledgeResource[];
  events: EventWebinar[];
  moderationReports: ModerationReport[];
  auditLogs: AdminAuditLog[];
  onlineUserIds: string[];
}

const state: CloudStoreState = {
  authReady: false,
  cloudConnected: false,
  syncError: null,
  currentUser: null,
  profiles: [],
  studentProfiles: [],
  alumniProfiles: [],
  facultyProfiles: [],
  requests: [],
  connections: [],
  goals: [],
  activities: [],
  feedbacks: [],
  announcements: [],
  notifications: [],
  messages: [],
  callSessions: [],
  referrals: [],
  referralRequests: [],
  mockInterviews: [],
  roadmaps: [],
  savedRoadmapIds: [],
  stories: [],
  knowledgeResources: [],
  events: [],
  moderationReports: [],
  auditLogs: [],
  onlineUserIds: [],
};

const listeners = new Set<() => void>();
const callSignalListeners = new Set<(signal: CallSignalPayload) => void>();
const typingMap = new Map<string, { connectionId: string; userId: string; userName: string; expiresAt: number }>();

let localBroadcast: BroadcastChannel | null = null;
if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
  try {
    localBroadcast = new BroadcastChannel('rise_local_tab_mirror_v2');
    localBroadcast.onmessage = (event) => {
      const payload = event.data;
      if (!payload) return;
      if (payload.kind === 'call_signal' && payload.signal) {
        dispatchCallSignal(payload.signal);
      } else if (payload.kind === 'typing' && payload.entry) {
        typingMap.set(`${payload.entry.connectionId}__${payload.entry.userId}`, payload.entry);
        notifyListeners();
      }
    };
  } catch {
    localBroadcast = null;
  }
}

function notifyListeners() {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // Ignore UI listener error
    }
  });
}

function dispatchCallSignal(signal: CallSignalPayload) {
  callSignalListeners.forEach((fn) => {
    try {
      fn(signal);
    } catch {
      // Ignore signal listener error
    }
  });
}

// =========================================================================
// Realtime Channels (Presence, Postgres Changes, Call Signaling, Typing)
// =========================================================================

let pgChannel: RealtimeChannel | null = null;
let presenceChannel: RealtimeChannel | null = null;
let inboxCallChannel: RealtimeChannel | null = null;
let adminCallChannel: RealtimeChannel | null = null;
const activeCallChannels = new Map<string, RealtimeChannel>();
const typingChannels = new Map<string, RealtimeChannel>();

function teardownRealtimeChannels() {
  const client = getCloudClient();
  if (!client) return;
  if (pgChannel) {
    void client.removeChannel(pgChannel);
    pgChannel = null;
  }
  if (presenceChannel) {
    void client.removeChannel(presenceChannel);
    presenceChannel = null;
  }
  if (inboxCallChannel) {
    void client.removeChannel(inboxCallChannel);
    inboxCallChannel = null;
  }
  if (adminCallChannel) {
    void client.removeChannel(adminCallChannel);
    adminCallChannel = null;
  }
  activeCallChannels.forEach((ch) => void client.removeChannel(ch));
  activeCallChannels.clear();
  typingChannels.forEach((ch) => void client.removeChannel(ch));
  typingChannels.clear();
  state.onlineUserIds = [];
}

function setupRealtimeChannels(userId: string, role: UserRole, onlineVisible: boolean) {
  const client = getCloudClient();
  if (!client || !userId) return;

  teardownRealtimeChannels();

  // 1. User's dedicated call inbox channel (receives incoming call invites/cancels across devices)
  inboxCallChannel = client
    .channel(`rise:calls:inbox:${userId}`)
    .on('broadcast', { event: 'call_signal' }, ({ payload }) => {
      if (payload) dispatchCallSignal(payload as CallSignalPayload);
    })
    .subscribe();

  if (role === 'admin' || role === 'faculty') {
    adminCallChannel = client
      .channel('rise:calls:inbox:admin')
      .on('broadcast', { event: 'call_signal' }, ({ payload }) => {
        if (payload) dispatchCallSignal(payload as CallSignalPayload);
      })
      .subscribe();
  }

  // 2. Presence channel for online/offline status (respecting privacy toggle)
  presenceChannel = client.channel('rise:presence', {
    config: { presence: { key: userId } },
  });

  presenceChannel
    .on('presence', { event: 'sync' }, () => {
      const presenceState = presenceChannel?.presenceState() || {};
      const online: string[] = [];
      Object.entries(presenceState).forEach(([key, entries]) => {
        const list = Array.isArray(entries) ? entries : [];
        if (list.some((item: any) => item?.visible !== false)) {
          online.push(key);
        }
      });
      state.onlineUserIds = online;
      notifyListeners();
    })
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await presenceChannel?.track({
          user_id: userId,
          visible: onlineVisible,
          at: new Date().toISOString(),
        });
      }
    });

  // 3. Postgres Realtime Sync
  pgChannel = client
    .channel(`rise:pg:${userId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, (payload) => {
      const row = payload.new as any;
      if (!row || (row.sender_id !== userId && row.receiver_id !== userId)) return;
      const mapped = mapMessageRow(row);
      const existsIdx = state.messages.findIndex((m) => m.id === mapped.id);
      if (existsIdx >= 0) {
        state.messages[existsIdx] = mapped;
      } else {
        state.messages = [...state.messages, mapped];
      }
      // Mark delivered if current user is the receiver
      if (mapped.receiver_id === userId && !(mapped.delivered_to || []).includes(userId)) {
        void markMessageDelivered(mapped.id, userId);
      }
      notifyListeners();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, () => {
      void refreshNotifications();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'mentorship_requests' }, () => {
      void refreshMentorshipData();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'mentorship_connections' }, () => {
      void refreshMentorshipData();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'referral_requests' }, () => {
      void refreshCareerModules();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'mock_interviews' }, () => {
      void refreshCareerModules();
    })
    .subscribe();
}

export function joinCallSignalingRoom(callId: string): void {
  const client = getCloudClient();
  if (!client || !callId || activeCallChannels.has(callId)) return;
  const channel = client
    .channel(`rise:call:${callId}`)
    .on('broadcast', { event: 'call_signal' }, ({ payload }) => {
      if (payload) dispatchCallSignal(payload as CallSignalPayload);
    })
    .subscribe();
  activeCallChannels.set(callId, channel);
}

export function leaveCallSignalingRoom(callId: string): void {
  const client = getCloudClient();
  const channel = activeCallChannels.get(callId);
  if (client && channel) {
    void client.removeChannel(channel);
  }
  activeCallChannels.delete(callId);
}

// =========================================================================
// Row Mappers & Enrichment
// =========================================================================

function mapMessageRow(row: any): ChatMessage {
  return {
    id: row.id,
    connection_id: row.connection_id,
    sender_id: row.sender_id,
    sender_name: row.sender_name,
    sender_role: row.sender_role,
    receiver_id: row.receiver_id,
    receiver_name: row.receiver_name || undefined,
    receiver_role: row.receiver_role || undefined,
    content: row.content || '',
    attachments: Array.isArray(row.attachments) ? row.attachments : undefined,
    reply_to: row.reply_to || undefined,
    reactions: Array.isArray(row.reactions) ? row.reactions : undefined,
    read_by: Array.isArray(row.read_by) ? row.read_by : [],
    delivered_to: Array.isArray(row.delivered_to) ? row.delivered_to : [],
    message_type: row.message_type || 'text',
    call_meta: row.call_meta || undefined,
    is_reported: Boolean(row.is_reported),
    created_at: row.created_at,
  };
}

function getProfileById(userId: string): Profile | undefined {
  return state.profiles.find((p) => p.id === userId);
}

function getStudentProfileByUserId(userId: string): StudentProfile | undefined {
  return state.studentProfiles.find((s) => s.user_id === userId);
}

function getAlumniProfileByUserId(userId: string): AlumniProfile | undefined {
  return state.alumniProfiles.find((a) => a.user_id === userId);
}

function enrichRequest(req: MentorshipRequest): MentorshipRequest {
  const stuProf = getProfileById(req.student_id);
  const stuDetails = getStudentProfileByUserId(req.student_id);
  const almProf = getProfileById(req.alumni_id);
  const almDetails = getAlumniProfileByUserId(req.alumni_id);
  return {
    ...req,
    student: stuProf && stuDetails ? { profile: stuProf, student_profile: stuDetails } : req.student,
    alumni: almProf && almDetails ? { profile: almProf, alumni_profile: almDetails } : req.alumni,
  };
}

function enrichConnection(conn: MentorshipConnection): MentorshipConnection {
  const stuProf = getProfileById(conn.student_id);
  const stuDetails = getStudentProfileByUserId(conn.student_id);
  const almProf = getProfileById(conn.alumni_id);
  const almDetails = getAlumniProfileByUserId(conn.alumni_id);
  return {
    ...conn,
    student: stuProf && stuDetails ? { profile: stuProf, student_profile: stuDetails } : conn.student,
    alumni: almProf && almDetails ? { profile: almProf, alumni_profile: almDetails } : conn.alumni,
  };
}

// =========================================================================
// Cloud Hydration Functions
// =========================================================================

async function refreshNotifications() {
  const client = getCloudClient();
  const user = state.currentUser?.profile;
  if (!client || !user) return;

  const { data } = await client
    .from('notifications')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(120);

  if (data) {
    state.notifications = data as NotificationItem[];
    notifyListeners();
  }
}

async function refreshMentorshipData() {
  const client = getCloudClient();
  const user = state.currentUser?.profile;
  if (!client || !user) return;

  const [reqRes, connRes, goalRes, actRes, fbRes] = await Promise.all([
    client.from('mentorship_requests').select('*').order('created_at', { ascending: false }),
    client.from('mentorship_connections').select('*').order('created_at', { ascending: false }),
    client.from('mentorship_goals').select('*').order('created_at', { ascending: false }),
    client.from('mentorship_activities').select('*').order('activity_date', { ascending: false }),
    client.from('mentorship_feedback').select('*').order('created_at', { ascending: false }),
  ]);

  if (reqRes.data) state.requests = reqRes.data as MentorshipRequest[];
  if (connRes.data) state.connections = connRes.data as MentorshipConnection[];
  if (goalRes.data) state.goals = goalRes.data as MentorshipGoal[];
  if (actRes.data) state.activities = actRes.data as MentorshipActivity[];
  if (fbRes.data) {
    state.feedbacks = (fbRes.data as any[]).map((fb) => ({
      ...fb,
      student_name: getProfileById(fb.student_id)?.full_name || 'Student',
      alumni_name: getProfileById(fb.alumni_id)?.full_name || 'Alumni',
    }));
  }
  notifyListeners();
}

async function refreshCareerModules() {
  const client = getCloudClient();
  const user = state.currentUser?.profile;
  if (!client) return;

  const [evRes] = await Promise.all([
    client.from('events_webinars').select('*').order('event_date', { ascending: true }),
  ]);

  if (evRes.data) {
    state.events = evRes.data as EventWebinar[];
  }

  if (!user) {
    notifyListeners();
    return;
  }

  const [
    refRes,
    refReqRes,
    intRes,
    roadRes,
    savedRoadRes,
    storyRes,
    knowRes,
    evRegRes,
  ] = await Promise.all([
    client.from('referral_opportunities').select('*').order('created_at', { ascending: false }),
    client.from('referral_requests').select('*').order('created_at', { ascending: false }),
    client.from('mock_interviews').select('*').order('created_at', { ascending: false }),
    client.from('career_roadmaps').select('*').order('created_at', { ascending: false }),
    client.from('saved_roadmaps').select('roadmap_id').eq('user_id', user.id),
    client.from('alumni_stories').select('*').order('created_at', { ascending: false }),
    client.from('knowledge_resources').select('*').order('created_at', { ascending: false }),
    client.from('event_registrations').select('*'),
  ]);

  if (refRes.data) {
    state.referrals = (refRes.data as any[]).map((r) => {
      const almProf = getProfileById(r.alumni_id);
      const almDet = getAlumniProfileByUserId(r.alumni_id);
      return {
        ...r,
        alumni_name: almProf?.full_name || 'Verified Alumni',
        alumni_role: almDet?.job_role,
        alumni_company: almDet?.company,
      };
    });
  }

  if (refReqRes.data) {
    state.referralRequests = (refReqRes.data as any[]).map((rr) => {
      const opp = state.referrals.find((o) => o.id === rr.opportunity_id);
      const stuProf = getProfileById(rr.student_id);
      const stuDet = getStudentProfileByUserId(rr.student_id);
      const almProf = getProfileById(rr.alumni_id);
      return {
        ...rr,
        opportunity: opp,
        student_name: stuProf?.full_name || 'Student',
        student_usn: stuDet?.usn,
        student_skills: stuDet?.skills || [],
        alumni_name: almProf?.full_name || 'Alumni',
      };
    });
  }

  if (intRes.data) {
    state.mockInterviews = (intRes.data as any[]).map((mi) => {
      const stuProf = getProfileById(mi.student_id);
      const stuDet = getStudentProfileByUserId(mi.student_id);
      const almProf = getProfileById(mi.alumni_id);
      const almDet = getAlumniProfileByUserId(mi.alumni_id);
      return {
        ...mi,
        student_name: stuProf?.full_name || 'Student',
        student_usn: stuDet?.usn,
        alumni_name: almProf?.full_name || 'Alumni',
        alumni_company: almDet?.company,
      };
    });
  }

  if (roadRes.data) {
    state.roadmaps = (roadRes.data as any[]).map((rm) => {
      const almProf = getProfileById(rm.alumni_id);
      const almDet = getAlumniProfileByUserId(rm.alumni_id);
      return {
        ...rm,
        alumni_name: almProf?.full_name || 'Alumni Mentor',
        alumni_company: almDet?.company,
        alumni_batch: almDet?.graduation_year,
      };
    });
  }

  if (savedRoadRes.data) {
    state.savedRoadmapIds = (savedRoadRes.data as any[]).map((s) => s.roadmap_id);
  }

  if (storyRes.data) {
    state.stories = (storyRes.data as any[]).map((st) => {
      const almProf = getProfileById(st.alumni_id);
      const almDet = getAlumniProfileByUserId(st.alumni_id);
      return {
        ...st,
        alumni_name: almProf?.full_name || 'BEC ISE Alumni',
        alumni_company: almDet?.company,
        alumni_role: almDet?.job_role,
        alumni_batch: almDet?.graduation_year,
      };
    });
  }

  if (knowRes.data) {
    state.knowledgeResources = (knowRes.data as any[]).map((kr) => {
      const authProf = getProfileById(kr.author_id);
      return {
        ...kr,
        author_name: authProf?.full_name || 'BEC ISE Contributor',
        author_role: authProf?.role,
      };
    });
  }

  if (evRegRes.data && evRes.data) {
    const regMap = new Map<string, string[]>();
    (evRegRes.data as any[]).forEach((row) => {
      const list = regMap.get(row.event_id) || [];
      list.push(row.user_id);
      regMap.set(row.event_id, list);
    });
    state.events = (evRes.data as EventWebinar[]).map((ev) => ({
      ...ev,
      registered_user_ids: regMap.get(ev.id) || [],
    }));
  }

  notifyListeners();
}

export async function syncAllFromCloud(): Promise<void> {
  const client = getCloudClient();
  if (!client) {
    state.authReady = true;
    state.cloudConnected = false;
    state.syncError = 'Supabase is not configured.';
    notifyListeners();
    return;
  }

  try {
    // Publicly readable directory & announcements
    const [profRes, almRes, annRes, evRes] = await Promise.all([
      client.from('profiles').select('*'),
      client.from('alumni_profiles').select('*'),
      client.from('announcements').select('*').order('created_at', { ascending: false }),
      client.from('events_webinars').select('*').order('event_date', { ascending: true }),
    ]);

    if (profRes.data) state.profiles = profRes.data as Profile[];
    if (almRes.data) {
      state.alumniProfiles = (almRes.data as any[]).map((a) => ({
        ...a,
        isVerified: a.verification_status === 'approved',
        is_verified: a.verification_status === 'approved',
      }));
    }
    if (annRes.data) state.announcements = annRes.data as Announcement[];
    if (evRes.data) state.events = evRes.data as EventWebinar[];

    state.cloudConnected = !profRes.error || profRes.error.code !== 'PGRST301';
    state.syncError = null;

    const { data: sessionData } = await client.auth.getSession();
    const authUser = sessionData?.session?.user;

    if (!authUser || !authUser.email_confirmed_at) {
      state.currentUser = null;
      state.authReady = true;
      teardownRealtimeChannels();
      notifyListeners();
      return;
    }

    // Ensure profile exists if user verified via email link redirect
    await ensureProfileProvisionedFromPending(authUser.id, authUser.email || '');

    const [
      ownProfileRes,
      stuRes,
      facRes,
      msgRes,
      callRes,
      repRes,
      auditRes,
    ] = await Promise.all([
      client.from('profiles').select('*').eq('id', authUser.id).maybeSingle(),
      client.from('student_profiles').select('*'),
      client.from('faculty_profiles').select('*'),
      client.from('messages').select('*').order('created_at', { ascending: true }).limit(500),
      client.from('call_sessions').select('*').order('started_at', { ascending: false }).limit(100),
      client.from('moderation_reports').select('*').order('created_at', { ascending: false }),
      client.from('admin_audit_logs').select('*').order('created_at', { ascending: false }).limit(200),
    ]);

    if (stuRes.data) state.studentProfiles = stuRes.data as StudentProfile[];
    if (facRes.data) state.facultyProfiles = facRes.data as FacultyProfile[];
    if (msgRes.data) state.messages = (msgRes.data as any[]).map(mapMessageRow);
    if (callRes.data) state.callSessions = callRes.data as CallSessionRecord[];

    const ownProfile = (ownProfileRes.data as Profile | null) || getProfileById(authUser.id) || null;
    if (!ownProfile) {
      state.currentUser = null;
      state.authReady = true;
      notifyListeners();
      return;
    }

    if (ownProfile.status === 'suspended' || ownProfile.status === 'deactivated') {
      await client.auth.signOut();
      state.currentUser = null;
      state.authReady = true;
      state.syncError = 'Your account has been suspended by the department administrator.';
      notifyListeners();
      return;
    }

    // Merge own profile into state.profiles
    if (!state.profiles.some((p) => p.id === ownProfile.id)) {
      state.profiles = [...state.profiles, ownProfile];
    }

    if (repRes.data) {
      state.moderationReports = (repRes.data as any[]).map((r) => ({
        ...r,
        reporter_name: getProfileById(r.reporter_id)?.full_name || 'User',
        reported_user_name: r.reported_user_id
          ? getProfileById(r.reported_user_id)?.full_name || 'User'
          : undefined,
      }));
    }

    if (auditRes.data) {
      state.auditLogs = (auditRes.data as any[]).map((l) => ({
        ...l,
        admin_name: getProfileById(l.admin_id)?.full_name || 'Admin',
      }));
    }

    const stuProfile = state.studentProfiles.find((s) => s.user_id === ownProfile.id) || null;
    const almProfile = state.alumniProfiles.find((a) => a.user_id === ownProfile.id) || null;
    const facProfile = state.facultyProfiles.find((f) => f.user_id === ownProfile.id) || null;

    state.currentUser = {
      profile: ownProfile,
      studentProfile: stuProfile,
      alumniProfile: almProfile,
      facultyProfile: facProfile,
    };

    await Promise.all([
      refreshNotifications(),
      refreshMentorshipData(),
      refreshCareerModules(),
    ]);

    setupRealtimeChannels(
      ownProfile.id,
      ownProfile.role,
      ownProfile.online_status_visible !== false
    );

    state.authReady = true;
    notifyListeners();
  } catch (err: any) {
    state.authReady = true;
    state.syncError = err?.message || 'Unable to sync with Supabase cloud.';
    notifyListeners();
  }
}

async function ensureProfileProvisionedFromPending(userId: string, email: string): Promise<void> {
  const client = getCloudClient();
  if (!client) return;

  const { data: existing } = await client
    .from('profiles')
    .select('id')
    .eq('id', userId)
    .maybeSingle();

  if (existing) {
    clearPendingRegistration();
    return;
  }

  const pending = loadPendingRegistration(email);
  if (!pending) return;

  await provisionUserProfileInCloud(userId, pending);
  clearPendingRegistration();
}

async function provisionUserProfileInCloud(
  userId: string,
  pending: PendingRegistrationPayload
): Promise<{ ok: boolean; error?: string }> {
  const client = getCloudClient();
  if (!client) return { ok: false, error: 'Supabase client is not configured.' };

  const dbRole: UserRole = pending.role === 'faculty' ? 'admin' : pending.role;
  const cleanEmail = pending.email.trim().toLowerCase();

  let uploadedAvatarUrl: string | null = pending.data.profileImage || null;
  if (uploadedAvatarUrl && uploadedAvatarUrl.startsWith('data:')) {
    try {
      const blob = await dataUrlToBlob(uploadedAvatarUrl);
      const cloudUrl = await uploadCloudFile({
        bucket: 'profile-photos',
        userId,
        fileName: 'avatar.jpg',
        blob,
        contentType: blob.type || 'image/jpeg',
      });
      if (cloudUrl) uploadedAvatarUrl = cloudUrl;
    } catch {
      // Keep fallback or null
    }
  }

  const { error: profErr } = await client.from('profiles').upsert({
    id: userId,
    full_name: pending.fullName.trim(),
    email: cleanEmail,
    role: dbRole,
    profile_image: uploadedAvatarUrl,
    phone: pending.data.phone || null,
    status: 'active',
    is_email_verified: true,
    online_status_visible: true,
    last_seen_at: new Date().toISOString(),
  });

  if (profErr) {
    return { ok: false, error: profErr.message };
  }

  if (pending.role === 'student') {
    const { error: stuErr } = await client.from('student_profiles').upsert({
      user_id: userId,
      usn: String(pending.data.usn || '').trim().toUpperCase(),
      department: pending.data.department || 'Information Science and Engineering',
      semester: Number(pending.data.semester) || 5,
      skills: pending.data.skills || [],
      interests: pending.data.interests || [],
      career_goals: pending.data.careerGoals || '',
      preferred_career_domain: pending.data.preferredCareerDomain || '',
      preferred_mentorship_areas: pending.data.preferredMentorshipAreas || [],
      projects: pending.data.projects || [],
    }, { onConflict: 'user_id' });
    if (stuErr) return { ok: false, error: stuErr.message };
  } else if (pending.role === 'alumni') {
    const { error: almErr } = await client.from('alumni_profiles').upsert({
      user_id: userId,
      usn: String(pending.data.usn || '').trim().toUpperCase(),
      department: 'Information Science and Engineering',
      graduation_year: Number(pending.data.graduationYear) || 2024,
      company: pending.data.company || '',
      job_role: pending.data.jobRole || '',
      skills: pending.data.skills || [],
      expertise: pending.data.expertise || [],
      experience: Number(pending.data.experience) || 1,
      linkedin_url: pending.data.linkedinUrl || '',
      bio: pending.data.bio || '',
      mentorship_interests: pending.data.mentorshipInterests || [],
      achievements: pending.data.achievements || [],
      is_available_for_mentorship: true,
      verification_status: 'pending',
    }, { onConflict: 'user_id' });
    if (almErr) return { ok: false, error: almErr.message };

    // Notify admins about new alumni pending verification
    await notifyAdmins(
      'New Alumni Awaiting Verification',
      `${pending.fullName} (${String(pending.data.usn || '').toUpperCase()}, ${pending.data.company}) verified email and is awaiting faculty approval.`,
      'system',
      userId,
      pending.fullName,
      'alumni'
    );
  } else if (pending.role === 'faculty') {
    const { error: facErr } = await client.from('faculty_profiles').upsert({
      user_id: userId,
      faculty_id: pending.data.facultyId || `BEC-ISE-FAC-${Date.now().toString().slice(-4)}`,
      department: pending.data.department || 'Department of Information Science and Engineering',
      designation: pending.data.designation || 'Faculty Coordinator',
      qualification: pending.data.qualification || 'Ph.D. / M.Tech',
      specialization: pending.data.specialization || [],
      experience: Number(pending.data.experience) || 8,
      office_location: pending.data.officeLocation || '',
      office_hours: pending.data.officeHours || '',
      phone: pending.data.phone || '',
      linkedin_url: pending.data.linkedinUrl || '',
      bio: pending.data.bio || '',
    }, { onConflict: 'user_id' });
    if (facErr) return { ok: false, error: facErr.message };
  }

  return { ok: true };
}

async function notifyAdmins(
  title: string,
  message: string,
  type: NotificationItem['type'],
  senderId?: string,
  senderName?: string,
  senderRole?: UserRole,
  connectionId?: string
) {
  const client = getCloudClient();
  if (!client) return;
  const admins = state.profiles.filter((p) => p.role === 'admin' || p.role === 'faculty');
  for (const adm of admins) {
    if (adm.id === senderId) continue;
    await client.from('notifications').insert({
      user_id: adm.id,
      recipient_role: 'admin',
      title,
      message,
      type,
      connection_id: connectionId || null,
      sender_id: senderId || null,
      sender_name: senderName || null,
      sender_role: senderRole || null,
    });
  }
}

// =========================================================================
// Genuine Email Registration, OTP Verification & Auth APIs (Module 1)
// =========================================================================

export async function beginEmailRegistration(params: {
  email: string;
  password: string;
  role: 'student' | 'alumni' | 'faculty';
  fullName: string;
  inviteCode?: string;
  profileData: Record<string, any>;
}): Promise<{ ok: boolean; error?: string }> {
  const cleanEmail = (params.email || '').trim().toLowerCase();
  const stakeholderCheck = validateStakeholderRegistration({
    email: cleanEmail,
    role: params.role,
    usn: params.profileData.usn,
  });
  if (!stakeholderCheck.valid) {
    return { ok: false, error: stakeholderCheck.reason };
  }

  const pwCheck = validatePasswordStrength(params.password);
  if (!pwCheck.valid) {
    return { ok: false, error: pwCheck.reason };
  }

  const rateCheck = checkOtpRateLimit(cleanEmail);
  if (!rateCheck.allowed) {
    return { ok: false, error: rateCheck.reason };
  }

  const client = getCloudClient();
  if (!client) {
    return {
      ok: false,
      error: 'Cloud authentication service is not configured. Configure Supabase URL & Anon Key first.',
    };
  }

  // Verify faculty eligibility server-side via RPC
  if (params.role === 'faculty') {
    const { data: eligible, error: rpcErr } = await client.rpc('verify_faculty_eligibility', {
      p_email: cleanEmail,
      p_invite_code: (params.inviteCode || '').trim(),
    });
    if (!rpcErr && eligible === false) {
      return {
        ok: false,
        error: 'Unauthorized role selection: Only official @becbgk.edu faculty or valid invite holders can register as Faculty/Admin.',
      };
    }
  }

  // Check duplicate USN or email in loaded profiles
  const existingEmail = state.profiles.find((p) => p.email.toLowerCase() === cleanEmail);
  if (existingEmail) {
    return {
      ok: false,
      error: 'An account with this email already exists. Please sign in instead.',
    };
  }

  if (params.profileData.usn) {
    const upperUsn = String(params.profileData.usn).trim().toUpperCase();
    const dupStu = state.studentProfiles.find((s) => s.usn.toUpperCase() === upperUsn);
    const dupAlm = state.alumniProfiles.find((a) => a.usn.toUpperCase() === upperUsn);
    if (dupStu || dupAlm) {
      return {
        ok: false,
        error: `USN ${upperUsn} is already registered on RISE-BEC.`,
      };
    }
  }

  savePendingRegistration({
    email: cleanEmail,
    role: params.role,
    fullName: params.fullName.trim(),
    data: params.profileData,
    createdAt: Date.now(),
  });

  const dbRole: UserRole = params.role === 'faculty' ? 'admin' : params.role;
  const { data, error } = await client.auth.signUp({
    email: cleanEmail,
    password: params.password,
    options: {
      emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
      data: {
        full_name: params.fullName.trim(),
        intended_role: dbRole,
      },
    },
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  // Supabase returns empty identities array if the email already exists
  if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    return {
      ok: false,
      error: 'This email is already registered. Please sign in or reset your password.',
    };
  }

  recordOtpRequest(cleanEmail);

  // If Supabase auto-confirmed (only when confirm-email is disabled on project), warn or still require OTP?
  // Note: When Confirm Email is enabled in Supabase Auth, session is null until verified!
  if (data?.session && data.user?.email_confirmed_at) {
    await provisionUserProfileInCloud(data.user.id, {
      email: cleanEmail,
      role: params.role,
      fullName: params.fullName.trim(),
      data: params.profileData,
      createdAt: Date.now(),
    });
    clearPendingRegistration();
    await syncAllFromCloud();
  }

  return { ok: true };
}

export async function verifyRegistrationOtpOrLink(
  email: string,
  token: string
): Promise<{ ok: boolean; error?: string }> {
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanToken = (token || '').trim();
  const client = getCloudClient();
  if (!client) return { ok: false, error: 'Supabase is not configured.' };

  if (!cleanToken) {
    return { ok: false, error: 'Please enter the 6-digit verification code sent to your email.' };
  }

  // Try signup OTP verification first, then email OTP fallback
  let verifyRes = await client.auth.verifyOtp({
    email: cleanEmail,
    token: cleanToken,
    type: 'signup',
  });

  if (verifyRes.error) {
    const retryEmail = await client.auth.verifyOtp({
      email: cleanEmail,
      token: cleanToken,
      type: 'email',
    });
    if (!retryEmail.error) {
      verifyRes = retryEmail;
    }
  }

  if (verifyRes.error || !verifyRes.data?.user) {
    return {
      ok: false,
      error: verifyRes.error?.message || 'Invalid or expired verification code. Please check your inbox or request a new code.',
    };
  }

  const user = verifyRes.data.user;
  const pending = loadPendingRegistration(cleanEmail);
  if (pending) {
    const prov = await provisionUserProfileInCloud(user.id, pending);
    if (!prov.ok) {
      return { ok: false, error: prov.error || 'Verified email, but failed to save profile.' };
    }
    clearPendingRegistration();
  }

  await syncAllFromCloud();
  return { ok: true };
}

export async function checkEmailVerificationStatus(email: string): Promise<{
  verified: boolean;
  error?: string;
}> {
  const client = getCloudClient();
  if (!client) return { verified: false, error: 'Supabase is not configured.' };

  const { data } = await client.auth.getUser();
  if (data?.user && data.user.email?.toLowerCase() === email.toLowerCase() && data.user.email_confirmed_at) {
    const pending = loadPendingRegistration(email);
    if (pending) {
      await provisionUserProfileInCloud(data.user.id, pending);
      clearPendingRegistration();
    }
    await syncAllFromCloud();
    return { verified: true };
  }

  return {
    verified: false,
    error: 'Email is not verified yet. Enter the OTP code from your inbox or click the confirmation link.',
  };
}

export async function sendEmailVerificationOtp(email: string): Promise<{
  ok: boolean;
  error?: string;
}> {
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!isValidEmailAddress(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid, non-disposable email address.' };
  }

  const rateCheck = checkOtpRateLimit(cleanEmail);
  if (!rateCheck.allowed) {
    return { ok: false, error: rateCheck.reason };
  }

  const client = getCloudClient();
  if (!client) return { ok: false, error: 'Supabase is not configured.' };

  const { error } = await client.auth.resend({
    type: 'signup',
    email: cleanEmail,
    options: {
      emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
    },
  });

  if (error) {
    // Fallback for passwordless OTP login flow
    const otpRes = await client.auth.signInWithOtp({
      email: cleanEmail,
      options: { shouldCreateUser: false },
    });
    if (otpRes.error) {
      return { ok: false, error: error.message || otpRes.error.message };
    }
  }

  recordOtpRequest(cleanEmail);
  return { ok: true };
}

export async function verifyEmailVerificationOtp(
  email: string,
  token: string
): Promise<{ ok: boolean; error?: string }> {
  return verifyRegistrationOtpOrLink(email, token);
}

export async function signInWithPasswordCloud(params: {
  email: string;
  password: string;
  selectedRole: UserRole;
}): Promise<{
  ok: boolean;
  user?: CurrentUserSession;
  needsVerification?: boolean;
  error?: string;
}> {
  const cleanEmail = (params.email || '').trim().toLowerCase();
  if (!isValidEmailAddress(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid non-disposable email address.' };
  }
  if (!params.password) {
    return { ok: false, error: 'Please enter your password.' };
  }

  const client = getCloudClient();
  if (!client) {
    return { ok: false, error: 'Supabase cloud backend is not configured.' };
  }

  const { data, error } = await client.auth.signInWithPassword({
    email: cleanEmail,
    password: params.password,
  });

  if (error) {
    const msg = error.message || 'Invalid credentials.';
    if (msg.toLowerCase().includes('email not confirmed')) {
      return {
        ok: false,
        needsVerification: true,
        error: 'Your email address is not verified yet. Please verify your email using the OTP or confirmation link sent to your inbox.',
      };
    }
    return { ok: false, error: msg };
  }

  const authUser = data.user;
  if (!authUser || !authUser.email_confirmed_at) {
    await client.auth.signOut();
    return {
      ok: false,
      needsVerification: true,
      error: 'Email verification is required before signing in.',
    };
  }

  await ensureProfileProvisionedFromPending(authUser.id, cleanEmail);

  const { data: profileRow, error: profErr } = await client
    .from('profiles')
    .select('*')
    .eq('id', authUser.id)
    .maybeSingle();

  if (profErr || !profileRow) {
    await client.auth.signOut();
    return {
      ok: false,
      error: 'Account profile record was not found. Please complete registration first.',
    };
  }

  if (profileRow.status === 'suspended' || profileRow.status === 'deactivated') {
    await client.auth.signOut();
    return {
      ok: false,
      error: 'Your account has been suspended or deactivated by an administrator.',
    };
  }

  const actualRole = profileRow.role as UserRole;
  const roleMatches =
    actualRole === params.selectedRole ||
    ((params.selectedRole === 'admin' || params.selectedRole === 'faculty') &&
      (actualRole === 'admin' || actualRole === 'faculty'));

  if (!roleMatches) {
    await client.auth.signOut();
    const label = actualRole === 'admin' || actualRole === 'faculty' ? 'Faculty / Admin' : actualRole;
    return {
      ok: false,
      error: `This account is registered as ${label}. Please switch to the ${label} tab to sign in.`,
    };
  }

  await syncAllFromCloud();
  return {
    ok: true,
    user: state.currentUser || undefined,
  };
}

export async function sendLoginOtpCloud(email: string): Promise<{ ok: boolean; error?: string }> {
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!isValidEmailAddress(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid non-disposable email address.' };
  }
  const rateCheck = checkOtpRateLimit(cleanEmail);
  if (!rateCheck.allowed) {
    return { ok: false, error: rateCheck.reason };
  }
  const client = getCloudClient();
  if (!client) return { ok: false, error: 'Supabase is not configured.' };

  const { error } = await client.auth.signInWithOtp({
    email: cleanEmail,
    options: { shouldCreateUser: false },
  });
  if (error) return { ok: false, error: error.message };
  recordOtpRequest(cleanEmail);
  return { ok: true };
}

export async function verifyLoginOtpCloud(
  email: string,
  token: string,
  selectedRole: UserRole
): Promise<{ ok: boolean; user?: CurrentUserSession; error?: string }> {
  const client = getCloudClient();
  if (!client) return { ok: false, error: 'Supabase is not configured.' };

  const { data, error } = await client.auth.verifyOtp({
    email: email.trim().toLowerCase(),
    token: token.trim(),
    type: 'email',
  });

  if (error || !data.user) {
    return { ok: false, error: error?.message || 'Invalid or expired OTP code.' };
  }

  const { data: profileRow } = await client
    .from('profiles')
    .select('*')
    .eq('id', data.user.id)
    .maybeSingle();

  if (!profileRow) {
    await client.auth.signOut();
    return { ok: false, error: 'No registered RISE-BEC profile found for this email.' };
  }

  if (profileRow.status !== 'active') {
    await client.auth.signOut();
    return { ok: false, error: 'This account is currently suspended.' };
  }

  const actualRole = profileRow.role as UserRole;
  const roleMatches =
    actualRole === selectedRole ||
    ((selectedRole === 'admin' || selectedRole === 'faculty') &&
      (actualRole === 'admin' || actualRole === 'faculty'));

  if (!roleMatches) {
    await client.auth.signOut();
    return { ok: false, error: `Role mismatch. Please sign in under the ${actualRole} tab.` };
  }

  await syncAllFromCloud();
  return { ok: true, user: state.currentUser || undefined };
}

export async function sendPasswordResetEmail(email: string): Promise<{ ok: boolean; error?: string }> {
  const client = getCloudClient();
  if (!client) return { ok: false, error: 'Supabase is not configured.' };
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!isValidEmailAddress(cleanEmail)) {
    return { ok: false, error: 'Enter a valid email address.' };
  }
  const { error } = await client.auth.resetPasswordForEmail(cleanEmail, {
    redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

// =========================================================================
// Messaging, Delivery/Read Receipts, Presence & Typing
// =========================================================================

export function getAdminSupportThreadId(userId: string): string {
  return `admin-support-${userId}`;
}

export function getDirectThreadId(studentId: string, alumniId: string): string {
  const existingConn = state.connections.find(
    (c) =>
      c.connection_status !== 'removed' &&
      ((c.student_id === studentId && c.alumni_id === alumniId) ||
        (c.student_id === alumniId && c.alumni_id === studentId))
  );
  if (existingConn) return existingConn.id;
  const pair = [studentId, alumniId].sort();
  return `dm-${pair[0]}__${pair[1]}`;
}

function formatAttachmentPreview(attachments?: ChatAttachment[], content?: string): string {
  const trimmed = (content || '').trim();
  if (trimmed) return trimmed;
  if (!attachments || attachments.length === 0) return 'Sent a message';
  if (attachments.length === 1) {
    const att = attachments[0];
    if (att.kind === 'image') return `📷 Sent a photo (${att.name})`;
    if (att.kind === 'video') return `🎬 Sent a video (${att.name})`;
    if (att.kind === 'audio') return `🎤 Sent a voice message`;
    return `📎 Sent a file (${att.name})`;
  }
  return `📎 Sent ${attachments.length} attachments`;
}

function resolvePrimaryAdminId(): string {
  const admin = state.profiles.find((p) => p.role === 'admin' || p.role === 'faculty');
  return admin?.id || '';
}

export async function fetchThreadMessages(connectionId: string): Promise<ChatMessage[]> {
  const client = getCloudClient();
  if (client && state.currentUser?.profile) {
    const { data } = await client
      .from('messages')
      .select('*')
      .eq('connection_id', connectionId)
      .order('created_at', { ascending: true });
    if (data) {
      const mapped = (data as any[]).map(mapMessageRow);
      const others = state.messages.filter((m) => m.connection_id !== connectionId);
      state.messages = [...others, ...mapped];
      return mapped;
    }
  }
  return fetchThreadMessagesSync(connectionId);
}

export function fetchThreadMessagesSync(connectionId: string): ChatMessage[] {
  return state.messages
    .filter((m) => m.connection_id === connectionId)
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
}

export async function sendThreadMessage(
  payload: Omit<ChatMessage, 'id' | 'created_at'>
): Promise<ChatMessage> {
  const client = getCloudClient();
  const normalizedReceiverId =
    payload.receiver_id === 'admin' ? resolvePrimaryAdminId() : payload.receiver_id;
  const receiverProfile = getProfileById(normalizedReceiverId);

  const createdLocal: ChatMessage = {
    ...payload,
    receiver_id: normalizedReceiverId,
    receiver_name: payload.receiver_name || receiverProfile?.full_name,
    receiver_role: payload.receiver_role || receiverProfile?.role,
    read_by: [payload.sender_id],
    delivered_to: [payload.sender_id],
    message_type:
      payload.message_type ||
      (payload.attachments && payload.attachments.length > 0 ? 'media' : 'text'),
    id: crypto.randomUUID ? crypto.randomUUID() : `msg_${Date.now()}`,
    created_at: new Date().toISOString(),
  };

  if (client && normalizedReceiverId) {
    const { data, error } = await client
      .from('messages')
      .insert({
        id: createdLocal.id,
        connection_id: createdLocal.connection_id,
        sender_id: createdLocal.sender_id,
        sender_name: createdLocal.sender_name,
        sender_role: createdLocal.sender_role,
        receiver_id: createdLocal.receiver_id,
        receiver_name: createdLocal.receiver_name || null,
        receiver_role: createdLocal.receiver_role || null,
        content: createdLocal.content,
        attachments: createdLocal.attachments || [],
        reply_to: createdLocal.reply_to || null,
        reactions: [],
        read_by: [createdLocal.sender_id],
        delivered_to: [createdLocal.sender_id],
        message_type: createdLocal.message_type,
        call_meta: createdLocal.call_meta || null,
      })
      .select()
      .maybeSingle();

    if (!error && data) {
      const saved = mapMessageRow(data);
      if (!state.messages.some((m) => m.id === saved.id)) {
        state.messages = [...state.messages, saved];
      }

      const preview = formatAttachmentPreview(saved.attachments, saved.content);
      const isCallEvent = saved.message_type === 'call_event';
      if (saved.receiver_id && saved.receiver_id !== saved.sender_id) {
        await client.from('notifications').insert({
          user_id: saved.receiver_id,
          recipient_role: saved.receiver_role || 'student',
          title: isCallEvent
            ? `Call update from ${saved.sender_name}`
            : `New Message from ${saved.sender_name}`,
          message: `${saved.sender_name}: ${preview}`,
          type: isCallEvent ? 'call' : 'message',
          connection_id: saved.connection_id,
          sender_id: saved.sender_id,
          sender_name: saved.sender_name,
          sender_role: saved.sender_role,
        });
      }

      clearTypingState(payload.connection_id, payload.sender_id);
      notifyListeners();
      return saved;
    }
  }

  state.messages = [...state.messages, createdLocal];
  notifyListeners();
  return createdLocal;
}

async function markMessageDelivered(messageId: string, userId: string): Promise<void> {
  const client = getCloudClient();
  if (!client) return;
  const msg = state.messages.find((m) => m.id === messageId);
  if (!msg) return;
  const nextDelivered = Array.from(new Set([...(msg.delivered_to || []), userId]));
  await client.from('messages').update({ delivered_to: nextDelivered }).eq('id', messageId);
}

export async function toggleMessageReaction(
  messageId: string,
  emoji: string,
  userId: string
): Promise<ChatMessage[]> {
  const msg = state.messages.find((m) => m.id === messageId);
  if (!msg) return state.messages;

  const reactions = [...(msg.reactions || [])];
  const existingIdx = reactions.findIndex((r) => r.emoji === emoji);
  if (existingIdx >= 0) {
    const hasUser = reactions[existingIdx].userIds.includes(userId);
    const nextUsers = hasUser
      ? reactions[existingIdx].userIds.filter((id) => id !== userId)
      : [...reactions[existingIdx].userIds, userId];
    if (nextUsers.length === 0) reactions.splice(existingIdx, 1);
    else reactions[existingIdx] = { ...reactions[existingIdx], userIds: nextUsers };
  } else {
    reactions.push({ emoji, userIds: [userId] });
  }

  state.messages = state.messages.map((m) => (m.id === messageId ? { ...m, reactions } : m));
  notifyListeners();

  const client = getCloudClient();
  if (client) {
    await client.from('messages').update({ reactions }).eq('id', messageId);
  }
  return state.messages;
}

export function markThreadAsRead(connectionId: string, userId: string, isReadOnlyAudit = false): void {
  if (isReadOnlyAudit || !connectionId || !userId) return;
  const client = getCloudClient();

  const toUpdate: Array<{ id: string; read_by: string[]; delivered_to: string[] }> = [];
  state.messages = state.messages.map((msg) => {
    if (msg.connection_id !== connectionId || msg.sender_id === userId) return msg;
    const readBy = msg.read_by || [];
    const deliveredTo = msg.delivered_to || [];
    if (!readBy.includes(userId)) {
      const nextRead = [...readBy, userId];
      const nextDel = Array.from(new Set([...deliveredTo, userId]));
      toUpdate.push({ id: msg.id, read_by: nextRead, delivered_to: nextDel });
      return { ...msg, read_by: nextRead, delivered_to: nextDel };
    }
    return msg;
  });

  if (client && toUpdate.length > 0) {
    toUpdate.forEach((u) => {
      void client
        .from('messages')
        .update({ read_by: u.read_by, delivered_to: u.delivered_to })
        .eq('id', u.id);
    });
  }

  const notifIds = state.notifications
    .filter((n) => !n.is_read && n.connection_id === connectionId && n.user_id === userId)
    .map((n) => n.id);

  if (notifIds.length > 0) {
    state.notifications = state.notifications.map((n) =>
      notifIds.includes(n.id) ? { ...n, is_read: true } : n
    );
    if (client) {
      void client.from('notifications').update({ is_read: true }).in('id', notifIds);
    }
    notifyListeners();
  }
}

// =========================================================================
// Thread Summaries (Strictly Privacy-Scoped!)
// =========================================================================

function buildThreadStats(
  connectionId: string,
  messages: ChatMessage[],
  viewerId: string,
  countUnread = true
) {
  const threadMsgs = messages
    .filter((m) => m.connection_id === connectionId)
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  const lastMessage = threadMsgs[threadMsgs.length - 1];
  const mediaCount = threadMsgs.reduce((acc, m) => acc + (m.attachments?.length || 0), 0);
  const unreadCount = countUnread
    ? threadMsgs.filter((m) => m.sender_id !== viewerId && !(m.read_by || []).includes(viewerId)).length
    : 0;
  return {
    threadMsgs,
    lastMessage,
    mediaCount,
    unreadCount,
    messageCount: threadMsgs.length,
    updatedAt: lastMessage?.created_at || '1970-01-01T00:00:00Z',
  };
}

export function getThreadsForUser(userId: string, role: UserRole): ChatThreadSummary[] {
  const messages = state.messages;
  const connections = db.getConnections().filter((c) => c.connection_status !== 'removed');
  const threads: ChatThreadSummary[] = [];
  const seenConnectionIds = new Set<string>();

  if (role === 'admin' || role === 'faculty') {
    return getAllChatThreadsForAdmin().directThreads;
  }

  const adminProfile = state.profiles.find((p) => p.role === 'admin' || p.role === 'faculty');
  if (adminProfile) {
    const adminConnId = getAdminSupportThreadId(userId);
    seenConnectionIds.add(adminConnId);
    const adminStats = buildThreadStats(adminConnId, messages, userId);

    threads.push({
      connectionId: adminConnId,
      kind: 'admin_support',
      title: adminProfile.full_name || 'Faculty / Admin Coordinator',
      subtitle: 'ISE Department Coordinator • Direct Support',
      peerId: adminProfile.id,
      peerName: adminProfile.full_name,
      peerRole: adminProfile.role,
      peerProfile: adminProfile,
      lastMessage: adminStats.lastMessage,
      messageCount: adminStats.messageCount,
      mediaCount: adminStats.mediaCount,
      unreadCount: adminStats.unreadCount,
      updatedAt: adminStats.lastMessage?.created_at || new Date(Date.now() - 86400000).toISOString(),
    });
  }

  for (const conn of connections) {
    if (conn.student_id !== userId && conn.alumni_id !== userId) continue;
    seenConnectionIds.add(conn.id);
    const isStudentViewer = conn.student_id === userId;
    const peerId = isStudentViewer ? conn.alumni_id : conn.student_id;
    const peerProfile = getProfileById(peerId);
    const peerAlumni = getAlumniProfileByUserId(peerId);
    const peerStudent = getStudentProfileByUserId(peerId);
    const stats = buildThreadStats(conn.id, messages, userId);

    threads.push({
      connectionId: conn.id,
      kind: 'mentorship',
      title: peerProfile?.full_name || (isStudentViewer ? 'Alumni Mentor' : 'Student Mentee'),
      subtitle: isStudentViewer
        ? `${peerAlumni?.job_role || 'Mentor'} at ${peerAlumni?.company || 'Industry'}`
        : `USN ${peerStudent?.usn || ''} • ${peerStudent?.semester || ''}th Sem ISE`,
      studentId: conn.student_id,
      studentName: conn.student?.profile.full_name,
      studentUsn: conn.student?.student_profile.usn,
      studentProfile: conn.student?.profile,
      alumniId: conn.alumni_id,
      alumniName: conn.alumni?.profile.full_name,
      alumniCompany: conn.alumni?.alumni_profile.company,
      alumniProfile: conn.alumni?.profile,
      peerId,
      peerName: peerProfile?.full_name || 'User',
      peerRole: isStudentViewer ? 'alumni' : 'student',
      peerProfile,
      lastMessage: stats.lastMessage,
      messageCount: stats.messageCount,
      mediaCount: stats.mediaCount,
      unreadCount: stats.unreadCount,
      updatedAt: stats.lastMessage?.created_at || conn.created_at,
    });
  }

  const dmConnIds = Array.from(
    new Set(
      messages
        .filter(
          (m) =>
            !seenConnectionIds.has(m.connection_id) &&
            !m.connection_id.startsWith('admin-support-') &&
            (m.sender_id === userId || m.receiver_id === userId)
        )
        .map((m) => m.connection_id)
    )
  );

  for (const connId of dmConnIds) {
    seenConnectionIds.add(connId);
    const stats = buildThreadStats(connId, messages, userId);
    const sample = stats.lastMessage;
    if (!sample) continue;
    const peerId = sample.sender_id === userId ? sample.receiver_id : sample.sender_id;
    const peerProfile = getProfileById(peerId);
    const peerAlumni = getAlumniProfileByUserId(peerId);
    const peerStudent = getStudentProfileByUserId(peerId);
    const peerRole: UserRole = peerProfile?.role || (role === 'student' ? 'alumni' : 'student');

    threads.push({
      connectionId: connId,
      kind: 'direct',
      title: peerProfile?.full_name || sample.sender_name || 'Direct Conversation',
      subtitle:
        peerRole === 'alumni'
          ? `${peerAlumni?.job_role || 'Verified Alumni'} • ${peerAlumni?.company || 'BEC Alumni'}`
          : `USN ${peerStudent?.usn || 'BEC ISE Student'}`,
      peerId,
      peerName: peerProfile?.full_name || sample.sender_name,
      peerRole,
      peerProfile,
      lastMessage: stats.lastMessage,
      messageCount: stats.messageCount,
      mediaCount: stats.mediaCount,
      unreadCount: stats.unreadCount,
      updatedAt: stats.updatedAt,
    });
  }

  return threads.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

/**
 * Privacy-Preserving Admin Messaging View:
 * Admins ONLY see direct support conversations they participate in.
 * Private Student <-> Alumni conversations are NOT exposed unless explicitly reported via Moderation Reports.
 */
export function getAllChatThreadsForAdmin(): {
  directThreads: ChatThreadSummary[];
  oversightThreads: ChatThreadSummary[];
} {
  const adminId = state.currentUser?.profile?.id || resolvePrimaryAdminId();
  const directThreads: ChatThreadSummary[] = [];

  for (const p of state.profiles) {
    if (p.role !== 'student' && p.role !== 'alumni') continue;
    const connId = getAdminSupportThreadId(p.id);
    const stats = buildThreadStats(connId, state.messages, adminId, true);
    const alm = getAlumniProfileByUserId(p.id);
    const stu = getStudentProfileByUserId(p.id);

    directThreads.push({
      connectionId: connId,
      kind: 'admin_support',
      title: p.full_name,
      subtitle:
        p.role === 'student'
          ? `Student • USN ${stu?.usn || ''}`
          : `Alumni • ${alm?.company || 'BEC Alumni'}`,
      peerId: p.id,
      peerName: p.full_name,
      peerRole: p.role,
      peerProfile: p,
      lastMessage: stats.lastMessage,
      messageCount: stats.messageCount,
      mediaCount: stats.mediaCount,
      unreadCount: stats.unreadCount,
      updatedAt: stats.lastMessage?.created_at || '1970-01-01T00:00:00Z',
    });
  }

  directThreads.sort((a, b) => {
    if (a.messageCount > 0 && b.messageCount === 0) return -1;
    if (a.messageCount === 0 && b.messageCount > 0) return 1;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });

  return { directThreads, oversightThreads: [] };
}

// =========================================================================
// Typing Indicators & Cross-Device WebRTC Call Signaling
// =========================================================================

export function broadcastTyping(connectionId: string, userId: string, userName: string): void {
  const entry = { connectionId, userId, userName, expiresAt: Date.now() + 3500 };
  typingMap.set(`${connectionId}__${userId}`, entry);

  const client = getCloudClient();
  if (client) {
    let ch = typingChannels.get(connectionId);
    if (!ch) {
      ch = client.channel(`rise:typing:${connectionId}`);
      ch.on('broadcast', { event: 'typing' }, ({ payload }) => {
        if (payload?.connectionId && payload?.userId) {
          typingMap.set(`${payload.connectionId}__${payload.userId}`, {
            ...payload,
            expiresAt: Date.now() + 3500,
          });
          notifyListeners();
        }
      }).subscribe();
      typingChannels.set(connectionId, ch);
    }
    void ch.send({ type: 'broadcast', event: 'typing', payload: entry });
  }

  localBroadcast?.postMessage({ kind: 'typing', entry });
}

export function clearTypingState(connectionId: string, userId: string): void {
  typingMap.delete(`${connectionId}__${userId}`);
}

export function getTypingUsers(connectionId: string, excludeUserId: string): string[] {
  const now = Date.now();
  const names: string[] = [];
  typingMap.forEach((item) => {
    if (item.connectionId === connectionId && item.userId !== excludeUserId && item.expiresAt > now) {
      names.push(item.userName);
    }
  });
  return names;
}

export function publishCallSignal(signal: CallSignalPayload): void {
  const client = getCloudClient();
  if (client) {
    // 1. Send to the call room (for active participants)
    let callRoom = activeCallChannels.get(signal.callId);
    if (!callRoom) {
      joinCallSignalingRoom(signal.callId);
      callRoom = activeCallChannels.get(signal.callId);
    }
    if (callRoom) {
      void callRoom.send({
        type: 'broadcast',
        event: 'call_signal',
        payload: signal,
      });
    }

    // 2. For invite or cancel, ALSO send to recipient's persistent inbox channel
    if (signal.type === 'invite' || signal.type === 'cancel') {
      const targetTopic =
        signal.calleeId === 'admin'
          ? 'rise:calls:inbox:admin'
          : `rise:calls:inbox:${signal.calleeId}`;
      const targetCh = client.channel(targetTopic);
      targetCh.subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          void targetCh
            .send({ type: 'broadcast', event: 'call_signal', payload: signal })
            .finally(() => {
              setTimeout(() => void client.removeChannel(targetCh), 1500);
            });
        }
      });
    }
  }

  localBroadcast?.postMessage({ kind: 'call_signal', signal });
}

export function subscribeCallSignals(listener: (signal: CallSignalPayload) => void): () => void {
  callSignalListeners.add(listener);
  return () => {
    callSignalListeners.delete(listener);
  };
}

export async function recordCallSessionLifecycle(params: {
  callId: string;
  connectionId: string;
  mode: 'audio' | 'video';
  callerId: string;
  calleeId: string;
  status: CallSessionRecord['status'];
  durationSec?: number;
}): Promise<void> {
  const client = getCloudClient();
  if (!client || !params.callerId || !params.calleeId) return;

  const now = new Date().toISOString();
  const payload: Record<string, any> = {
    call_id: params.callId,
    connection_id: params.connectionId,
    mode: params.mode,
    caller_id: params.callerId,
    callee_id: params.calleeId,
    status: params.status,
    duration_sec: params.durationSec ?? 0,
  };
  if (params.status === 'connected') payload.connected_at = now;
  if (['ended', 'rejected', 'missed', 'failed'].includes(params.status)) payload.ended_at = now;

  await client.from('call_sessions').upsert(payload, { onConflict: 'call_id' });
}

// =========================================================================
// Notification Helpers
// =========================================================================

function toLegacyNotification(n: NotificationItem): MentorshipNotification {
  return {
    id: n.id,
    recipient_id: n.user_id,
    recipient_role: n.recipient_role,
    connection_id: n.connection_id || '',
    sender_id: n.sender_id,
    sender_name: n.sender_name,
    sender_role: n.sender_role,
    type: n.type,
    title: n.title,
    message: n.message,
    created_at: n.created_at,
    read: n.is_read,
  };
}

export async function createMentorshipNotification(
  payload: Omit<MentorshipNotification, 'id' | 'created_at' | 'read'>
): Promise<MentorshipNotification> {
  const created = await db.addNotification({
    user_id: payload.recipient_id || resolvePrimaryAdminId(),
    recipient_role: payload.recipient_role,
    title: payload.title,
    message: payload.message,
    type: payload.type || 'message',
    connection_id: payload.connection_id,
    sender_id: payload.sender_id,
    sender_name: payload.sender_name,
    sender_role: payload.sender_role,
  });
  return toLegacyNotification(created);
}

export async function fetchUserNotifications(params: {
  userId: string;
  role: UserRole;
}): Promise<MentorshipNotification[]> {
  return db.getNotifications(params.userId, params.role).map(toLegacyNotification);
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  db.markNotificationAsRead(notificationId);
}

// =========================================================================
// Main `db` Cloud-Backed Store API
// =========================================================================

export const db = {
  subscribe: (listener?: () => void) => {
    if (listener) listeners.add(listener);
    return () => {
      if (listener) listeners.delete(listener);
    };
  },
  unsubscribe: (listener?: () => void) => {
    if (listener) listeners.delete(listener);
  },
  isAuthReady: () => state.authReady,
  isCloudConnected: () => state.cloudConnected,
  getSyncError: () => state.syncError,
  getOnlineUserIds: () => state.onlineUserIds,
  isUserOnline: (userId: string) => {
    const prof = getProfileById(userId);
    if (prof?.online_status_visible === false) return false;
    return state.onlineUserIds.includes(userId);
  },
  setOnlineVisibility: async (visible: boolean) => {
    const user = state.currentUser?.profile;
    const client = getCloudClient();
    if (!user || !client) return;
    await client.from('profiles').update({ online_status_visible: visible }).eq('id', user.id);
    state.currentUser = {
      ...state.currentUser!,
      profile: { ...user, online_status_visible: visible },
    };
    state.profiles = state.profiles.map((p) =>
      p.id === user.id ? { ...p, online_status_visible: visible } : p
    );
    await presenceChannel?.track({
      user_id: user.id,
      visible,
      at: new Date().toISOString(),
    });
    notifyListeners();
  },
  getCurrentUser: () => state.currentUser,
  setCurrentUser: (_user: any) => {
    // Sessions are managed exclusively by verified Supabase Auth tokens
    notifyListeners();
  },
  setCurrentUserId: (userId: string | null) => {
    if (!userId) {
      void db.logout();
    }
  },
  logout: async () => {
    const client = getCloudClient();
    teardownRealtimeChannels();
    state.currentUser = null;
    state.messages = [];
    state.notifications = [];
    state.requests = [];
    state.connections = [];
    state.goals = [];
    state.activities = [];
    state.referralRequests = [];
    state.mockInterviews = [];
    state.savedRoadmapIds = [];
    state.moderationReports = [];
    state.auditLogs = [];
    clearPendingRegistration();
    if (client) {
      await client.auth.signOut();
    }
    notifyListeners();
  },
  resetToDefault: () => {
    void db.logout();
  },
  getUsers: () =>
    state.profiles.map((p) => ({
      role: p.role,
      profile: p,
      studentProfile: getStudentProfileByUserId(p.id),
      alumniProfile: getAlumniProfileByUserId(p.id),
      facultyProfile: state.facultyProfiles.find((f) => f.user_id === p.id),
    })),
  getNotifications: (userId?: string, roleOverride?: UserRole): NotificationItem[] => {
    if (!userId) return state.notifications;
    const resolvedRole = roleOverride || getProfileById(userId)?.role || 'student';
    return state.notifications
      .filter((n) => {
        if (resolvedRole === 'admin' || resolvedRole === 'faculty') {
          return n.user_id === userId || n.recipient_role === 'admin' || n.recipient_role === 'faculty';
        }
        return n.user_id === userId;
      })
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  },
  addNotification: async (payload: {
    user_id: string;
    title: string;
    message: string;
    type?: NotificationItem['type'];
    recipient_role?: UserRole;
    connection_id?: string;
    sender_id?: string;
    sender_name?: string;
    sender_role?: UserRole;
  }): Promise<NotificationItem> => {
    const fallbackItem: NotificationItem = {
      id: `notif_${Date.now()}`,
      user_id: payload.user_id,
      recipient_role: payload.recipient_role,
      title: payload.title,
      message: payload.message,
      type: payload.type || 'system',
      is_read: false,
      connection_id: payload.connection_id,
      sender_id: payload.sender_id,
      sender_name: payload.sender_name,
      sender_role: payload.sender_role,
      created_at: new Date().toISOString(),
    };
    const client = getCloudClient();
    if (client && payload.user_id) {
      const { data } = await client
        .from('notifications')
        .insert({
          user_id: payload.user_id,
          recipient_role: payload.recipient_role || null,
          title: payload.title,
          message: payload.message,
          type: payload.type || 'system',
          connection_id: payload.connection_id || null,
          sender_id: payload.sender_id || null,
          sender_name: payload.sender_name || null,
          sender_role: payload.sender_role || null,
        })
        .select()
        .maybeSingle();
      if (data) {
        state.notifications = [data as NotificationItem, ...state.notifications];
        notifyListeners();
        return data as NotificationItem;
      }
    }
    state.notifications = [fallbackItem, ...state.notifications];
    notifyListeners();
    return fallbackItem;
  },
  markAllNotificationsAsRead: async (userId?: string) => {
    const client = getCloudClient();
    const isAdmin =
      state.currentUser?.profile?.role === 'admin' ||
      state.currentUser?.profile?.role === 'faculty';

    const ids: string[] = [];
    state.notifications = state.notifications.map((n) => {
      const match =
        !userId ||
        n.user_id === userId ||
        (isAdmin && (n.recipient_role === 'admin' || n.recipient_role === 'faculty'));
      if (match && !n.is_read) {
        ids.push(n.id);
        return { ...n, is_read: true };
      }
      return n;
    });
    notifyListeners();
    if (client && ids.length > 0) {
      await client.from('notifications').update({ is_read: true }).in('id', ids);
    }
  },
  markNotificationAsRead: (notificationId: string) => {
    state.notifications = state.notifications.map((n) =>
      n.id === notificationId ? { ...n, is_read: true } : n
    );
    notifyListeners();
    const client = getCloudClient();
    if (client) {
      void client.from('notifications').update({ is_read: true }).eq('id', notificationId);
    }
  },
  getStatistics: () => {
    const students = state.profiles.filter((p) => p.role === 'student');
    const alumni = state.alumniProfiles;
    const verified = alumni.filter((a) => a.verification_status === 'approved');
    const pending = alumni.filter((a) => a.verification_status === 'pending');
    const activeConns = state.connections.filter((c) => c.connection_status === 'active');
    const pendingReqs = state.requests.filter((r) => r.status === 'pending');
    const completedGoals = state.goals.filter((g) => g.status === 'Completed').length;

    return {
      totalStudents: students.length,
      totalAlumni: alumni.length,
      verifiedAlumni: verified.length,
      pendingAlumni: pending.length,
      activeConnections: activeConns.length,
      pendingRequests: pendingReqs.length,
      totalGoals: state.goals.length,
      goalCompletionRate:
        state.goals.length > 0 ? Math.round((completedGoals / state.goals.length) * 100) : 0,
      openReferrals: state.referrals.filter((r) => r.status === 'open').length,
      totalReferralRequests: state.referralRequests.length,
      scheduledInterviews: state.mockInterviews.filter((m) => m.status === 'scheduled').length,
      openReports: state.moderationReports.filter((r) => r.status === 'open' || r.status === 'under_review').length,
    };
  },
  getProfiles: () => state.profiles,
  getAlumniProfiles: () =>
    state.alumniProfiles
      .map((a) => {
        const profile = getProfileById(a.user_id);
        return profile ? { ...a, profile } : null;
      })
      .filter((x): x is AlumniProfile & { profile: Profile } => Boolean(x)),
  getApprovedAlumni: () =>
    state.alumniProfiles
      .filter((a) => a.verification_status === 'approved')
      .map((a) => {
        const profile = getProfileById(a.user_id);
        return profile && profile.status !== 'suspended' ? { ...a, profile } : null;
      })
      .filter((x): x is AlumniProfile & { profile: Profile } => Boolean(x)),
  getStudentProfiles: () =>
    state.studentProfiles.map((s) => ({ ...s, profile: getProfileById(s.user_id) })),
  getFacultyProfiles: () =>
    state.facultyProfiles.map((f) => ({ ...f, profile: getProfileById(f.user_id) })),
  canModifyProfile: (profileId?: string) => {
    const current = state.currentUser?.profile;
    if (!current || !profileId) return false;
    return current.id === profileId || current.role === 'admin' || current.role === 'faculty';
  },
  updateAlumniProfile: async (profileId: string, updates: any) => {
    if (!db.canModifyProfile(profileId)) {
      return { ok: false, success: false, error: 'Unauthorized', message: 'Unauthorized' };
    }
    const client = getCloudClient();
    if (!client) return { ok: false, success: false, error: 'Cloud not connected', message: 'Cloud not connected' };

    let nextImage = updates.profile_image ?? updates.profileImage;
    if (nextImage && typeof nextImage === 'string' && nextImage.startsWith('data:')) {
      const blob = await dataUrlToBlob(nextImage);
      const url = await uploadCloudFile({
        bucket: 'profile-photos',
        userId: profileId,
        fileName: 'avatar.jpg',
        blob,
        contentType: blob.type || 'image/jpeg',
      });
      if (url) nextImage = url;
    }

    const profUpdate: Record<string, any> = { updated_at: new Date().toISOString() };
    if (updates.full_name ?? updates.fullName) profUpdate.full_name = updates.full_name ?? updates.fullName;
    if (updates.phone !== undefined) profUpdate.phone = updates.phone;
    if (nextImage !== undefined) profUpdate.profile_image = nextImage;

    const { error: pErr } = await client.from('profiles').update(profUpdate).eq('id', profileId);
    if (pErr) return { ok: false, success: false, error: pErr.message, message: pErr.message };

    const almUpdate: Record<string, any> = {};
    const fields = [
      'usn',
      'graduation_year',
      'company',
      'job_role',
      'experience',
      'current_location',
      'linkedin_url',
      'github_url',
      'phone',
      'bio',
      'skills',
      'expertise',
      'mentorship_interests',
      'achievements',
      'is_available_for_mentorship',
    ];
    fields.forEach((f) => {
      if (updates[f] !== undefined) almUpdate[f] = updates[f];
    });

    if (Object.keys(almUpdate).length > 0) {
      const { error: aErr } = await client.from('alumni_profiles').update(almUpdate).eq('user_id', profileId);
      if (aErr) return { ok: false, success: false, error: aErr.message, message: aErr.message };
    }

    await syncAllFromCloud();
    return { ok: true, success: true, error: null, message: '' };
  },
  updateStudentProfile: async (profileId: string, updates: any) => {
    if (!db.canModifyProfile(profileId)) {
      return { ok: false, success: false, error: 'Unauthorized', message: 'Unauthorized' };
    }
    const client = getCloudClient();
    if (!client) return { ok: false, success: false, error: 'Cloud not connected', message: 'Cloud not connected' };

    let nextImage = updates.profile_image ?? updates.profileImage;
    if (nextImage && typeof nextImage === 'string' && nextImage.startsWith('data:')) {
      const blob = await dataUrlToBlob(nextImage);
      const url = await uploadCloudFile({
        bucket: 'profile-photos',
        userId: profileId,
        fileName: 'avatar.jpg',
        blob,
        contentType: blob.type || 'image/jpeg',
      });
      if (url) nextImage = url;
    }

    const profUpdate: Record<string, any> = { updated_at: new Date().toISOString() };
    if (updates.full_name ?? updates.fullName) profUpdate.full_name = updates.full_name ?? updates.fullName;
    if (updates.phone !== undefined) profUpdate.phone = updates.phone;
    if (nextImage !== undefined) profUpdate.profile_image = nextImage;

    const { error: pErr } = await client.from('profiles').update(profUpdate).eq('id', profileId);
    if (pErr) return { ok: false, success: false, error: pErr.message, message: pErr.message };

    const stuUpdate: Record<string, any> = {};
    const fields = [
      'usn',
      'semester',
      'department',
      'cgpa',
      'career_goals',
      'preferred_career_domain',
      'skills',
      'interests',
      'preferred_mentorship_areas',
      'projects',
      'github_url',
      'linkedin_url',
      'resume_url',
      'phone',
      'bio',
    ];
    fields.forEach((f) => {
      if (updates[f] !== undefined) stuUpdate[f] = updates[f];
    });

    if (Object.keys(stuUpdate).length > 0) {
      const { error: sErr } = await client.from('student_profiles').update(stuUpdate).eq('user_id', profileId);
      if (sErr) return { ok: false, success: false, error: sErr.message, message: sErr.message };
    }

    await syncAllFromCloud();
    return { ok: true, success: true, error: null, message: '' };
  },
  updateFacultyProfile: async (profileId: string, updates: any) => {
    if (!db.canModifyProfile(profileId)) {
      return { ok: false, success: false, error: 'Unauthorized', message: 'Unauthorized' };
    }
    const client = getCloudClient();
    if (!client) return { ok: false, success: false, error: 'Cloud not connected', message: 'Cloud not connected' };

    let nextImage = updates.profile_image ?? updates.profileImage;
    if (nextImage && typeof nextImage === 'string' && nextImage.startsWith('data:')) {
      const blob = await dataUrlToBlob(nextImage);
      const url = await uploadCloudFile({
        bucket: 'profile-photos',
        userId: profileId,
        fileName: 'avatar.jpg',
        blob,
        contentType: blob.type || 'image/jpeg',
      });
      if (url) nextImage = url;
    }

    const profUpdate: Record<string, any> = { updated_at: new Date().toISOString() };
    if (updates.full_name ?? updates.fullName) profUpdate.full_name = updates.full_name ?? updates.fullName;
    if (updates.phone !== undefined) profUpdate.phone = updates.phone;
    if (nextImage !== undefined) profUpdate.profile_image = nextImage;

    await client.from('profiles').update(profUpdate).eq('id', profileId);

    const facUpdate: Record<string, any> = {};
    const fields = [
      'faculty_id',
      'department',
      'designation',
      'qualification',
      'specialization',
      'experience',
      'office_location',
      'office_hours',
      'phone',
      'linkedin_url',
      'bio',
    ];
    fields.forEach((f) => {
      if (updates[f] !== undefined) facUpdate[f] = updates[f];
    });
    if (Object.keys(facUpdate).length > 0) {
      await client.from('faculty_profiles').update(facUpdate).eq('user_id', profileId);
    }

    await syncAllFromCloud();
    return { ok: true, success: true, error: null, message: '' };
  },
  getAnnouncements: (): Announcement[] =>
    [...state.announcements].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    ),
  createAnnouncement: async (payload: {
    title: string;
    description: string;
    category?: Announcement['category'];
  }) => {
    const client = getCloudClient();
    const current = state.currentUser?.profile;
    if (!client || !current) return null;
    const { data } = await client
      .from('announcements')
      .insert({
        title: payload.title,
        description: payload.description,
        category: payload.category || 'General',
        created_by: current.id,
        author_name: current.full_name,
      })
      .select()
      .maybeSingle();

    if (data) {
      state.announcements = [data as Announcement, ...state.announcements];
      await db.logAdminAction('create_announcement', 'announcement', (data as any).id, {
        title: payload.title,
      });
      notifyListeners();
      return data as Announcement;
    }
    return null;
  },
  getConnections: (): MentorshipConnection[] =>
    state.connections
      .filter((c) => c.connection_status !== 'removed')
      .map(enrichConnection),
  getRequests: (): MentorshipRequest[] => state.requests.map(enrichRequest),
  sendMentorshipRequest: async (payload: {
    studentId: string;
    alumniId: string;
    message: string;
    mentorshipGoal: string;
  }) => {
    const client = getCloudClient();
    if (!client) {
      return { ok: false, success: false, error: 'Cloud database not connected.', message: 'Cloud database not connected.' };
    }

    const duplicate = state.requests.find(
      (r) =>
        r.student_id === payload.studentId &&
        r.alumni_id === payload.alumniId &&
        (r.status === 'pending' || r.status === 'accepted')
    );
    if (duplicate) {
      return {
        ok: false,
        success: false,
        error: 'You already have an active or pending request with this mentor.',
        message: 'You already have an active or pending request with this mentor.',
      };
    }

    const { data, error } = await client
      .from('mentorship_requests')
      .upsert(
        {
          student_id: payload.studentId,
          alumni_id: payload.alumniId,
          message: payload.message,
          mentorship_goal: payload.mentorshipGoal,
          status: 'pending',
        },
        { onConflict: 'student_id,alumni_id' }
      )
      .select()
      .maybeSingle();

    if (error) {
      return { ok: false, success: false, error: error.message, message: error.message };
    }

    const student = getProfileById(payload.studentId);
    await db.addNotification({
      user_id: payload.alumniId,
      recipient_role: 'alumni',
      title: 'New Mentorship Request',
      message: `${student?.full_name || 'A BEC ISE student'} sent you a mentorship request.`,
      type: 'request',
      sender_id: payload.studentId,
      sender_name: student?.full_name,
      sender_role: 'student',
    });

    if (data) {
      state.requests = [data as MentorshipRequest, ...state.requests.filter((r) => r.id !== (data as any).id)];
    }
    notifyListeners();
    return { ok: true, success: true, error: null, message: '' };
  },
  respondToRequest: async (
    requestId: string,
    status: 'accepted' | 'rejected',
    notes?: string
  ) => {
    const client = getCloudClient();
    if (!client) return null;

    const { data: targetReq, error } = await client
      .from('mentorship_requests')
      .update({ status, response_note: notes || null })
      .eq('id', requestId)
      .select()
      .maybeSingle();

    if (error || !targetReq) return null;

    const req = targetReq as MentorshipRequest;
    const alumni = getProfileById(req.alumni_id);

    if (status === 'accepted') {
      const { data: connRow } = await client
        .from('mentorship_connections')
        .upsert(
          {
            student_id: req.student_id,
            alumni_id: req.alumni_id,
            request_id: req.id,
            connection_status: 'active',
          },
          { onConflict: 'student_id,alumni_id' }
        )
        .select()
        .maybeSingle();

      const connId = (connRow as any)?.id;
      if (connId) {
        await client.from('mentorship_goals').insert({
          connection_id: connId,
          title: req.mentorship_goal,
          description: 'Initial mentorship milestone proposed during connection request.',
          target_date: new Date(Date.now() + 21 * 86400000).toISOString().split('T')[0],
          progress: 10,
          status: 'In Progress',
        });

        await db.addNotification({
          user_id: req.student_id,
          recipient_role: 'student',
          title: 'Mentorship Request Accepted!',
          message: `${alumni?.full_name || 'Your mentor'} accepted your mentorship request.`,
          type: 'approval',
          connection_id: connId,
          sender_id: req.alumni_id,
          sender_name: alumni?.full_name,
          sender_role: 'alumni',
        });
      }
    } else {
      await db.addNotification({
        user_id: req.student_id,
        recipient_role: 'student',
        title: 'Mentorship Request Update',
        message: `${alumni?.full_name || 'Alumni'} responded to your mentorship request.`,
        type: 'rejection',
        sender_id: req.alumni_id,
        sender_name: alumni?.full_name,
        sender_role: 'alumni',
      });
    }

    await refreshMentorshipData();
    return req;
  },
  removeConnection: async (connectionId: string): Promise<{ ok: boolean; error?: string }> => {
    const client = getCloudClient();
    if (!client) return { ok: false, error: 'Cloud not connected.' };
    const conn = state.connections.find((c) => c.id === connectionId);
    const { error } = await client
      .from('mentorship_connections')
      .update({ connection_status: 'removed' })
      .eq('id', connectionId);
    if (error) return { ok: false, error: error.message };

    if (conn) {
      await client
        .from('mentorship_requests')
        .update({ status: 'rejected', response_note: 'Connection closed by participant.' })
        .eq('student_id', conn.student_id)
        .eq('alumni_id', conn.alumni_id);
    }

    await refreshMentorshipData();
    return { ok: true };
  },
  getGoals: (connectionId?: string): MentorshipGoal[] =>
    connectionId ? state.goals.filter((g) => g.connection_id === connectionId) : state.goals,
  addGoal: async (payload: {
    connectionId: string;
    title: string;
    description: string;
    targetDate: string;
  }) => {
    const client = getCloudClient();
    if (!client) return { ok: false, success: false, error: 'Cloud not connected', message: 'Cloud not connected' };
    const { data, error } = await client
      .from('mentorship_goals')
      .insert({
        connection_id: payload.connectionId,
        title: payload.title,
        description: payload.description,
        target_date: payload.targetDate || null,
        progress: 0,
        status: 'Not Started',
      })
      .select()
      .maybeSingle();
    if (error) return { ok: false, success: false, error: error.message, message: error.message };
    if (data) state.goals = [data as MentorshipGoal, ...state.goals];
    notifyListeners();
    return { ok: true, success: true, error: null, message: '' };
  },
  updateGoal: async (goalId: string, updates: Partial<MentorshipGoal>) => {
    const existing = state.goals.find((g) => g.id === goalId);
    if (!existing) return;
    const nextProgress = updates.progress ?? existing.progress;
    const nextStatus =
      updates.status ??
      (nextProgress === 100 ? 'Completed' : nextProgress > 0 ? 'In Progress' : 'Not Started');

    state.goals = state.goals.map((g) =>
      g.id === goalId ? { ...g, ...updates, progress: nextProgress, status: nextStatus } : g
    );
    notifyListeners();

    const client = getCloudClient();
    if (client) {
      await client
        .from('mentorship_goals')
        .update({
          ...updates,
          progress: nextProgress,
          status: nextStatus,
          updated_at: new Date().toISOString(),
        })
        .eq('id', goalId);
    }
  },
  deleteGoal: async (goalId: string) => {
    state.goals = state.goals.filter((g) => g.id !== goalId);
    notifyListeners();
    const client = getCloudClient();
    if (client) {
      await client.from('mentorship_goals').delete().eq('id', goalId);
    }
    return { ok: true, success: true, error: null, message: '' };
  },
  getActivities: (connectionId?: string): MentorshipActivity[] => {
    const filtered = connectionId
      ? state.activities.filter((a) => a.connection_id === connectionId)
      : state.activities;
    return [...filtered].sort(
      (a, b) => new Date(b.activity_date).getTime() - new Date(a.activity_date).getTime()
    );
  },
  logActivity: async (payload: { connectionId: string; description: string; date: string }) => {
    const client = getCloudClient();
    const current = state.currentUser?.profile;
    if (!client || !current) return null;
    const { data } = await client
      .from('mentorship_activities')
      .insert({
        connection_id: payload.connectionId,
        activity_description: payload.description,
        activity_date: payload.date || new Date().toISOString(),
        logged_by: current.id,
      })
      .select()
      .maybeSingle();
    if (data) {
      state.activities = [data as MentorshipActivity, ...state.activities];
      notifyListeners();
      return data as MentorshipActivity;
    }
    return null;
  },
  isValidEmail: isValidEmailAddress,
  updateAlumniVerification: async (
    userId: string,
    status: 'approved' | 'rejected' | 'pending',
    notes?: string
  ) => {
    const client = getCloudClient();
    if (!client) return;

    await client
      .from('alumni_profiles')
      .update({
        verification_status: status,
        verification_notes: notes ?? null,
      })
      .eq('user_id', userId);

    state.alumniProfiles = state.alumniProfiles.map((a) =>
      a.user_id === userId
        ? {
            ...a,
            verification_status: status,
            isVerified: status === 'approved',
            is_verified: status === 'approved',
            verification_notes: notes ?? a.verification_notes,
          }
        : a
    );

    await db.logAdminAction(
      status === 'approved' ? 'approve_alumni' : status === 'rejected' ? 'reject_alumni' : 'reset_alumni_verification',
      'alumni_profile',
      userId,
      { status, notes }
    );

    await db.addNotification({
      user_id: userId,
      recipient_role: 'alumni',
      title: status === 'approved' ? 'Alumni Profile Verified!' : 'Alumni Verification Update',
      message:
        status === 'approved'
          ? 'Your BEC ISE alumni account has been verified by the faculty coordinator. You can now mentor students and publish referrals.'
          : notes || 'Your verification status was updated by the faculty coordinator.',
      type: status === 'approved' ? 'approval' : 'rejection',
    });

    notifyListeners();
  },
  toggleUserStatus: async (userId: string, nextStatusOverride?: 'active' | 'suspended' | 'deactivated') => {
    const client = getCloudClient();
    const target = getProfileById(userId);
    if (!client || !target) return;
    const nextStatus =
      nextStatusOverride || (target.status === 'active' ? 'suspended' : 'active');

    await client.from('profiles').update({ status: nextStatus }).eq('id', userId);
    state.profiles = state.profiles.map((p) =>
      p.id === userId ? { ...p, status: nextStatus } : p
    );

    await db.logAdminAction(
      nextStatus === 'active' ? 'restore_user' : 'suspend_user',
      'profile',
      userId,
      { email: target.email, nextStatus }
    );

    notifyListeners();
  },

  // =========================================================================
  // Module 4 & 7: Referrals, Mock Interviews, Roadmaps, Stories, Library, Events, Feedback
  // =========================================================================

  getReferrals: () => state.referrals,
  createReferral: async (payload: {
    title: string;
    company: string;
    opportunity_type: ReferralOpportunity['opportunity_type'];
    location: string;
    work_mode: ReferralOpportunity['work_mode'];
    description: string;
    eligibility: string;
    required_skills: string[];
    application_link?: string;
    deadline?: string;
    is_referral_available: boolean;
  }) => {
    const client = getCloudClient();
    const current = state.currentUser?.profile;
    if (!client || !current) return { ok: false, error: 'Not authenticated' };

    const { data, error } = await client
      .from('referral_opportunities')
      .insert({
        alumni_id: current.id,
        ...payload,
        deadline: payload.deadline || null,
        status: 'open',
      })
      .select()
      .maybeSingle();

    if (error) return { ok: false, error: error.message };
    await refreshCareerModules();

    // Opportunity Alert notifications to matching students
    const reqSkillsLower = payload.required_skills.map((s) => s.toLowerCase());
    for (const stu of state.studentProfiles) {
      const stuSkills = (stu.skills || []).map((s) => s.toLowerCase());
      const hasMatch =
        reqSkillsLower.length === 0 ||
        reqSkillsLower.some((rs) => stuSkills.some((ss) => ss.includes(rs) || rs.includes(ss)));
      if (hasMatch) {
        void db.addNotification({
          user_id: stu.user_id,
          recipient_role: 'student',
          title: `Opportunity Alert: ${payload.title} @ ${payload.company}`,
          message: `${current.full_name} posted a ${payload.opportunity_type} opportunity matching your skills.`,
          type: 'referral',
          sender_id: current.id,
          sender_name: current.full_name,
          sender_role: current.role,
        });
      }
    }

    return { ok: true, data };
  },
  updateReferralStatus: async (id: string, status: ReferralOpportunity['status']) => {
    const client = getCloudClient();
    if (!client) return;
    await client.from('referral_opportunities').update({ status }).eq('id', id);
    await refreshCareerModules();
  },
  getReferralRequests: () => state.referralRequests,
  requestReferral: async (payload: {
    opportunityId: string;
    alumniId: string;
    resumeUrl?: string;
    portfolioUrl?: string;
    note: string;
  }) => {
    const client = getCloudClient();
    const current = state.currentUser?.profile;
    if (!client || !current) return { ok: false, error: 'Not authenticated' };

    const dup = state.referralRequests.find(
      (r) => r.opportunity_id === payload.opportunityId && r.student_id === current.id
    );
    if (dup) {
      return { ok: false, error: 'You have already submitted a referral request for this opportunity.' };
    }

    const { error } = await client.from('referral_requests').insert({
      opportunity_id: payload.opportunityId,
      student_id: current.id,
      alumni_id: payload.alumniId,
      resume_url: payload.resumeUrl || null,
      portfolio_url: payload.portfolioUrl || null,
      note: payload.note,
      status: 'pending',
    });

    if (error) return { ok: false, error: error.message };

    await db.addNotification({
      user_id: payload.alumniId,
      recipient_role: 'alumni',
      title: 'New Referral Request',
      message: `${current.full_name} requested a referral review for your posted opportunity.`,
      type: 'referral',
      sender_id: current.id,
      sender_name: current.full_name,
      sender_role: 'student',
    });

    await refreshCareerModules();
    return { ok: true };
  },
  updateReferralRequestStatus: async (
    requestId: string,
    status: ReferralRequest['status'],
    alumniNote?: string
  ) => {
    const client = getCloudClient();
    if (!client) return;
    const req = state.referralRequests.find((r) => r.id === requestId);
    await client
      .from('referral_requests')
      .update({ status, alumni_note: alumniNote || null, updated_at: new Date().toISOString() })
      .eq('id', requestId);

    if (req) {
      await db.addNotification({
        user_id: req.student_id,
        recipient_role: 'student',
        title: `Referral Status: ${status.replace('_', ' ').toUpperCase()}`,
        message: alumniNote || `Your referral request for ${req.opportunity?.title || 'the role'} was updated to ${status}.`,
        type: 'referral',
        sender_id: req.alumni_id,
        sender_name: req.alumni_name,
        sender_role: 'alumni',
      });
    }
    await refreshCareerModules();
  },

  // Mock Interviews
  getMockInterviews: () => state.mockInterviews,
  requestMockInterview: async (payload: {
    alumniId: string;
    topic: string;
    interviewType: MockInterview['interview_type'];
    preferredSlots: string;
    studentNotes?: string;
  }) => {
    const client = getCloudClient();
    const current = state.currentUser?.profile;
    if (!client || !current) return { ok: false, error: 'Not authenticated' };

    const { error } = await client.from('mock_interviews').insert({
      student_id: current.id,
      alumni_id: payload.alumniId,
      topic: payload.topic,
      interview_type: payload.interviewType,
      preferred_slots: payload.preferredSlots,
      student_notes: payload.studentNotes || null,
      status: 'requested',
    });

    if (error) return { ok: false, error: error.message };

    await db.addNotification({
      user_id: payload.alumniId,
      recipient_role: 'alumni',
      title: 'Mock Interview Request',
      message: `${current.full_name} requested a ${payload.interviewType} mock interview (${payload.topic}).`,
      type: 'interview',
      sender_id: current.id,
      sender_name: current.full_name,
      sender_role: 'student',
    });

    await refreshCareerModules();
    return { ok: true };
  },
  updateMockInterview: async (
    id: string,
    updates: Partial<MockInterview>
  ): Promise<{ ok: boolean; error?: string }> => {
    const client = getCloudClient();
    if (!client) return { ok: false, error: 'Not connected' };

    const existing = state.mockInterviews.find((m) => m.id === id);
    const { error } = await client
      .from('mock_interviews')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id);
    if (error) return { ok: false, error: error.message };

    if (existing && updates.status) {
      await db.addNotification({
        user_id: existing.student_id,
        recipient_role: 'student',
        title: `Mock Interview ${updates.status.toUpperCase()}`,
        message:
          updates.status === 'scheduled'
            ? `${existing.alumni_name} scheduled your ${existing.interview_type} mock interview.`
            : updates.status === 'completed'
            ? `${existing.alumni_name} submitted feedback for your mock interview.`
            : `Your mock interview request status changed to ${updates.status}.`,
        type: 'interview',
        sender_id: existing.alumni_id,
        sender_name: existing.alumni_name,
        sender_role: 'alumni',
      });
    }

    await refreshCareerModules();
    return { ok: true };
  },

  // Career Roadmaps
  getRoadmaps: () => state.roadmaps,
  getSavedRoadmapIds: () => state.savedRoadmapIds,
  createRoadmap: async (payload: {
    title: string;
    target_role: string;
    required_skills: string[];
    learning_resources: CareerRoadmap['learning_resources'];
    project_suggestions: string[];
    interview_advice: string;
    experience_summary?: string;
  }) => {
    const client = getCloudClient();
    const current = state.currentUser?.profile;
    if (!client || !current) return { ok: false, error: 'Not authenticated' };
    const { error } = await client.from('career_roadmaps').insert({
      alumni_id: current.id,
      ...payload,
    });
    if (error) return { ok: false, error: error.message };
    await refreshCareerModules();
    return { ok: true };
  },
  deleteRoadmap: async (id: string) => {
    const client = getCloudClient();
    if (!client) return;
    await client.from('career_roadmaps').delete().eq('id', id);
    await refreshCareerModules();
  },
  toggleSaveRoadmap: async (roadmapId: string) => {
    const client = getCloudClient();
    const current = state.currentUser?.profile;
    if (!client || !current) return;
    if (state.savedRoadmapIds.includes(roadmapId)) {
      await client
        .from('saved_roadmaps')
        .delete()
        .eq('user_id', current.id)
        .eq('roadmap_id', roadmapId);
      state.savedRoadmapIds = state.savedRoadmapIds.filter((id) => id !== roadmapId);
    } else {
      await client.from('saved_roadmaps').insert({ user_id: current.id, roadmap_id: roadmapId });
      state.savedRoadmapIds = [...state.savedRoadmapIds, roadmapId];
    }
    notifyListeners();
  },

  // Alumni Stories
  getStories: () => state.stories,
  createStory: async (payload: {
    title: string;
    category: AlumniStory['category'];
    summary: string;
    content: string;
    tags: string[];
  }) => {
    const client = getCloudClient();
    const current = state.currentUser?.profile;
    if (!client || !current) return { ok: false, error: 'Not authenticated' };
    const { error } = await client.from('alumni_stories').insert({
      alumni_id: current.id,
      ...payload,
    });
    if (error) return { ok: false, error: error.message };
    await refreshCareerModules();
    return { ok: true };
  },
  deleteStory: async (id: string) => {
    const client = getCloudClient();
    if (!client) return;
    await client.from('alumni_stories').delete().eq('id', id);
    await refreshCareerModules();
  },

  // Department Knowledge Library
  getKnowledgeResources: () => state.knowledgeResources,
  createKnowledgeResource: async (payload: {
    title: string;
    category: KnowledgeResource['category'];
    description: string;
    resource_url?: string;
    tags: string[];
  }) => {
    const client = getCloudClient();
    const current = state.currentUser?.profile;
    if (!client || !current) return { ok: false, error: 'Not authenticated' };
    const { error } = await client.from('knowledge_resources').insert({
      author_id: current.id,
      ...payload,
    });
    if (error) return { ok: false, error: error.message };
    await refreshCareerModules();
    return { ok: true };
  },
  deleteKnowledgeResource: async (id: string) => {
    const client = getCloudClient();
    if (!client) return;
    await client.from('knowledge_resources').delete().eq('id', id);
    await refreshCareerModules();
  },

  // Events & Webinars
  getEvents: () => state.events,
  createEvent: async (payload: {
    title: string;
    speaker_name: string;
    speaker_role: string;
    event_type: EventWebinar['event_type'];
    description: string;
    event_date: string;
    meeting_link?: string;
    location?: string;
  }) => {
    const client = getCloudClient();
    const current = state.currentUser?.profile;
    if (!client || !current) return { ok: false, error: 'Not authenticated' };
    const { error } = await client.from('events_webinars').insert({
      organizer_id: current.id,
      ...payload,
    });
    if (error) return { ok: false, error: error.message };
    await refreshCareerModules();
    return { ok: true };
  },
  toggleEventRegistration: async (eventId: string) => {
    const client = getCloudClient();
    const current = state.currentUser?.profile;
    if (!client || !current) return;
    const ev = state.events.find((e) => e.id === eventId);
    const isReg = ev?.registered_user_ids?.includes(current.id);
    if (isReg) {
      await client
        .from('event_registrations')
        .delete()
        .eq('event_id', eventId)
        .eq('user_id', current.id);
    } else {
      await client.from('event_registrations').insert({ event_id: eventId, user_id: current.id });
    }
    await refreshCareerModules();
  },

  // Feedback & Alumni Recognition
  getFeedbacks: () => state.feedbacks,
  submitFeedback: async (payload: {
    connectionId: string;
    alumniId: string;
    rating: number;
    comment: string;
    helpfulAreas: string[];
  }) => {
    const client = getCloudClient();
    const current = state.currentUser?.profile;
    if (!client || !current) return { ok: false, error: 'Not authenticated' };
    const { error } = await client.from('mentorship_feedback').upsert(
      {
        connection_id: payload.connectionId,
        student_id: current.id,
        alumni_id: payload.alumniId,
        rating: payload.rating,
        comment: payload.comment,
        helpful_areas: payload.helpfulAreas,
      },
      { onConflict: 'connection_id,student_id' }
    );
    if (error) return { ok: false, error: error.message };
    await refreshMentorshipData();
    return { ok: true };
  },
  getAlumniRecognitionStats: () => {
    const approved = db.getApprovedAlumni();
    return approved
      .map((alm) => {
        const uid = alm.user_id;
        const menteeCount = state.connections.filter(
          (c) => c.alumni_id === uid && c.connection_status !== 'removed'
        ).length;
        const referralCount = state.referrals.filter((r) => r.alumni_id === uid).length;
        const interviewCount = state.mockInterviews.filter(
          (m) => m.alumni_id === uid && m.status === 'completed'
        ).length;
        const roadmapCount = state.roadmaps.filter((r) => r.alumni_id === uid).length;
        const storyCount = state.stories.filter((s) => s.alumni_id === uid).length;
        const feedbacks = state.feedbacks.filter((f) => f.alumni_id === uid);
        const avgRating =
          feedbacks.length > 0
            ? Number((feedbacks.reduce((s, f) => s + f.rating, 0) / feedbacks.length).toFixed(1))
            : null;
        const score =
          menteeCount * 20 +
          referralCount * 15 +
          interviewCount * 20 +
          roadmapCount * 15 +
          storyCount * 10;

        return {
          alumni: alm,
          menteeCount,
          referralCount,
          interviewCount,
          roadmapCount,
          storyCount,
          avgRating,
          feedbackCount: feedbacks.length,
          score,
        };
      })
      .sort((a, b) => b.score - a.score);
  },

  // Moderation Reports & Audit Logs (Privacy-Safe Governance)
  submitModerationReport: async (payload: {
    reportedUserId?: string;
    targetType: ModerationReport['target_type'];
    targetId: string;
    threadId?: string;
    reason: string;
    details?: string;
    evidenceSnapshot?: ModerationReport['evidence_snapshot'];
  }) => {
    const client = getCloudClient();
    const current = state.currentUser?.profile;
    if (!client || !current) return { ok: false, error: 'Not authenticated' };

    const { error } = await client.from('moderation_reports').insert({
      reporter_id: current.id,
      reported_user_id: payload.reportedUserId || null,
      target_type: payload.targetType,
      target_id: payload.targetId,
      thread_id: payload.threadId || null,
      reason: payload.reason,
      details: payload.details || null,
      evidence_snapshot: payload.evidenceSnapshot || null,
      status: 'open',
    });

    if (error) return { ok: false, error: error.message };

    if (payload.targetType === 'message') {
      await client.from('messages').update({ is_reported: true }).eq('id', payload.targetId);
    }

    await notifyAdmins(
      `Moderation Report: ${payload.targetType.toUpperCase()}`,
      `${current.full_name} reported a ${payload.targetType} for: ${payload.reason}`,
      'report',
      current.id,
      current.full_name,
      current.role
    );

    await syncAllFromCloud();
    return { ok: true };
  },
  getModerationReports: () => state.moderationReports,
  resolveModerationReport: async (params: {
    reportId: string;
    status: ModerationReport['status'];
    resolutionNote: string;
    suspendUserId?: string;
  }) => {
    const client = getCloudClient();
    const current = state.currentUser?.profile;
    if (!client || !current) return;

    await client
      .from('moderation_reports')
      .update({
        status: params.status,
        resolution_note: params.resolutionNote,
        reviewed_by: current.id,
        resolved_at: new Date().toISOString(),
      })
      .eq('id', params.reportId);

    if (params.suspendUserId) {
      await db.toggleUserStatus(params.suspendUserId, 'suspended');
    }

    await db.logAdminAction('resolve_moderation_report', 'moderation_report', params.reportId, {
      status: params.status,
      resolutionNote: params.resolutionNote,
      suspendedUserId: params.suspendUserId || null,
    });

    await syncAllFromCloud();
  },
  getAuditLogs: () => state.auditLogs,
  logAdminAction: async (
    action: string,
    targetType: string,
    targetId: string,
    details?: Record<string, any>
  ) => {
    const client = getCloudClient();
    const current = state.currentUser?.profile;
    if (!client || !current) return;
    if (current.role !== 'admin' && current.role !== 'faculty') return;
    await client.from('admin_audit_logs').insert({
      admin_id: current.id,
      action,
      target_type: targetType,
      target_id: targetId,
      details: details || {},
    });
  },
};

// =========================================================================
// Initialize Cloud Media Uploader & Auth Listener
// =========================================================================

if (typeof window !== 'undefined') {
  registerCloudMediaUploader(async (_id, file, fileName, mimeType) => {
    const uid = state.currentUser?.profile?.id;
    if (!uid) return null;
    return uploadCloudFile({
      bucket: 'chat-attachments',
      userId: uid,
      fileName,
      blob: file,
      contentType: mimeType,
    });
  });

  const client = getCloudClient();
  if (client) {
    client.auth.onAuthStateChange((_event, _session) => {
      void syncAllFromCloud();
    });
  }
  void syncAllFromCloud();
}
