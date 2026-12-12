import React, { useState } from 'react';
import { Target, Plus, CheckCircle2, Clock, Calendar, Trash2, ArrowUpRight, TrendingUp } from 'lucide-react';
import { MentorshipConnection, MentorshipGoal } from '../../types/database';
import { db } from '../../lib/supabase';
import { formatDate } from '../../lib/utils';

interface StudentGoalsTrackerProps {
  connections: MentorshipConnection[];
}

export const StudentGoalsTracker: React.FC<StudentGoalsTrackerProps> = ({ connections }) => {
  const [selectedConnectionId, setSelectedConnectionId] = useState<string>(
    connections[0]?.id || ''
  );
  const [isAddingGoal, setIsAddingGoal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newTargetDate, setNewTargetDate] = useState('');

  if (connections.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
        <Target className="w-12 h-12 text-slate-300 mx-auto mb-3" />
        <h3 className="text-base font-bold text-slate-800">No Active Mentorship Connections</h3>
        <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
          Explore recommended mentors and send a mentorship request. Once accepted, you can collaboratively set and track goals here.
        </p>
      </div>
    );
  }

  const activeConn = connections.find(c => c.id === selectedConnectionId) || connections[0];
  const goals = db.getGoals(activeConn?.id);

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    db.addGoal({
      connectionId: activeConn.id,
      title: newTitle.trim(),
      description: newDescription.trim(),
      targetDate: newTargetDate || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    });

    setNewTitle('');
    setNewDescription('');
    setNewTargetDate('');
    setIsAddingGoal(false);
  };

  const handleProgressChange = (goalId: string, value: number) => {
    db.updateGoal(goalId, { progress: value });
  };

  const handleToggleComplete = (goal: MentorshipGoal) => {
    const newProgress = goal.progress === 100 ? 50 : 100;
    db.updateGoal(goal.id, { progress: newProgress });
  };

  const handleDelete = (goalId: string) => {
    if (window.confirm('Delete this mentorship goal?')) {
      db.deleteGoal(goalId);
    }
  };

  // Overall completion for this connection
  const completedGoalsCount = goals.filter(g => g.status === 'Completed').length;
  const overallPercentage = goals.length > 0 ? Math.round((completedGoalsCount / goals.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Mentor Connection Picker */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            Mentorship Connection
          </label>
          <div className="flex items-center gap-3">
            <select
              value={activeConn.id}
              onChange={e => setSelectedConnectionId(e.target.value)}
              className="px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            >
              {connections.map(c => (
                <option key={c.id} value={c.id}>
                  {c.alumni?.profile.full_name} ({c.alumni?.alumni_profile.company} - {c.alumni?.alumni_profile.job_role})
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          onClick={() => setIsAddingGoal(!isAddingGoal)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-sm transition flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Goal</span>
        </button>
      </div>

      {/* Progress Summary Card */}
      <div className="bg-gradient-to-r from-blue-900 to-indigo-900 rounded-2xl p-6 text-white shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-blue-300" />
            <h4 className="text-sm font-bold text-blue-200 uppercase tracking-wider">
              Mentorship Milestones
            </h4>
          </div>
          <p className="text-xl font-bold">
            {completedGoalsCount} of {goals.length} Goals Completed
          </p>
          <p className="text-xs text-blue-200">
            Mentored by {activeConn.alumni?.profile.full_name} ({activeConn.alumni?.alumni_profile.company})
          </p>
        </div>

        <div className="w-full sm:w-48 bg-white/10 rounded-xl p-3 border border-white/10">
          <div className="flex justify-between text-xs font-bold mb-1.5">
            <span>Progress</span>
            <span>{overallPercentage}%</span>
          </div>
          <div className="w-full h-2.5 bg-black/30 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-400 rounded-full transition-all duration-500"
              style={{ width: `${overallPercentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* New Goal Form */}
      {isAddingGoal && (
        <form
          onSubmit={handleCreateGoal}
          className="bg-white rounded-2xl border border-blue-200 p-5 shadow-sm space-y-4 animate-in fade-in"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Target className="w-4 h-4 text-blue-600" />
              <span>Define Mentorship Goal</span>
            </h4>
            <button
              type="button"
              onClick={() => setIsAddingGoal(false)}
              className="text-xs text-slate-400 hover:text-slate-600"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Goal Title *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Master Binary Tree Traversals and solve 20 Mediums"
                value={newTitle}
                onChange={e => setNewTitle(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target Date
              </label>
              <input
                type="date"
                value={newTargetDate}
                onChange={e => setNewTargetDate(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Description / Specific Action Items
            </label>
            <textarea
              rows={2}
              placeholder="Outline specific milestones, problem lists, or review criteria discussed with your mentor..."
              value={newDescription}
              onChange={e => setNewDescription(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden resize-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAddingGoal(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm transition"
            >
              Save Goal
            </button>
          </div>
        </form>
      )}

      {/* Goals List */}
      <div className="space-y-3">
        {goals.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400 text-xs">
            No goals added yet for this connection. Click "Add New Goal" above to create one.
          </div>
        ) : (
          goals.map(goal => {
            const isDone = goal.status === 'Completed';

            return (
              <div
                key={goal.id}
                className={`bg-white rounded-2xl border transition-all p-5 shadow-xs ${
                  isDone ? 'border-emerald-200 bg-emerald-50/20' : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
                  <div className="flex items-start gap-3">
                    <button
                      onClick={() => handleToggleComplete(goal)}
                      className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center transition shrink-0 ${
                        isDone
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 hover:border-blue-500 text-transparent'
                      }`}
                      title={isDone ? 'Mark In Progress' : 'Mark Completed'}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </button>
                    <div>
                      <h4
                        className={`text-sm font-bold ${
                          isDone ? 'text-slate-500 line-through' : 'text-slate-900'
                        }`}
                      >
                        {goal.title}
                      </h4>
                      {goal.description && (
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                          {goal.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold rounded-full uppercase tracking-wider ${
                        isDone
                          ? 'bg-emerald-100 text-emerald-800'
                          : goal.status === 'In Progress'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {goal.status}
                    </span>
                    <button
                      onClick={() => handleDelete(goal.id)}
                      className="p-1 text-slate-400 hover:text-red-600 transition"
                      title="Delete goal"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Progress bar and Target Date */}
                <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
                  <div className="flex items-center gap-4">
                    {goal.target_date && (
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>Target: {formatDate(goal.target_date)}</span>
                      </span>
                    )}
                  </div>

                  {/* Interactive Slider */}
                  <div className="flex items-center gap-3 w-full sm:w-64">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={goal.progress}
                      onChange={e => handleProgressChange(goal.id, Number(e.target.value))}
                      className="w-full accent-blue-600 h-1.5 bg-slate-200 rounded-lg cursor-pointer"
                    />
                    <span className="font-bold text-xs text-slate-800 w-10 text-right">
                      {goal.progress}%
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
