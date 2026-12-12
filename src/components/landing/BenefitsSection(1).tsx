import React from 'react';
import { GraduationCap, Briefcase, CheckCircle2, Award, Zap, HeartHandshake, Sparkles } from 'lucide-react';

export const BenefitsSection: React.FC = () => {
  const studentBenefits = [
    'One-on-one placement guidance from alumni working at Google, Microsoft, Cisco, and top tech firms.',
    'Clear roadmaps for mastering Data Structures, Algorithms, System Design, and Modern Web stacks.',
    'Feedback on resume formatting, LinkedIn profile optimization, and GitHub projects.',
    'Guidance on selecting impactful final-year projects and academic research publications.',
    'Insights into pursuing MS/M.Tech degrees in leading global universities.',
  ];

  const alumniBenefits = [
    'Directly contribute to the growth and prestige of the BEC ISE department.',
    'Discover exceptional student talent for internships and entry-level engineering roles.',
    'Earn official recognition and certificates of appreciation from the BEC ISE Mentorship Cell.',
    'Stay connected with BEC faculty, campus developments, and departmental events.',
    'Hone leadership, coaching, and engineering management abilities through structured mentoring.',
  ];

  return (
    <section className="py-16 bg-slate-50 border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-14">
          <span className="text-xs font-bold tracking-wider uppercase text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
            Mutual Value Creation
          </span>
          <h2 className="text-3xl font-extrabold text-slate-900 mt-3 tracking-tight">
            Benefits for Students & Alumni
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            A win-win collaboration ecosystem strengthening the BEC Information Science community.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Students Card */}
          <div className="bg-white rounded-3xl p-8 border border-blue-100 shadow-sm relative overflow-hidden">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center mb-6">
              <GraduationCap className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">For BEC ISE Students</h3>
            <p className="text-xs text-slate-500 mb-6">
              Accelerate your engineering journey with insights from graduates who stood where you stand today.
            </p>
            <ul className="space-y-3.5">
              {studentBenefits.map((b, i) => (
                <li key={i} className="flex items-start gap-3 text-xs text-slate-700">
                  <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{b}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Alumni Card */}
          <div className="bg-white rounded-3xl p-8 border border-indigo-100 shadow-sm relative overflow-hidden">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-700 flex items-center justify-center mb-6">
              <Briefcase className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">For Verified ISE Alumni</h3>
            <p className="text-xs text-slate-500 mb-6">
              Give back purposefully through high-impact, flexible, structured mentorship.
            </p>
            <ul className="space-y-3.5">
              {alumniBenefits.map((b, i) => (
                <li key={i} className="flex items-start gap-3 text-xs text-slate-700">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{b}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
};
