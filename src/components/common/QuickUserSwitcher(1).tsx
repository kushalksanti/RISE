import React from 'react';
import { UserCheck, Shield, GraduationCap, Briefcase, RefreshCw, Sparkles } from 'lucide-react';
import { db } from '../../lib/supabase';
import { Profile } from '../../types/database';

interface QuickUserSwitcherProps {
  currentProfile: Profile | null;
  onSwitch: (tab: any) => void;
}

export const QuickUserSwitcher: React.FC<QuickUserSwitcherProps> = ({ currentProfile, onSwitch }) => {
  const handleSelectRole = (userId: string, targetTab: any) => {
    db.setCurrentUserId(userId);
    onSwitch(targetTab);
  };

  const handleResetData = () => {
    if (window.confirm('Reset database state to official BEC ISE default demo data?')) {
      db.resetToDefault();
      window.location.reload();
    }
  };

  return (
    <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white px-3 py-2 border-b border-blue-900/40 text-xs">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="font-semibold text-slate-200">Interactive Role Switcher:</span>
          <span className="text-slate-400 hidden sm:inline">Test all 3 stakeholders live:</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Student 1 */}
          <button
            onClick={() => handleSelectRole('student-001', 'student-dashboard')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition ${
              currentProfile?.id === 'student-001'
                ? 'bg-blue-600 text-white ring-2 ring-blue-300'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5 text-blue-400" />
            <span>Student (Siddharth, 7th Sem)</span>
          </button>

          {/* Student 2 */}
          <button
            onClick={() => handleSelectRole('student-002', 'student-dashboard')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium hidden lg:flex items-center gap-1.5 transition ${
              currentProfile?.id === 'student-002'
                ? 'bg-blue-600 text-white ring-2 ring-blue-300'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5 text-blue-400" />
            <span>Student (Ananya, 5th Sem)</span>
          </button>

          {/* Alumni Approved */}
          <button
            onClick={() => handleSelectRole('alumni-001', 'alumni-dashboard')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition ${
              currentProfile?.id === 'alumni-001'
                ? 'bg-emerald-600 text-white ring-2 ring-emerald-300'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5 text-emerald-400" />
            <span>Alumni Mentor (Pooja @ Google)</span>
          </button>

          {/* Alumni Pending */}
          <button
            onClick={() => handleSelectRole('alumni-006', 'alumni-dashboard')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium hidden md:flex items-center gap-1.5 transition ${
              currentProfile?.id === 'alumni-006'
                ? 'bg-amber-600 text-white ring-2 ring-amber-300'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5 text-amber-400" />
            <span>Alumni (Veena, Pending Verify)</span>
          </button>

          {/* Admin */}
          <button
            onClick={() => handleSelectRole('admin-001', 'admin-dashboard')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition ${
              currentProfile?.id === 'admin-001'
                ? 'bg-purple-600 text-white ring-2 ring-purple-300'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Shield className="w-3.5 h-3.5 text-purple-400" />
            <span>Faculty Admin (Dr. Bharati M.)</span>
          </button>

          {/* Reset */}
          <button
            onClick={handleResetData}
            title="Reset database to default seed data"
            className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition ml-1"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
