import React, { useState } from 'react';
import {
  X,
  Lock,
  Mail,
  Shield,
  GraduationCap,
  Briefcase,
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Loader2,
} from 'lucide-react';
import {
  sendEmailVerificationOtp,
  sendLoginOtpCloud,
  sendPasswordResetEmail,
  signInWithPasswordCloud,
  verifyLoginOtpCloud,
} from '../../lib/supabase';
import { UserRole } from '../../types/database';
import { EmailVerificationModal } from './EmailVerificationModal';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultRole?: UserRole;
  onSuccess: (role: UserRole) => void;
  onSwitchToStudentRegister: () => void;
  onSwitchToAlumniRegister: () => void;
  onSwitchToFacultyRegister?: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  defaultRole = 'student',
  onSuccess,
  onSwitchToStudentRegister,
  onSwitchToAlumniRegister,
  onSwitchToFacultyRegister,
}) => {
  const [selectedRole, setSelectedRole] = useState<UserRole>(defaultRole);
  const [authMode, setAuthMode] = useState<'password' | 'otp'>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpToken, setOtpToken] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [needsVerifyEmail, setNeedsVerifyEmail] = useState<string | null>(null);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    if (isOpen) {
      setSelectedRole(defaultRole);
      setError('');
      setInfo('');
      setNeedsVerifyEmail(null);
      setShowVerifyModal(false);
      setOtpSent(false);
      setOtpToken('');
    }
  }, [isOpen, defaultRole]);

  if (!isOpen) return null;

  const handleRoleChange = (role: UserRole) => {
    setSelectedRole(role);
    setError('');
    setInfo('');
    setNeedsVerifyEmail(null);
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setNeedsVerifyEmail(null);
    setLoading(true);

    const res = await signInWithPasswordCloud({
      email: email.trim(),
      password,
      selectedRole,
    });
    setLoading(false);

    if (res.ok && res.user?.profile) {
      onSuccess(res.user.profile.role);
      onClose();
      return;
    }

    if (res.needsVerification) {
      setNeedsVerifyEmail(email.trim());
    }
    setError(res.error || 'Unable to sign in. Check your credentials.');
  };

  const handleSendOtpLogin = async () => {
    setError('');
    setInfo('');
    setLoading(true);
    const res = await sendLoginOtpCloud(email.trim());
    setLoading(false);
    if (!res.ok) {
      setError(res.error || 'Could not send login OTP.');
      return;
    }
    setOtpSent(true);
    setInfo('A 6-digit sign-in OTP was sent to your email inbox.');
  };

  const handleVerifyOtpLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const res = await verifyLoginOtpCloud(email.trim(), otpToken.trim(), selectedRole);
    setLoading(false);

    if (res.ok && res.user?.profile) {
      onSuccess(res.user.profile.role);
      onClose();
      return;
    }
    setError(res.error || 'Invalid or expired OTP code.');
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setError('Enter your registered email address above to receive a password reset link.');
      return;
    }
    setError('');
    setInfo('');
    setLoading(true);
    const res = await sendPasswordResetEmail(email.trim());
    setLoading(false);
    if (!res.ok) {
      setError(res.error || 'Failed to send password reset email.');
    } else {
      setInfo('Password reset link sent to your email inbox.');
    }
  };

  const handleOpenPendingVerification = async () => {
    if (!needsVerifyEmail) return;
    await sendEmailVerificationOtp(needsVerifyEmail);
    setShowVerifyModal(true);
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
        <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-in zoom-in-95">
          {/* Header */}
          <div className="p-6 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center backdrop-blur-xs">
                <Lock className="w-5 h-5 text-blue-300" />
              </div>
              <div>
                <h3 className="text-lg font-bold">Sign In to RISE-BEC</h3>
                <p className="text-xs text-blue-200">Department of ISE, BEC Bagalkote</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-white/10 rounded-lg text-white/80 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Role Tabs */}
          <div className="grid grid-cols-3 p-1.5 m-4 mb-2 bg-slate-100 rounded-2xl text-xs font-semibold text-slate-600">
            <button
              type="button"
              onClick={() => handleRoleChange('student')}
              className={`py-2 rounded-xl flex items-center justify-center gap-1.5 transition ${
                selectedRole === 'student'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'hover:text-slate-900'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Student</span>
            </button>
            <button
              type="button"
              onClick={() => handleRoleChange('alumni')}
              className={`py-2 rounded-xl flex items-center justify-center gap-1.5 transition ${
                selectedRole === 'alumni'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'hover:text-slate-900'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span>Alumni</span>
            </button>
            <button
              type="button"
              onClick={() => handleRoleChange('admin')}
              className={`py-2 rounded-xl flex items-center justify-center gap-1.5 transition ${
                selectedRole === 'admin'
                  ? 'bg-white text-purple-700 shadow-xs'
                  : 'hover:text-slate-900'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Faculty / Admin</span>
            </button>
          </div>

          {/* Auth Method Toggle */}
          <div className="px-6 flex items-center justify-between text-[11px] font-semibold">
            <span className="text-slate-500">Sign-in method:</span>
            <div className="flex gap-1 bg-slate-100 p-0.5 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('password');
                  setError('');
                  setInfo('');
                }}
                className={`px-2.5 py-1 rounded-md transition ${
                  authMode === 'password' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600'
                }`}
              >
                Password
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('otp');
                  setError('');
                  setInfo('');
                }}
                className={`px-2.5 py-1 rounded-md transition ${
                  authMode === 'otp' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600'
                }`}
              >
                Email OTP
              </button>
            </div>
          </div>

          {/* Form */}
          <form
            onSubmit={authMode === 'password' ? handlePasswordSubmit : handleVerifyOtpLogin}
            className="p-6 pt-4 space-y-4"
          >
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl space-y-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
                {needsVerifyEmail && (
                  <button
                    type="button"
                    onClick={handleOpenPendingVerification}
                    className="underline font-bold text-red-800 hover:text-red-900"
                  >
                    Resend verification email to {needsVerifyEmail}
                  </button>
                )}
              </div>
            )}

            {info && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{info}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {selectedRole === 'student'
                  ? 'Registered Student Email'
                  : selectedRole === 'alumni'
                  ? 'Registered Alumni Email'
                  : 'Faculty Administrator Email'}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="email"
                  required
                  placeholder={selectedRole === 'student' ? 'name@becbgk.edu' : 'name@company.com'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>
            </div>

            {authMode === 'password' ? (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700">Password</label>
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-[11px] font-semibold text-blue-600 hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {!otpSent ? (
                  <button
                    type="button"
                    onClick={handleSendOtpLogin}
                    disabled={loading || !email.trim()}
                    className="w-full py-2.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition disabled:opacity-50"
                  >
                    {loading ? 'Sending OTP...' : 'Send 6-Digit Sign-In OTP'}
                  </button>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      6-Digit Email OTP
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={8}
                        required
                        placeholder="Enter 6-digit OTP"
                        value={otpToken}
                        onChange={(e) => setOtpToken(e.target.value.replace(/\D/g, ''))}
                        className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden font-mono tracking-widest"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {(authMode === 'password' || otpSent) && (
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {loading
                    ? 'Signing In...'
                    : `Sign In as ${selectedRole === 'admin' ? 'Faculty Admin' : selectedRole}`}
                </span>
              </button>
            )}

            {/* Registration link for all 3 stakeholders */}
            <div className="pt-2 text-center text-xs text-slate-500">
              Don&apos;t have an account yet?{' '}
              {selectedRole === 'student' ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSwitchToStudentRegister();
                  }}
                  className="font-semibold text-blue-600 hover:underline"
                >
                  Register as Student
                </button>
              ) : selectedRole === 'alumni' ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSwitchToAlumniRegister();
                  }}
                  className="font-semibold text-emerald-600 hover:underline"
                >
                  Register as Alumni
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    if (onSwitchToFacultyRegister) onSwitchToFacultyRegister();
                  }}
                  className="font-semibold text-purple-600 hover:underline"
                >
                  Register as Faculty
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      {needsVerifyEmail && (
        <EmailVerificationModal
          isOpen={showVerifyModal}
          email={needsVerifyEmail}
          role={selectedRole === 'alumni' ? 'alumni' : selectedRole === 'admin' ? 'faculty' : 'student'}
          onVerified={() => {
            setShowVerifyModal(false);
            setNeedsVerifyEmail(null);
            setError('');
            setInfo('Email verified! You can now sign in with your password.');
          }}
          onClose={() => setShowVerifyModal(false)}
        />
      )}
    </>
  );
};
