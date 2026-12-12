import React from 'react';
import { Target, Code, Briefcase, GraduationCap, Users, ShieldCheck } from 'lucide-react';

export const ObjectivesSection: React.FC = () => {
  const objectives = [
    {
      icon: <Target className="w-6 h-6 text-blue-600" />,
      title: 'Structured Skill-Based Matching',
      description: 'Replace unstructured messaging with rule-based algorithm matching students by specific coding languages, domains, and placement ambitions.',
    },
    {
      icon: <Briefcase className="w-6 h-6 text-indigo-600" />,
      title: 'Placement & Industry Preparedness',
      description: 'Prepare 5th to 8th semester ISE students with direct advice on LeetCode DSA rounds, system design, ATS-compliant resumes, and mock interviews.',
    },
    {
      icon: <Code className="w-6 h-6 text-emerald-600" />,
      title: 'Technical Project Mentorship',
      description: 'Provide technical reviews for Mini Projects, Capstone Projects, Hackathons, and AI research papers under the guidance of practicing industry engineers.',
    },
    {
      icon: <GraduationCap className="w-6 h-6 text-purple-600" />,
      title: 'Higher Studies & Research Pathways',
      description: 'Connect students pursuing GRE, GATE, and overseas Master’s degrees with ISE alumni who have completed or are pursuing higher education abroad.',
    },
    {
      icon: <ShieldCheck className="w-6 h-6 text-amber-600" />,
      title: 'Rigorous Alumni Verification',
      description: 'Maintain strict verification by BEC ISE faculty leads against institutional convocation registers, ensuring students connect only with authentic graduates.',
    },
    {
      icon: <Users className="w-6 h-6 text-cyan-600" />,
      title: 'Measurable Goal & Progress Tracking',
      description: 'Track real outcomes with milestone creation, percentage progress bars, meeting activity logs, and transparent completion statuses.',
    },
  ];

  return (
    <section className="py-16 bg-slate-50 border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <span className="text-xs font-bold tracking-wider uppercase text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
            Platform Vision
          </span>
          <h2 className="text-3xl font-extrabold text-slate-900 mt-3 tracking-tight">
            Key Objectives of RISE
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            Designed to bridge the gap between academic curriculum and high-tempo software industry demands.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {objectives.map((obj, i) => (
            <div
              key={i}
              className="bg-white rounded-2xl p-6 border border-slate-200/80 hover:border-blue-300 hover:shadow-md transition-all space-y-3"
            >
              <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center">
                {obj.icon}
              </div>
              <h3 className="text-base font-bold text-slate-900">{obj.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{obj.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
