// src/lib/riseHelpers.ts

export type UserRole = 'student' | 'alumni' | 'admin';

export interface ParsedUsn {
  isValid: boolean;
  usn: string;
  admissionYear: number;
  graduationYear: number;
  rollNumber: string;
  error?: string;
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
  graduationYear?: number;
}

// Official BEC ISE Faculty Whitelist & Invite Code
export const FACULTY_EMAIL_WHITELIST: string[] = [
  'hod.ise@becbgk.edu',
  'ise.mentor@becbgk.edu',
  'admin.ise@becbgk.edu',
];

export const FACULTY_INVITE_CODE = '';

/**
 * Parses and validates a BEC Bagalkot ISE USN (Format: 2BA22IS045)
 * Admission year = 2000 + YY; standard B.E. graduation = admissionYear + 4
 */
export function parseBecIseUsn(rawUsn: string): ParsedUsn {
  const usn = rawUsn.trim().toUpperCase();
  const match = usn.match(/^2BA(\d{2})IS(\d{3})$/);

  if (!match) {
    return {
      isValid: false,
      usn,
      admissionYear: 0,
      graduationYear: 0,
      rollNumber: '',
      error: 'Invalid USN format. Use BEC ISE format like 2BA22IS045.',
    };
  }

  const admissionYear = 2000 + Number.parseInt(match[1], 10);
  const graduationYear = admissionYear + 4;
  const rollNumber = match[2];

  return {
    isValid: true,
    usn,
    admissionYear,
    graduationYear,
    rollNumber,
  };
}

/**
 * Validates Student registration:
 * - Blocks faculty emails
 * - Checks USN format & duplicate USN
 * - Ensures graduationYear >= currentYear (still studying)
 */
export function validateStudentRegistration(
  usnInput: string,
  email: string,
  existingUsns: string[],
  currentYear = 2026
): ValidationResult {
  const cleanEmail = email.trim().toLowerCase();
  if (FACULTY_EMAIL_WHITELIST.includes(cleanEmail)) {
    return { valid: false, error: 'Faculty emails cannot register as Students.' };
  }

  const parsed = parseBecIseUsn(usnInput);
  if (!parsed.isValid) {
    return { valid: false, error: parsed.error };
  }

  const normalizedExisting = existingUsns.map((u) => u.trim().toUpperCase());
  if (normalizedExisting.includes(parsed.usn)) {
    return { valid: false, error: 'This USN is already registered.' };
  }

  if (parsed.graduationYear < currentYear) {
    return {
      valid: false,
      error: `Batch of ${parsed.graduationYear} has already graduated. Use Alumni registration.`,
    };
  }

  return { valid: true, graduationYear: parsed.graduationYear };
}

/**
 * Validates Alumni registration:
 * - Blocks faculty emails
 * - Checks USN format & duplicate USN
 * - Ensures graduationYear <= currentYear (already graduated)
 */
export function validateAlumniRegistration(
  usnInput: string,
  email: string,
  existingUsns: string[],
  currentYear = 2026
): ValidationResult {
  const cleanEmail = email.trim().toLowerCase();
  if (FACULTY_EMAIL_WHITELIST.includes(cleanEmail)) {
    return { valid: false, error: 'Faculty emails cannot register as Alumni.' };
  }

  const parsed = parseBecIseUsn(usnInput);
  if (!parsed.isValid) {
    return { valid: false, error: parsed.error };
  }

  const normalizedExisting = existingUsns.map((u) => u.trim().toUpperCase());
  if (normalizedExisting.includes(parsed.usn)) {
    return { valid: false, error: 'This USN is already registered.' };
  }

  if (parsed.graduationYear > currentYear) {
    return {
      valid: false,
      error: `Batch of ${parsed.graduationYear} has not graduated yet. Use Student registration.`,
    };
  }

  return { valid: true, graduationYear: parsed.graduationYear };
}

/**
 * Validates Faculty / Admin registration:
 * - Disallows student/alumni USN
 * - Accepts official @becbgk.edu email, whitelisted email, or matching department invite code
 */
export function validateFacultyRegistration(
  email: string,
  inviteCode: string,
  usnFieldIfAny?: string
): ValidationResult {
  if (usnFieldIfAny && usnFieldIfAny.trim() !== '') {
    return { valid: false, error: 'Faculty/Admin accounts do not require a USN.' };
  }

  const cleanEmail = email.trim().toLowerCase();
  const isWhitelisted =
    FACULTY_EMAIL_WHITELIST.includes(cleanEmail) || cleanEmail.endsWith('@becbgk.edu');
  const hasValidCode = inviteCode.trim() === FACULTY_INVITE_CODE;

  if (!isWhitelisted && !hasValidCode) {
    return {
      valid: false,
      error: 'Use an approved BEC ISE faculty email or valid invite code.',
    };
  }

  return { valid: true };
}

/**
 * Generates a unique Jitsi Meet room link when a mentorship request is accepted
 */
export function generateJitsiMeetingLink(studentUsn: string, alumniUsn: string): string {
  const code = Math.random().toString(36).substring(2, 7).toUpperCase();
  const room = `RISE-BEC-ISE-${studentUsn.trim().toUpperCase()}-${alumniUsn.trim().toUpperCase()}-${code}`;
  return `https://meet.jit.si/${room}`;
}