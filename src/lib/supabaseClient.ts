import { createClient, SupabaseClient } from '@supabase/supabase-js';

export interface SupabaseRuntimeConfig {
  url: string;
  anonKey: string;
}

const SUPABASE_CONFIG_KEY = 'rise_supabase_config_v1';

const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com',
  'tempmail.com',
  '10minutemail.com',
  'guerrillamail.com',
  'yopmail.com',
  'trashmail.com',
  'fakeinbox.com',
  'throwawaymail.com',
  'sharklasers.com',
  'getnada.com',
  'temp-mail.org',
  'dispostable.com',
  'maildrop.cc',
  'mohmal.com',
  'mintemail.com',
]);

const BEC_OFFICIAL_DOMAINS = ['becbgk.edu', 'becbgk.ac.in'];
const ISE_USN_REGEX = /^2BA\d{2}IS\d{3}$/i;

export function validateStakeholderRegistration(params: {
  email: string;
  role: 'student' | 'alumni' | 'faculty';
  usn?: string;
}): { valid: boolean; reason: string } {
  const cleanEmail = (params.email || '').trim().toLowerCase();
  const basicEmailRegex = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;

  if (!basicEmailRegex.test(cleanEmail)) {
    return { valid: false, reason: 'Please enter a valid email address.' };
  }

  const domain = cleanEmail.split('@')[1];
  if (DISPOSABLE_DOMAINS.has(domain)) {
    return {
      valid: false,
      reason: 'Disposable or temporary email addresses are not allowed. Use a genuine inbox.',
    };
  }

  if (params.role === 'student') {
    if (params.usn && !ISE_USN_REGEX.test(params.usn.trim())) {
      return {
        valid: false,
        reason: 'Enter a valid BEC ISE USN (e.g., 2BA23IS045).',
      };
    }
  }

  if (params.role === 'faculty') {
    if (!BEC_OFFICIAL_DOMAINS.includes(domain)) {
      return {
        valid: false,
        reason: 'ISE Faculty must register using an official @becbgk.edu or @becbgk.ac.in email.',
      };
    }
  }

  if (params.role === 'alumni') {
    if (params.usn && !ISE_USN_REGEX.test(params.usn.trim())) {
      return {
        valid: false,
        reason: 'Enter your valid BEC ISE graduation USN (e.g., 2BA20IS012).',
      };
    }
  }

  return { valid: true, reason: '' };
}

export function validatePasswordStrength(password: string): { valid: boolean; reason: string } {
  if (!password || password.length < 8) {
    return { valid: false, reason: 'Password must be at least 8 characters long.' };
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return {
      valid: false,
      reason: 'Password must include both letters and at least one number.',
    };
  }
  return { valid: true, reason: '' };
}

export function isValidEmailAddress(email: string): boolean {
  const clean = (email || '').trim().toLowerCase();
  if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(clean)) return false;
  const domain = clean.split('@')[1];
  return !DISPOSABLE_DOMAINS.has(domain);
}

export function getSupabaseConfig(): SupabaseRuntimeConfig {
  const env = (import.meta as any).env || {};
  const envUrl = (env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  const envKey = (
    env.VITE_SUPABASE_ANON_KEY ||
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ''
  ).trim();

  if (envUrl && envKey && !envUrl.includes('your-project')) {
    return { url: envUrl, anonKey: envKey };
  }

  try {
    const raw = localStorage.getItem(SUPABASE_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.url && parsed?.anonKey) {
        return {
          url: String(parsed.url).trim(),
          anonKey: String(parsed.anonKey).trim(),
        };
      }
    }
  } catch {
    // Ignore storage errors
  }

  return { url: envUrl, anonKey: envKey };
}

let supabaseClient: SupabaseClient | null = null;

export function saveSupabaseConfig(config: SupabaseRuntimeConfig): void {
  try {
    localStorage.setItem(SUPABASE_CONFIG_KEY, JSON.stringify(config));
    supabaseClient = null;
  } catch {
    // Ignore storage errors
  }
}

export function clearSupabaseConfig(): void {
  try {
    localStorage.removeItem(SUPABASE_CONFIG_KEY);
    supabaseClient = null;
  } catch {
    // Ignore storage errors
  }
}

export function updateSupabaseConfig(
  partialOrFull: Partial<SupabaseRuntimeConfig>
): SupabaseRuntimeConfig {
  const current = getSupabaseConfig();
  const next: SupabaseRuntimeConfig = {
    url: (partialOrFull.url ?? current.url).trim(),
    anonKey: (partialOrFull.anonKey ?? current.anonKey).trim(),
  };
  saveSupabaseConfig(next);
  return next;
}

export function resetSupabaseConfig(): SupabaseRuntimeConfig {
  clearSupabaseConfig();
  return getSupabaseConfig();
}

export function isSupabaseConfigured(): boolean {
  const cfg = getSupabaseConfig();
  return Boolean(cfg.url && cfg.anonKey && !cfg.url.includes('your-project'));
}

export function getCloudClient(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg.url || !cfg.anonKey || cfg.url.includes('your-project')) return null;
  if (!supabaseClient) {
    supabaseClient = createClient(cfg.url, cfg.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
      realtime: {
        params: {
          eventsPerSecond: 20,
        },
      },
    });
  }
  return supabaseClient;
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return await res.blob();
}

export async function uploadCloudFile(params: {
  bucket: 'profile-photos' | 'chat-attachments' | 'knowledge-resources';
  userId: string;
  fileName: string;
  blob: Blob;
  contentType?: string;
}): Promise<string | null> {
  const client = getCloudClient();
  if (!client || !params.userId) return null;

  const safeName = params.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `${params.userId}/${Date.now()}_${safeName}`;
  const { error } = await client.storage.from(params.bucket).upload(path, params.blob, {
    contentType: params.contentType || params.blob.type || 'application/octet-stream',
    upsert: true,
  });

  if (error) {
    return null;
  }

  const { data } = client.storage.from(params.bucket).getPublicUrl(path);
  return data?.publicUrl || null;
}
