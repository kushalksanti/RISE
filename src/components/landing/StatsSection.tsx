import React from 'react';
import { Users, GraduationCap, CheckCircle, Handshake, Target, Sparkles } from 'lucide-react';
import { db } from '../../lib/supabase';

export const StatsSection: React.FC = () => {
  const stats = db.getStatistics();

  const statItems = [
    {
      label: 'Enrolled ISE Students',
      value: stats.totalStudents,
      subtext: 'Actively seeking career mentorship',
      icon: <GraduationCap className="w-5 h-5 text-blue-600" />,
      bg: 'bg-blue-50',
    },
    {
      label: 'Verified Alumni Mentors',
      value: stats.verifiedAlumni,
      subtext: 'Real BEC ISE graduates verified by faculty',
      icon: <CheckCircle className="w-5 h-5 text-emerald-600" />,
      bg: 'bg-emerald-50',
    },
    {
      label: 'Active Mentorships',
      value: stats.activeConnections,
      subtext: 'One-on-one structured connections',
      icon: <Handshake className="w-5 h-5 text-indigo-600" />,
      bg: 'bg-indigo-50',
    },
    {
      label: 'Mentorship Goals Logged',
      value: stats.totalGoals,
      subtext: `${stats.goalCompletionRate}% completion rate`,
      icon: <Target className="w-5 h-5 text-amber-600" />,
      bg: 'bg-amber-50',
    },
  ];

  return (
    <section className="py-12 bg-white border-y border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>Live Department Database Statistics</span>
          </div>
          <h2 className="text-2xl font-bold text-slate-900">
            Real-Time RISE Mentorship Impact
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Metrics calculated directly from actual PostgreSQL database records
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {statItems.map((item, index) => (
            <div
              key={index}
              className="bg-slate-50/60 border border-slate-200 rounded-2xl p-5 hover:border-blue-300 transition-all hover:shadow-sm"
            >
              <div className="flex items-center justify-between mb-3">
                <div className={`w-10 h-10 rounded-xl ${item.bg} flex items-center justify-center`}>
                  {item.icon}
                </div>
                <span className="text-3xl font-extrabold text-slate-900 tracking-tight">
                  {item.value}
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-800">{item.label}</h3>
              <p className="text-xs text-slate-500 mt-0.5">{item.subtext}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
