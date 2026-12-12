export type UserRole = 'student' | 'alumni' | 'admin' | 'faculty';

export type VerificationStatus = 'pending' | 'approved' | 'rejected';

export type RequestStatus = 'pending' | 'accepted' | 'rejected';

export type ConnectionStatus = 'active' | 'completed' | 'paused' | 'removed';

export type GoalStatus = 'Not Started' | 'In Progress' | 'Completed';

export interface StudentProject {
  id: string;
  title: string;
  description: string;
  techStack: string[];
  repoUrl?: string;
  demoUrl?: string;
}

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  profile_image?: string;
  phone?: string;
  headline?: string;
  status?: 'active' | 'suspended' | 'deactivated';
  is_verified?: boolean;
  isVerified?: boolean;
  is_email_verified?: boolean;
  online_status_visible?: boolean;
  last_seen_at?: string;
  created_at: string;
  updated_at?: string;
}

export interface StudentProfile {
  id: string;
  user_id: string;
  usn: string;
  department: string;
  semester: number;
  skills: string[];
  interests: string[];
  career_goals: string;
  preferred_career_domain?: string;
  preferred_mentorship_areas?: string[];
  projects?: StudentProject[];
  cgpa?: number;
  github_url?: string;
  linkedin_url?: string;
  resume_url?: string;
  phone?: string;
  bio?: string;
  profile?: Profile;
}

export interface AlumniProfile {
  id: string;
  user_id: string;
  usn: string;
  department?: string;
  graduation_year: number;
  company: string;
  job_role: string;
  skills: string[];
  expertise: string[];
  experience: number;
  linkedin_url: string;
  github_url?: string;
  phone?: string;
  bio?: string;
  current_location?: string;
  mentorship_interests?: string[];
  achievements?: string[];
  is_available_for_mentorship?: boolean;
  contribution_points?: number;
  verification_status: VerificationStatus;
  verification_notes?: string;
  is_verified?: boolean;
  isVerified?: boolean;
  profile?: Profile;
}

export interface FacultyProfile {
  id: string;
  user_id: string;
  faculty_id: string;
  department: string;
  designation: string;
  qualification: string;
  specialization: string[];
  experience: number;
  office_location: string;
  office_hours?: string;
  phone?: string;
  linkedin_url?: string;
  bio?: string;
  profile?: Profile;
}

export interface CurrentUserSession {
  profile: Profile | null;
  studentProfile: StudentProfile | null;
  alumniProfile: AlumniProfile | null;
  facultyProfile: FacultyProfile | null;
}

export interface MentorshipRequest {
  id: string;
  student_id: string;
  alumni_id: string;
  message: string;
  mentorship_goal: string;
  status: RequestStatus;
  response_note?: string;
  created_at: string;
  student?: {
    profile: Profile;
    student_profile: StudentProfile;
  };
  alumni?: {
    profile: Profile;
    alumni_profile: AlumniProfile;
  };
}

export interface MentorshipConnection {
  id: string;
  student_id: string;
  alumni_id: string;
  request_id: string;
  connection_status: ConnectionStatus;
  meeting_link?: string;
  meetingLink?: string;
  created_at: string;
  student?: {
    profile: Profile;
    student_profile: StudentProfile;
  };
  alumni?: {
    profile: Profile;
    alumni_profile: AlumniProfile;
  };
}

export interface MentorshipGoal {
  id: string;
  connection_id: string;
  title: string;
  description: string;
  target_date: string;
  progress: number;
  status: GoalStatus;
  created_at: string;
  updated_at?: string;
}

export interface MentorshipActivity {
  id: string;
  connection_id: string;
  activity_description: string;
  activity_date: string;
  created_at: string;
  logged_by?: string;
}

export interface MentorshipFeedback {
  id: string;
  connection_id: string;
  student_id: string;
  alumni_id: string;
  rating: number;
  comment: string;
  helpful_areas: string[];
  created_at: string;
  student_name?: string;
  alumni_name?: string;
}

