// src/lib/riseStore.ts
import {
  UserRole,
  validateStudentRegistration,
  validateAlumniRegistration,
  validateFacultyRegistration,
  generateJitsiMeetingLink,
} from './riseHelpers';

export interface RiseUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  usn?: string;
  graduationYear?: number;
  company?: string;
  roleTitle?: string;
  skills?: string[];
  isVerified: boolean;
}

export interface MentorshipRequest {
  id: string;
  studentUsn: string;
  studentName: string;
  alumniUsn: string;
  alumniName: string;
  topic: string;
  message: string;
  status: 'pending' | 'accepted' | 'rejected';
  meetingLink?: string;
  createdAt: string;
}

const USERS_KEY = 'rise_bec_ise_users_v1';
const REQUESTS_KEY = 'rise_bec_ise_requests_v1';

const SEED_USERS: RiseUser[] = [];

const FAKE_STORE_IDS = new Set(['u-admin-1', 'u-alum-1', 'u-alum-pending', 'u-stud-1']);

export function loadUsers(): RiseUser[] {
  const raw = localStorage.getItem(USERS_KEY);
  if (!raw) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw) as RiseUser[];
    const cleaned = parsed.filter((u) => !FAKE_STORE_IDS.has(u.id));
    if (cleaned.length !== parsed.length) {
      localStorage.setItem(USERS_KEY, JSON.stringify(cleaned));
    }
    return cleaned;
  } catch {
    return [];
  }
}

export function saveUsers(users: RiseUser[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function loadRequests(): MentorshipRequest[] {
  const raw = localStorage.getItem(REQUESTS_KEY);
  return raw ? (JSON.parse(raw) as MentorshipRequest[]) : [];
}

export function saveRequests(reqs: MentorshipRequest[]): void {
  localStorage.setItem(REQUESTS_KEY, JSON.stringify(reqs));
}

// 1. Register Student
export function registerStudentData(input: {
  name: string;
  email: string;
  usn: string;
  skills?: string[];
}): { ok: boolean; error?: string; user?: RiseUser } {
  const users = loadUsers();
  const existingUsns = users.map((u) => u.usn).filter(Boolean) as string[];
  const check = validateStudentRegistration(input.usn, input.email, existingUsns, 2026);
  if (!check.valid) return { ok: false, error: check.error };

  const newUser: RiseUser = {
    id: `u-${Date.now()}`,
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    role: 'student',
    usn: input.usn.trim().toUpperCase(),
    graduationYear: check.graduationYear,
    skills: input.skills ?? [],
    isVerified: true,
  };

  saveUsers([...users, newUser]);
  return { ok: true, user: newUser };
}

// 2. Register Alumni (starts with isVerified: false until Admin approves)
export function registerAlumniData(input: {
  name: string;
  email: string;
  usn: string;
  company: string;
  roleTitle: string;
  skills?: string[];
}): { ok: boolean; error?: string; user?: RiseUser } {
  const users = loadUsers();
  const existingUsns = users.map((u) => u.usn).filter(Boolean) as string[];
  const check = validateAlumniRegistration(input.usn, input.email, existingUsns, 2026);
  if (!check.valid) return { ok: false, error: check.error };

  const newUser: RiseUser = {
    id: `u-${Date.now()}`,
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    role: 'alumni',
    usn: input.usn.trim().toUpperCase(),
    graduationYear: check.graduationYear,
    company: input.company.trim(),
    roleTitle: input.roleTitle.trim(),
    skills: input.skills ?? [],
    isVerified: false,
  };

  saveUsers([...users, newUser]);
  return { ok: true, user: newUser };
}

// 3. Register Faculty / Admin
export function registerAdminData(input: {
  name: string;
  email: string;
  inviteCode: string;
}): { ok: boolean; error?: string; user?: RiseUser } {
  const normalizedEmail = input.email.trim().toLowerCase();
  const isOfficialFacultyEmail = normalizedEmail.endsWith('@becbgk.edu');
  const check = validateFacultyRegistration(input.email, input.inviteCode, '');

  if (!check.valid && !isOfficialFacultyEmail) {
    return { ok: false, error: check.error };
  }

  const users = loadUsers();
  const newUser: RiseUser = {
    id: `u-${Date.now()}`,
    name: input.name.trim(),
    email: normalizedEmail,
    role: 'admin',
    isVerified: true,
  };

  saveUsers([...users, newUser]);
  return { ok: true, user: newUser };
}

// 4. Admin Approves / Rejects Alumni
export function setAlumniVerification(alumniId: string, approve: boolean): RiseUser[] {
  const users = loadUsers();
  const updated = approve
    ? users.map((u) => (u.id === alumniId ? { ...u, isVerified: true } : u))
    : users.filter((u) => u.id !== alumniId);
  saveUsers(updated);
  return updated;
}

// 5. Create & Respond to Mentorship Requests (with auto Jitsi link)
export function createMentorshipRequest(input: {
  studentUsn: string;
  studentName: string;
  alumniUsn: string;
  alumniName: string;
  topic: string;
  message: string;
}): MentorshipRequest[] {
  const reqs = loadRequests();
  const next: MentorshipRequest[] = [
    ...reqs,
    {
      id: `req-${Date.now()}`,
      studentUsn: input.studentUsn.toUpperCase(),
      studentName: input.studentName,
      alumniUsn: input.alumniUsn.toUpperCase(),
      alumniName: input.alumniName,
      topic: input.topic,
      message: input.message,
      status: 'pending',
      createdAt: new Date().toISOString(),
    },
  ];
  saveRequests(next);
  return next;
}

export function respondToMentorshipRequest(
  requestId: string,
  decision: 'accepted' | 'rejected'
): MentorshipRequest[] {
  const reqs = loadRequests();
  const updated = reqs.map((r) => {
    if (r.id !== requestId) return r;
    return {
      ...r,
      status: decision,
      meetingLink:
        decision === 'accepted'
          ? r.meetingLink || generateJitsiMeetingLink(r.studentUsn, r.alumniUsn)
          : undefined,
    };
  });
  saveRequests(updated);
  return updated;
}