import React from 'react';
import { ShieldCheck, BookOpen, GraduationCap, Building2, Award } from 'lucide-react';

export const AboutSection: React.FC = () => {
  return (
    <section id="about" className="py-16 lg:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Text */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-xs font-semibold">
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Department Initiative</span>
            </div>

            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-snug">
              About RISE – Alumni Mentorship Platform
            </h2>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              <strong>RISE</strong> is an academic technology initiative conceived and established specifically for the <strong>Department of Information Science and Engineering (ISE)</strong> at <strong>Basaveshwar Engineering College (BEC), Bagalkote</strong> (an Autonomous Institution affiliated to VTU Belagavi, accredited by NAAC and NBA).
            </p>

            <p className="text-sm text-slate-600 leading-relaxed">
              While general college alumni associations cater to broad reunions and institutional development, students within the Department of ISE face rapid transformations in modern computing: evolving coding assessment standards, distributed architectures, cloud platforms, AI engineering, and tier-1 campus placements.
            </p>

            <p className="text-sm text-slate-600 leading-relaxed">
              RISE addresses this by providing a dedicated, structured channel where current ISE undergraduates can pair with verified alumni mentors for one-on-one technical roadmaps, mock placement drills, academic project advising, and industry insights.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-2 text-blue-700 font-bold text-sm mb-1">
                  <Award className="w-4 h-4" />
                  <span>Autonomous Excellence</span>
                </div>
                <p className="text-xs text-slate-500">
                  Backed by BEC's 60+ year engineering legacy and ISE's dynamic curriculum.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-2 text-indigo-700 font-bold text-sm mb-1">
                  <Building2 className="w-4 h-4" />
                  <span>Global Industry Footprint</span>
                </div>
                <p className="text-xs text-slate-500">
                  Alumni mentoring from Fortune 500 tech leaders, high-growth startups, and academia.
                </p>
              </div>
            </div>
          </div>

          {/* Right Highlights Card */}
          <div className="lg:col-span-5">
            <div className="bg-gradient-to-br from-blue-900 via-indigo-900 to-slate-900 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />

              <h3 className="text-xl font-bold mb-4 tracking-tight">Department Key Facts</h3>

              <div className="space-y-4 text-xs">
                <div className="p-3.5 bg-white/10 rounded-xl backdrop-blur-xs border border-white/10">
                  <span className="text-blue-300 font-bold block mb-0.5">Academic Department</span>
                  <span className="text-slate-200">Department of Information Science and Engineering (ISE)</span>
                </div>

                <div className="p-3.5 bg-white/10 rounded-xl backdrop-blur-xs border border-white/10">
                  <span className="text-blue-300 font-bold block mb-0.5">Parent College</span>
                  <span className="text-slate-200">Basaveshwar Engineering College, Bagalkote</span>
                </div>

                <div className="p-3.5 bg-white/10 rounded-xl backdrop-blur-xs border border-white/10">
                  <span className="text-blue-300 font-bold block mb-0.5">Core Purpose</span>
                  <span className="text-slate-200">Skill-based mentorship, goal-driven tracking, placement readiness</span>
                </div>

                <div className="p-3.5 bg-white/10 rounded-xl backdrop-blur-xs border border-white/10">
                  <span className="text-blue-300 font-bold block mb-0.5">Verification Integrity</span>
                  <span className="text-slate-200">Every alumni account verified by authorized ISE faculty leads</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