export interface Announcement {
  id: string;
  title: string;
  description: string;
  category?: 'Event' | 'Webinar' | 'Opportunity' | 'General';
  created_by: string;
  author_name?: string;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  recipient_role?: UserRole;
  title: string;
  message: string;
  type:
    | 'request'
    | 'approval'
    | 'rejection'
    | 'announcement'
    | 'goal'
    | 'system'
    | 'message'
    | 'call'
    | 'referral'
    | 'interview'
    | 'roadmap'
    | 'event'
    | 'report';
  is_read: boolean;
  link?: string;
  connection_id?: string;
  sender_id?: string;
  sender_name?: string;
  sender_role?: UserRole;
  created_at: string;
}

export type AttachmentKind = 'image' | 'video' | 'audio' | 'file';

export interface ChatAttachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  kind: AttachmentKind;
  previewUrl?: string;
  url?: string;
  durationSec?: number;
}

export interface ChatReaction {
  emoji: string;
  userIds: string[];
}

export interface ChatMessage {
  id: string;
  connection_id: string;
  sender_id: string;
  sender_name: string;
  sender_role: UserRole;
  receiver_id: string;
  receiver_name?: string;
  receiver_role?: UserRole;
  content: string;
  attachments?: ChatAttachment[];
  reply_to?: {
    id: string;
    sender_name: string;
    content: string;
  };
  reactions?: ChatReaction[];
  read_by?: string[];
  delivered_to?: string[];
  message_type?: 'text' | 'media' | 'call_event' | 'system';
  call_meta?: {
    callId: string;
    mode: 'video' | 'audio';
    status: 'started' | 'ended' | 'missed' | 'declined';
    durationSec?: number;
    jitsiUrl?: string;
  };
  is_reported?: boolean;
  created_at: string;
}

export interface ChatThreadSummary {
  connectionId: string;
  kind: 'mentorship' | 'direct' | 'admin_support';
  title: string;
  subtitle: string;
  studentId?: string;
  studentName?: string;
  studentUsn?: string;
  studentProfile?: Profile;
  alumniId?: string;
  alumniName?: string;
  alumniCompany?: string;
  alumniProfile?: Profile;
  peerId: string;
  peerName: string;
  peerRole: UserRole;
  peerProfile?: Profile;
  lastMessage?: ChatMessage;
  messageCount: number;
  mediaCount: number;
  unreadCount: number;
  updatedAt: string;
}

export interface CallSignalPayload {
  callId: string;
  connectionId: string;
  mode: 'video' | 'audio';
  callerId: string;
  callerName: string;
  callerRole: UserRole;
  calleeId: string;
  calleeName: string;
  calleeRole: UserRole;
  type: 'invite' | 'accept' | 'decline' | 'busy' | 'cancel' | 'end' | 'offer' | 'answer' | 'ice';
  sdp?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
  jitsiUrl?: string;
  reason?: string;
  timestamp: number;
}

export interface CallSessionRecord {
  id: string;
  call_id: string;
  connection_id: string;
  mode: 'audio' | 'video';
  caller_id: string;
  callee_id: string;
  status: 'ringing' | 'connecting' | 'connected' | 'ended' | 'rejected' | 'missed' | 'failed';
  duration_sec: number;
  started_at: string;
  connected_at?: string;
  ended_at?: string;
}

export interface MentorMatchResult {
  alumni: AlumniProfile & { profile: Profile };
  matchScore: number;
  matchingSkills: string[];
  matchingInterests: string[];
  recommendationReason: string;
}

export type OpportunityType = 'job' | 'internship' | 'fresher' | 'referral';

export interface ReferralOpportunity {
  id: string;
  alumni_id: string;
  title: string;
  company: string;
  opportunity_type: OpportunityType;
  location: string;
  work_mode: 'Onsite' | 'Remote' | 'Hybrid';
  description: string;
  eligibility: string;
  required_skills: string[];
  application_link?: string;
  deadline?: string;
  is_referral_available: boolean;
  status: 'open' | 'closed' | 'removed';
  created_at: string;
  alumni_name?: string;
  alumni_role?: string;
  alumni_company?: string;
}

