import React, { useState } from 'react';
import {
  GraduationCap,
  Briefcase,
  Shield,
  Copy,
  Check,
  ArrowRight,
  Link2,
} from 'lucide-react';

interface RegistrationPortalsCardProps {
  onOpenStudentRegister: () => void;
  onOpenAlumniRegister: () => void;
  onOpenFacultyRegister: () => void;
  compact?: boolean;
}

export const RegistrationPortalsCard: React.FC<RegistrationPortalsCardProps> = ({
  onOpenStudentRegister,
  onOpenAlumniRegister,
  onOpenFacultyRegister,
  compact = false,
}) => {
  const [copiedRole, setCopiedRole] = useState<'student' | 'alumni' | 'faculty' | null>(null);

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5174';

  const links = [
    {
      role: 'student' as const,
      title: '1. Student Registration Link',
      subtitle: 'For current BEC ISE students (USN 2BAxxISxxx)',
      url: `${origin}/?register=student`,
      badge: 'BEC ISE Students',
      buttonLabel: 'Register as Student',
      icon: <GraduationCap className="w-5 h-5" />,
      cardClass: 'border-blue-200 bg-blue-50/40 hover:border-blue-400',
      iconBg: 'bg-blue-600 text-white',
      btnBg: 'bg-blue-600 hover:bg-blue-700 text-white',
      badgeBg: 'bg-blue-100 text-blue-800',
      onOpen: onOpenStudentRegister,
    },
    {
      role: 'alumni' as const,
      title: '2. Alumni Registration Link',
      subtitle: 'For BEC ISE graduates (Verified by Faculty Admin)',
      url: `${origin}/?register=alumni`,
      badge: 'Real Alumni Only',
      buttonLabel: 'Register as Alumni',
      icon: <Briefcase className="w-5 h-5" />,
      cardClass: 'border-emerald-200 bg-emerald-50/40 hover:border-emerald-400',
      iconBg: 'bg-emerald-600 text-white',
      btnBg: 'bg-emerald-600 hover:bg-emerald-700 text-white',
      badgeBg: 'bg-emerald-100 text-emerald-800',
      onOpen: onOpenAlumniRegister,
    },
    {
      role: 'faculty' as const,
      title: '3. Faculty / Admin Registration Link',
      subtitle: 'For BEC ISE Faculty Coordinators (@becbgk.edu)',
      url: `${origin}/?register=faculty`,
      badge: 'Faculty & Admin',
      buttonLabel: 'Register as Faculty',
      icon: <Shield className="w-5 h-5" />,
      cardClass: 'border-purple-200 bg-purple-50/40 hover:border-purple-400',
      iconBg: 'bg-purple-700 text-white',
      btnBg: 'bg-purple-700 hover:bg-purple-800 text-white',
      badgeBg: 'bg-purple-100 text-purple-800',
      onOpen: onOpenFacultyRegister,
    },
  ];

  const handleCopy = (role: 'student' | 'alumni' | 'faculty', url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedRole(role);
    setTimeout(() => setCopiedRole(null), 2000);
  };

  return (
    <section
      id="registration-links"
      className={compact ? 'bg-white rounded-3xl border border-slate-200 p-6 shadow-xs' : 'py-14 bg-white border-b border-slate-200'}
    >
      <div className={compact ? '' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'}>
        <div className={compact ? 'mb-5' : 'text-center max-w-2xl mx-auto mb-10'}>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold mb-2">
            <Link2 className="w-3.5 h-3.5" />
            <span>Official Role-Specific Registration Links</span>
          </div>
          <h2 className={compact ? 'text-base font-extrabold text-slate-900' : 'text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight'}>
            3 Dedicated Stakeholder Registration Portals
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Share or open the exact registration link for Students, Real Alumni, or Faculty Administrators.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {links.map((item) => (
            <div
              key={item.role}
              className={`rounded-2xl border p-5 transition-all flex flex-col justify-between gap-4 ${item.cardClass}`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${item.iconBg}`}>
                    {item.icon}
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${item.badgeBg}`}>
                    {item.badge}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                  <p className="text-xs text-slate-600 mt-0.5">{item.subtitle}</p>
                </div>

                <div className="rounded-xl bg-white border border-slate-200 px-3 py-2 flex items-center justify-between gap-2">
                  <code className="text-[11px] font-mono text-slate-700 truncate">
                    {item.url}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopy(item.role, item.url)}
                    className="shrink-0 p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition"
                    title="Copy registration link"
                  >
                    {copiedRole === item.role ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={item.onOpen}
                className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold shadow-xs transition flex items-center justify-center gap-1.5 ${item.btnBg}`}
              >
                <span>{item.buttonLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
