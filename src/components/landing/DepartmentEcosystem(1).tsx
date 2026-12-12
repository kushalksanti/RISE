import React, { useState } from 'react';
import {
  Layers,
  ShieldCheck,
  Check,
  Info,
  Building2,
  Award,
  Sparkles,
  Users,
  GraduationCap,
  MapPin,
} from 'lucide-react';

const DEPARTMENT_HIGHLIGHTS = [
  {
    id: 'identity',
    label: 'BEC ISE Heritage',
    title: 'Department of Information Science & Engineering',
    subtitle: 'Basaveshwar Engineering College (Autonomous), Bagalkote — Est. 1958',
    badge: 'NBA Accredited • NAAC "A" Grade',
    metric: '100% Verified ISE Alumni Gate',
  },
  {
    id: 'mentorship',
    label: '1-on-1 Mentorship',
    title: 'Direct Industry-to-Campus Bridge',
    subtitle: 'Connecting current ISE undergraduates with alumni engineers at top global tech firms',
    badge: 'Skill & Career Goal Matched',
    metric: 'Structured Milestone Tracking',
  },
  {
    id: 'innovation',
    label: 'RISE Innovation Hub',
    title: 'Placement, Research & Hackathon Readiness',
    subtitle: 'Mock interviews, resume reviews, open-source guidance, and domain roadmaps',
    badge: 'Faculty-Supervised Ecosystem',
    metric: 'Department-First Precision',
  },
];

