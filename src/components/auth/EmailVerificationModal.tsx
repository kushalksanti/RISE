import React, { useState, useEffect } from 'react';
import {
  MailCheck,
  ShieldCheck,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  X,
  Clock,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import {
  checkEmailVerificationStatus,
  checkOtpRateLimit,
  sendEmailVerificationOtp,
  verifyRegistrationOtpOrLink,
} from '../../lib/supabase';

interface EmailVerificationModalProps {
  isOpen: boolean;
  email: string;
  role: 'student' | 'alumni' | 'faculty';
  onVerified: (verifiedEmail: string) => void;
  onClose: () => void;
}

const OTP_VALIDITY_SECONDS = 600; // 10-minute UI expiration guide

export const EmailVerificationModal: React.FC<EmailVerificationModalProps> = ({
  isOpen,
  email,
  role,
  onVerified,
  onClose,
}) => {
  const [enteredCode, setEnteredCode] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [infoMsg, setInfoMsg] = useState<string>('');
  const [resendCooldown, setResendCooldown] = useState<number>(60);
  const [expirySeconds, setExpirySeconds] = useState<number>(OTP_VALIDITY_SECONDS);
  const [verifying, setVerifying] = useState<boolean>(false);
  const [resending, setResending] = useState<boolean>(false);
  const [checkingLink, setCheckingLink] = useState<boolean>(false);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setEnteredCode('');
      setErrorMsg('');
      setInfoMsg('');
      setIsSuccess(false);
      setResendCooldown(60);
      setExpirySeconds(OTP_VALIDITY_SECONDS);
    }
  }, [isOpen, email]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
      setExpirySeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen]);

  if (!isOpen) return null;

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const handleResendCode = async () => {
    if (resendCooldown > 0 || resending) return;
    const rate = checkOtpRateLimit(email);
    if (!rate.allowed) {
      setErrorMsg(rate.reason || 'Rate limit reached. Please wait before requesting another code.');
      if (rate.waitSeconds > 0) setResendCooldown(rate.waitSeconds);
      return;
    }

    setResending(true);
    setErrorMsg('');
    setInfoMsg('');
    const res = await sendEmailVerificationOtp(email);
    setResending(false);

    if (!res.ok) {
      setErrorMsg(res.error || 'Unable to resend verification email.');
      return;
    }

    setEnteredCode('');
    setResendCooldown(60);
    setExpirySeconds(OTP_VALIDITY_SECONDS);
    setInfoMsg('A fresh verification email and code have been sent to your inbox.');
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = enteredCode.trim();

    if (expirySeconds <= 0) {
      setErrorMsg('Your verification code has expired. Please click "Resend Code" to receive a new one.');
      return;
    }

    if (cleaned.length < 6) {
      setErrorMsg('Please enter the 6-digit verification code from your email inbox.');
      return;
    }

    setVerifying(true);
    setErrorMsg('');
    setInfoMsg('');

    const res = await verifyRegistrationOtpOrLink(email, cleaned);
    setVerifying(false);

    if (!res.ok) {
      setErrorMsg(res.error || 'Verification failed. Check the code and try again.');
      return;
    }

    setIsSuccess(true);
    window.setTimeout(() => {
      onVerified(email);
    }, 700);
  };

  const handleCheckLinkVerification = async () => {
    if (checkingLink) return;
    setCheckingLink(true);
    setErrorMsg('');
    const res = await checkEmailVerificationStatus(email);
    setCheckingLink(false);

    if (!res.verified) {
      setErrorMsg(res.error || 'Email confirmation not detected yet.');
      return;
    }

    setIsSuccess(true);
    window.setTimeout(() => {
      onVerified(email);
    }, 600);
  };

  const roleLabel =
    role === 'student'
      ? 'ISE Student'
      : role === 'faculty'
      ? 'ISE Faculty Coordinator'
      : 'BEC ISE Alumni Mentor';

  const rateStatus = checkOtpRateLimit(email);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 sm:p-7 text-slate-900">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close verification modal"
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700 shrink-0">
            <MailCheck className="w-6 h-6" />
          </div>
          <div>
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full">
              {roleLabel} Verification
            </span>
            <h3 className="text-lg font-extrabold text-slate-900 mt-0.5">
              Verify Your Email Inbox
            </h3>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          We sent a verification email to{' '}
          <strong className="text-slate-900 font-semibold break-all">{email}</strong>. Enter the
          6-digit OTP code from your inbox or click the verification link inside the email.
        </p>

        {/* Expiration & Rate-Limit Info */}
        <div className="mt-4 p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs text-slate-700">
          <span className="flex items-center gap-1.5 font-medium">
            <Clock className="w-4 h-4 text-blue-600" />
            <span>Code validity:</span>
          </span>
          <span
            className={`font-mono font-bold ${
              expirySeconds <= 60 ? 'text-rose-600' : 'text-slate-900'
            }`}
          >
            {expirySeconds > 0 ? formatTimer(expirySeconds) : 'Expired'}
          </span>
        </div>

        <form onSubmit={handleVerifySubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="otp-code-input"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
            >
              6-Digit Verification OTP
            </label>
            <input
              id="otp-code-input"
              type="text"
              inputMode="numeric"
              maxLength={8}
              value={enteredCode}
              onChange={(e) => {
                setEnteredCode(e.target.value.replace(/\D/g, ''));
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="Enter 6-digit code"
              className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 outline-none font-mono text-center text-lg font-bold tracking-[0.35em] text-slate-900"
            />
          </div>

          {infoMsg && (
            <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 flex items-center gap-2 text-xs font-medium text-blue-800">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-blue-600" />
              <span>{infoMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-xs font-semibold text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {isSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Email verified! Setting up your RISE-BEC account...</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSuccess || verifying}
            className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            {verifying ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ShieldCheck className="w-4 h-4" />
            )}
            <span>{verifying ? 'Verifying Code...' : isSuccess ? 'Verified' : 'Verify OTP & Continue'}</span>
          </button>

          <button
            type="button"
            onClick={handleCheckLinkVerification}
            disabled={checkingLink || isSuccess}
            className="w-full py-2.5 px-4 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs transition-all flex items-center justify-center gap-1.5"
          >
            {checkingLink ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ExternalLink className="w-3.5 h-3.5 text-blue-600" />
            )}
            <span>I Clicked the Confirmation Link in My Email</span>
          </button>
        </form>

        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>
            Didn&apos;t receive it? ({rateStatus.remainingAttempts} left)
          </span>
          <button
            type="button"
            onClick={handleResendCode}
            disabled={resendCooldown > 0 || resending || rateStatus.remainingAttempts <= 0}
            className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:text-blue-800 disabled:text-slate-400 cursor-pointer disabled:cursor-not-allowed"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
            <span>
              {resending
                ? 'Sending...'
                : resendCooldown > 0
                ? `Resend in ${resendCooldown}s`
                : 'Resend Verification'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