export interface ReferralRequest {
  id: string;
  opportunity_id: string;
  student_id: string;
  alumni_id: string;
  resume_url?: string;
  portfolio_url?: string;
  note: string;
  status: 'pending' | 'under_review' | 'referred' | 'declined';
  alumni_note?: string;
  created_at: string;
  updated_at?: string;
  opportunity?: ReferralOpportunity;
  student_name?: string;
  student_usn?: string;
  student_skills?: string[];
  alumni_name?: string;
}

export interface MockInterview {
  id: string;
  student_id: string;
  alumni_id: string;
  topic: string;
  interview_type: 'DSA' | 'System Design' | 'Full Stack' | 'AI/ML' | 'HR & Behavioral' | 'Resume Review';
  preferred_slots: string;
  scheduled_at?: string;
  meeting_link?: string;
  status: 'requested' | 'scheduled' | 'completed' | 'cancelled' | 'declined';
  student_notes?: string;
  feedback?: string;
  improvement_suggestions?: string;
  prep_resources?: string[];
  rating?: number;
  created_at: string;
  updated_at?: string;
  student_name?: string;
  student_usn?: string;
  alumni_name?: string;
  alumni_company?: string;
}

export interface RoadmapResource {
  title: string;
  url: string;
  type: 'Article' | 'Video' | 'Course' | 'Practice' | 'Book';
}

export interface CareerRoadmap {
  id: string;
  alumni_id: string;
  title: string;
  target_role: string;
  required_skills: string[];
  learning_resources: RoadmapResource[];
  project_suggestions: string[];
  interview_advice: string;
  experience_summary?: string;
  created_at: string;
  alumni_name?: string;
  alumni_company?: string;
  alumni_batch?: number;
}

export interface AlumniStory {
  id: string;
  alumni_id: string;
  title: string;
  category: 'Career Journey' | 'Achievement' | 'Placement Experience' | 'Technical Accomplishment' | 'Advice';
  summary: string;
  content: string;
  tags: string[];
  created_at: string;
  alumni_name?: string;
  alumni_company?: string;
  alumni_role?: string;
  alumni_batch?: number;
}

export interface KnowledgeResource {
  id: string;
  author_id: string;
  title: string;
  category: 'DSA & Coding' | 'System Design' | 'Resume & Prep' | 'Core CS Notes' | 'Higher Studies' | 'Projects';
  description: string;
  resource_url?: string;
  file_url?: string;
  tags: string[];
  created_at: string;
  author_name?: string;
  author_role?: string;
}

export interface EventWebinar {
  id: string;
  organizer_id: string;
  title: string;
  speaker_name: string;
  speaker_role: string;
  event_type: 'Webinar' | 'Alumni Talk' | 'Workshop' | 'Placement Prep';
  description: string;
  event_date: string;
  meeting_link?: string;
  location?: string;
  created_at: string;
  registered_user_ids?: string[];
}

export interface ModerationReport {
  id: string;
  reporter_id: string;
  reported_user_id?: string;
  target_type: 'account' | 'message' | 'referral' | 'story' | 'resource';
  target_id: string;
  thread_id?: string;
  reason: string;
  details?: string;
  evidence_snapshot?: {
    message_content?: string;
    message_sender_name?: string;
    message_created_at?: string;
    context_messages?: Array<{
      sender_name: string;
      content: string;
      created_at: string;
    }>;
  };
  status: 'open' | 'under_review' | 'resolved_action_taken' | 'dismissed';
  reviewed_by?: string;
  resolution_note?: string;
  created_at: string;
  resolved_at?: string;
  reporter_name?: string;
  reported_user_name?: string;
}

export interface AdminAuditLog {
  id: string;
  admin_id: string;
  admin_name?: string;
  action: string;
  target_type: string;
  target_id: string;
  details?: Record<string, any>;
  created_at: string;
}