export const DepartmentEcosystem: React.FC = () => {
  const [activeTab, setActiveTab] = useState(0);
  const currentHighlight = DEPARTMENT_HIGHLIGHTS[activeTab];

  return (
    <section className="py-16 bg-white border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Brightened & Judge-Ready ISE Department Showcase Banner */}
        <div className="mb-14 rounded-3xl overflow-hidden border border-blue-200/80 shadow-xl bg-gradient-to-br from-blue-50 via-white to-indigo-50">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* Left: Bright, Crisp Department Photo */}
            <div className="lg:col-span-7 relative min-h-[290px] sm:min-h-[360px] overflow-hidden group">
              <img
                src="/ise-department.jpg"
                onError={(e) => {
                  // Fallback to /department.jpg or /hero-campus.jpg if filename differs
                  const target = e.currentTarget;
                  if (!target.dataset.fallbackTried) {
                    target.dataset.fallbackTried = 'true';
                    target.src = '/department.jpg';
                  }
                }}
                alt="Department of Information Science and Engineering, Basaveshwar Engineering College, Bagalkote"
                className="w-full h-full object-cover object-center brightness-110 contrast-105 saturate-110 transition-transform duration-700 group-hover:scale-105"
              />

              {/* Subtle bottom-only light-preserving scrim so building stays bright */}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-900/10 to-transparent pointer-events-none" />

              {/* Top-left Official Department Pill */}
              <div className="absolute top-4 left-4 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-md text-blue-900 text-xs font-extrabold shadow-md border border-blue-100">
                  <Building2 className="w-3.5 h-3.5 text-blue-600" />
                  DEPT. OF ISE • BEC BAGALKOTE
                </span>
                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-500/95 text-white text-[11px] font-bold shadow-md">
                  <Award className="w-3.5 h-3.5" />
                  NBA &amp; NAAC Accredited
                </span>
              </div>

              {/* Bottom Department Caption Bar */}
              <div className="absolute bottom-4 left-4 right-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2 text-white">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300 uppercase tracking-wider">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Vidyagiri, Bagalkote, Karnataka</span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-extrabold leading-snug drop-shadow">
                    Department of Information Science &amp; Engineering
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/20 backdrop-blur-md border border-white/30 text-xs font-semibold shrink-0">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  RISE Official Portal
                </span>
              </div>
            </div>

            {/* Right: Interactive Department Spotlight for Judges */}
            <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between bg-white/90">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold mb-3">
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>Basaveshwar Engineering College (Autonomous)</span>
                </div>

                {/* Interactive Pillar Switcher */}
                <div className="flex flex-wrap gap-1.5 mb-5">
                  {DEPARTMENT_HIGHLIGHTS.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(idx)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                        activeTab === idx
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <h3 className="text-xl font-extrabold text-slate-900 leading-snug">
                  {currentHighlight.title}
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  {currentHighlight.subtitle}
                </p>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-2xl bg-blue-50/80 border border-blue-100">
                    <div className="text-[11px] font-semibold text-blue-600 uppercase">
                      Recognition
                    </div>
                    <div className="text-xs font-extrabold text-slate-900 mt-0.5">
                      {currentHighlight.badge}
                    </div>
                  </div>
                  <div className="p-3 rounded-2xl bg-emerald-50/80 border border-emerald-100">
                    <div className="text-[11px] font-semibold text-emerald-700 uppercase">
                      RISE Advantage
                    </div>
                    <div className="text-xs font-extrabold text-slate-900 mt-0.5">
                      {currentHighlight.metric}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                  <Users className="w-4 h-4 text-blue-600" />
                  Students • Alumni • ISE Faculty
                </span>
                <span className="font-bold text-blue-700">B.E. Information Science</span>
              </div>
            </div>
          </div>
        </div>

        {/* Existing Ecosystem Comparison Header & Table */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-800 text-xs font-semibold mb-2">
            <Layers className="w-3.5 h-3.5" />
            <span>Alumni Ecosystem Harmony</span>
          </div>
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            How RISE Complements BEC Alumni Initiatives
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            RISE is purposefully designed to enhance, not replace, existing college-wide networks like{' '}
            <strong>BECAA</strong> and the <strong>Namma BEC Alumni App</strong>.
          </p>
        </div>

        <div className="bg-slate-50 rounded-3xl p-6 sm:p-8 border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[600px]">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-semibold uppercase text-[11px]">
                <th className="pb-3 w-1/4">Feature / Scope</th>
                <th className="pb-3 w-1/4">BECAA (Alumni Association)</th>
                <th className="pb-3 w-1/4">Namma BEC Alumni App</th>
                <th className="pb-3 w-1/4 text-blue-700 bg-blue-50/70 rounded-t-lg px-2">
                  RISE (Department of ISE)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 text-slate-700">
              <tr>
                <td className="py-3 font-semibold text-slate-900">Platform Scope</td>
                <td className="py-3">College-wide (All Departments)</td>
                <td className="py-3">College-wide Mobile Directory</td>
                <td className="py-3 bg-blue-50/70 font-semibold text-blue-900 px-2">
                  Specialized ISE Department Layer
                </td>
              </tr>
              <tr>
                <td className="py-3 font-semibold text-slate-900">Primary Objective</td>
                <td className="py-3">Reunions &amp; College Endowments</td>
                <td className="py-3">Alumni Directory &amp; General News</td>
                <td className="py-3 bg-blue-50/70 font-semibold text-blue-900 px-2">
                  1-on-1 Mentorship &amp; Placement Preparation
                </td>
              </tr>
              <tr>
                <td className="py-3 font-semibold text-slate-900">Skill-Based Matching</td>
                <td className="py-3 text-slate-400">Manual / Informal</td>
                <td className="py-3 text-slate-400">General Search</td>
                <td className="py-3 bg-blue-50/70 font-semibold text-blue-900 px-2">
                  <div className="flex items-center gap-1.5 text-emerald-700">
                    <Check className="w-4 h-4" />
                    <span>Rule-Based Skill &amp; Goal Engine</span>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="py-3 font-semibold text-slate-900">Mentorship Requests</td>
                <td className="py-3 text-slate-400">Ad-hoc Email / Phone</td>
                <td className="py-3 text-slate-400">Direct Chat / Messages</td>
                <td className="py-3 bg-blue-50/70 font-semibold text-blue-900 px-2">
                  <div className="flex items-center gap-1.5 text-emerald-700">
                    <Check className="w-4 h-4" />
                    <span>Formal Request &amp; Approval Workflow</span>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="py-3 font-semibold text-slate-900">Goal &amp; Progress Tracking</td>
                <td className="py-3 text-slate-400">Not Applicable</td>
                <td className="py-3 text-slate-400">Not Applicable</td>
                <td className="py-3 bg-blue-50/70 font-semibold text-blue-900 px-2">
                  <div className="flex items-center gap-1.5 text-emerald-700">
                    <Check className="w-4 h-4" />
                    <span>Milestones, Target Dates &amp; Progress Bars</span>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="py-3 font-semibold text-slate-900">Alumni Verification</td>
                <td className="py-3">General Membership Verification</td>
                <td className="py-3">Registration Approval</td>
                <td className="py-3 bg-blue-50/70 font-semibold text-blue-900 px-2 rounded-b-lg">
                  <div className="flex items-center gap-1.5 text-emerald-700">
                    <Check className="w-4 h-4" />
                    <span>ISE Faculty Convocation Gate</span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="mt-4 p-4 rounded-2xl bg-blue-50/50 border border-blue-200/60 flex items-center gap-3 text-xs text-blue-900">
          <Info className="w-4 h-4 text-blue-600 shrink-0" />
          <span>
            RISE bridges the last-mile mentorship gap for ISE students while encouraging all alumni to also stay active in BECAA and the Namma BEC community.
          </span>
        </div>
      </div>
    </section>
  );
};