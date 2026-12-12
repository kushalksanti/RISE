import React from 'react';
import { UserCheck, Search, Send, CheckCircle2, Target, TrendingUp, Bell } from 'lucide-react';

export const HowItWorks: React.FC = () => {
  const steps = [
    {
      step: '01',
      title: 'Profile & Skills Setup',
      desc: 'Students register with their BEC USN, semester, technical skills, areas of interest, and career goals.',
      icon: <UserCheck className="w-5 h-5 text-blue-600" />,
    },
    {
      step: '02',
      title: 'Skill-Based Recommendations',
      desc: 'RISE calculates match percentages between student goals and verified alumni technical expertise.',
      icon: <Search className="w-5 h-5 text-indigo-600" />,
    },
    {
      step: '03',
      title: 'Send Mentorship Request',
      desc: 'Student reviews alumni credentials and sends a targeted request with an introductory note and specific goal.',
      icon: <Send className="w-5 h-5 text-purple-600" />,
    },
    {
      step: '04',
      title: 'Alumni Review & Approval',
      desc: 'The verified alumni mentor reviews incoming student background and approves or responds to the request.',
      icon: <CheckCircle2 className="w-5 h-5 text-emerald-600" />,
    },
    {
      step: '05',
      title: 'Milestones & Goals Tracking',
      desc: 'Both student and mentor define action items, target dates, and update progress sliders (0% to 100%).',
      icon: <Target className="w-5 h-5 text-amber-600" />,
    },
    {
      step: '06',
      title: 'Notifications & Growth',
      desc: 'Real-time in-app alerts keep all stakeholders aligned from initial request to successful placement.',
      icon: <TrendingUp className="w-5 h-5 text-cyan-600" />,
    },
  ];

  return (
    <section id="how-it-works" className="py-16 lg:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="text-xs font-bold tracking-wider uppercase text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
            Workflow Architecture
          </span>
          <h2 className="text-3xl font-extrabold text-slate-900 mt-3 tracking-tight">
            How RISE Works
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            A transparent, 6-step lifecycle connecting BEC ISE students with experienced alumni mentors.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 relative">
          {steps.map((item, index) => (
            <div
              key={index}
              className="relative p-6 rounded-2xl bg-slate-50 border border-slate-200 hover:border-blue-300 hover:bg-blue-50/20 transition-all group"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 shadow-xs flex items-center justify-center group-hover:scale-110 transition-transform">
                  {item.icon}
                </div>
                <span className="text-2xl font-black text-slate-300 group-hover:text-blue-500/40 transition-colors">
                  {item.step}
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-2">{item.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
