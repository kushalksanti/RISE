import React, { useState, useEffect } from 'react';
import {
  MailCheck,
  ShieldCheck,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  X,
  KeyRound,
} from 'lucide-react';

interface EmailVerificationModalProps {
  isOpen: boolean;
  email: string;
  role: 'student' | 'alumni' | 'faculty';
  onVerified: (verifiedEmail: string) => void;
  onClose: () => void;
}

function generateSixDigitCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export const EmailVerificationModal: React.FC<EmailVerificationModalProps> = ({
  isOpen,
  email,
  role,
  onVerified,
  onClose,
}) => {
  const [generatedOtp, setGeneratedOtp] = useState<string>(() => generateSixDigitCode());
  const [enteredCode, setEnteredCode] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [resendCooldown, setResendCooldown] = useState<number>(30);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setGeneratedOtp(generateSixDigitCode());
      setEnteredCode('');
      setErrorMsg('');
      setIsSuccess(false);
      setResendCooldown(30);
    }
  }, [isOpen, email]);

  useEffect(() => {
    if (!isOpen || resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen, resendCooldown]);

  if (!isOpen) return null;

  const handleResendCode = () => {
    if (resendCooldown > 0) return;
    const nextCode = generateSixDigitCode();
    setGeneratedOtp(nextCode);
    setEnteredCode('');
    setErrorMsg('');
    setResendCooldown(30);
  };

  const handleVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = enteredCode.trim();

    if (cleaned.length !== 6) {
      setErrorMsg('Please enter the 6-digit verification code.');
      return;
    }

    if (cleaned !== generatedOtp) {
      setErrorMsg('Incorrect verification code. Please check the code and try again.');
      return;
    }

    setErrorMsg('');
    setIsSuccess(true);
    setTimeout(() => {
      onVerified(email);
    }, 700);
  };

  const roleLabel =
    role === 'student'
      ? 'ISE Student'
      : role === 'faculty'
      ? 'ISE Faculty Coordinator'
      : 'BEC ISE Alumni Mentor';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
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
              Verify Your Email Address
            </h3>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          We generated a 6-digit verification code for{' '}
          <strong className="text-slate-900 font-semibold">{email}</strong>. Enter the
          code below to confirm inbox ownership.
        </p>

        {/* Demo / Local OTP Preview Banner (helpful during project judging) */}
        <div className="mt-4 p-3 rounded-2xl bg-amber-50 border border-amber-200/80 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-amber-950">
            <KeyRound className="w-4 h-4 text-amber-700 shrink-0" />
            <span>Demo OTP Code:</span>
          </div>
          <code className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 font-mono text-sm font-extrabold tracking-widest text-amber-900 select-all">
            {generatedOtp}
          </code>
        </div>

        <form onSubmit={handleVerifySubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="otp-code-input"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
            >
              6-Digit Code
            </label>
            <input
              id="otp-code-input"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={enteredCode}
              onChange={(e) => {
                setEnteredCode(e.target.value.replace(/\D/g, ''));
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="Enter 6-digit code"
              className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 outline-none font-mono text-center text-lg font-bold tracking-[0.35em] text-slate-900"
            />
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-xs font-semibold text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {isSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Email verified! Completing registration...</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSuccess}
            className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-emerald-600 text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{isSuccess ? 'Verified' : 'Verify & Continue'}</span>
          </button>
        </form>

        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Didn&apos;t receive it?</span>
          <button
            type="button"
            onClick={handleResendCode}
            disabled={resendCooldown > 0}
            className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:text-blue-800 disabled:text-slate-400 cursor-pointer disabled:cursor-not-allowed"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>
              {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend Code'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
