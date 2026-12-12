import React from 'react';
import { ArrowRight, Compass, CheckCircle2 } from 'lucide-react';
import { db } from '../../lib/supabase';

interface HeroProps {
  onExploreMentors: () => void;
  onGetStarted: () => void;
  onOpenHowItWorks: () => void;
}

export const Hero: React.FC<HeroProps> = ({
  onExploreMentors,
  onGetStarted,
  onOpenHowItWorks,
}) => {
  const stats = db.getStatistics();

  return (
    <section className="relative overflow-hidden bg-slate-950 text-white pt-14 pb-24 lg:pt-20 lg:pb-32">
      {/* Uploaded Department Photo as Realistic Hero Background */}
      <img
        src="/dept-photo.jpeg"
        alt="Department of Information Science and Engineering, BEC Bagalkote"
        className="absolute inset-0 h-full w-full object-cover object-center scale-[1.02] opacity-55 pointer-events-none"
      />

      {/* Rich Dark Scrim for Contrast & Depth */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-slate-950/85 via-slate-900/75 to-slate-950/90 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute -top-24 left-1/2 -translate-x-1/2 w-[680px] h-[320px] bg-amber-400/15 blur-[130px] rounded-full pointer-events-none"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center max-w-3xl mx-auto space-y-6">
          {/* Larger, Highlighted College & Department Logos */}
          <div className="flex flex-col items-center gap-3.5">
            <div className="flex items-center justify-center gap-5 sm:gap-7">
              <div className="p-1.5 rounded-2xl bg-white/95 ring-2 ring-amber-300/80 shadow-xl shadow-black/40 transition-transform duration-300 hover:scale-105">
                <img
                  src="/college-logo.jpeg"
                  alt="Basaveshwar Engineering College Logo"
                  className="h-20 w-20 sm:h-24 sm:w-24 object-contain rounded-xl"
                />
              </div>
              <div className="p-1.5 rounded-2xl bg-white/95 ring-2 ring-amber-300/80 shadow-xl shadow-black/40 transition-transform duration-300 hover:scale-105">
                <img
                  src="/dept-logo.jpeg"
                  alt="Department of ISE Logo"
                  className="h-20 w-20 sm:h-24 sm:w-24 object-contain rounded-xl"
                />
              </div>
            </div>

            {/* Institutional Badge */}
            <div className="inline-flex flex-wrap items-center justify-center gap-2 px-4 py-1.5 rounded-full bg-slate-900/80 backdrop-blur-md border border-amber-300/30 text-amber-100 text-xs font-semibold tracking-wide shadow-md">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
              <span>Basaveshwar Engineering College, Bagalkote</span>
              <span className="text-amber-300/60">•</span>
              <span className="text-amber-300">Department of ISE</span>
            </div>
          </div>

          {/* Platform Title */}
          <p className="text-xs sm:text-sm font-bold uppercase tracking-[0.22em] text-amber-300">
            RISE — ALUMNI MENTORSHIP PLATFORM
          </p>

          {/* Heading */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-[1.14] drop-shadow-sm">
            Connect with Experience.{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-rose-300">
              Grow with Guidance.
            </span>
          </h1>

          {/* Subtitle / Description */}
          <p className="text-base sm:text-lg text-slate-200/95 leading-relaxed font-normal max-w-2xl mx-auto">
            RISE is the dedicated alumni mentorship platform for the{' '}
            <strong className="text-white font-semibold">
              Department of Information Science and Engineering (ISE)
            </strong>
            , Basaveshwar Engineering College (BEC), Bagalkote. Connecting ISE students with verified alumni at top tech organizations for career planning, technical skills, and placement success.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-3">
            <button
              onClick={onGetStarted}
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm shadow-lg shadow-amber-500/25 transition-all flex items-center justify-center gap-2 group"
            >
              <span>Get Started</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
            <button
              onClick={onExploreMentors}
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-slate-900/75 hover:bg-slate-800/90 text-white border border-white/25 backdrop-blur-sm font-semibold text-sm shadow-md transition-all flex items-center justify-center gap-2"
            >
              <Compass className="w-4 h-4 text-amber-300" />
              <span>Explore Verified Mentors</span>
            </button>
          </div>

          {/* Trust Highlights */}
          <div className="pt-8 grid grid-cols-1 sm:grid-cols-3 gap-3.5 max-w-2xl mx-auto text-left">
            <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-slate-900/65 border border-white/10 backdrop-blur-xs text-xs text-slate-100 font-medium">
              <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />
              <span>100% Verified BEC ISE Alumni</span>
            </div>
            <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-slate-900/65 border border-white/10 backdrop-blur-xs text-xs text-slate-100 font-medium">
              <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />
              <span>Skill-Based Matching</span>
            </div>
            <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-slate-900/65 border border-white/10 backdrop-blur-xs text-xs text-slate-100 font-medium">
              <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />
              <span>Goal & Progress Tracking</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};