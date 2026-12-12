import React, { useState } from 'react';
import { X, Send, Target, MessageSquare, AlertCircle, CheckCircle2 } from 'lucide-react';
import { AlumniProfile, Profile } from '../../types/database';
import { db } from '../../lib/supabase';

interface RequestMentorshipModalProps {
  isOpen: boolean;
  onClose: () => void;
  mentor: (AlumniProfile & { profile: Profile }) | null;
  studentId: string;
  onSuccess: () => void;
}

export const RequestMentorshipModal: React.FC<RequestMentorshipModalProps> = ({
  isOpen,
  onClose,
  mentor,
  studentId,
  onSuccess,
}) => {
  const [message, setMessage] = useState(
    "Hello! I am a student in the Department of ISE at BEC Bagalkote. I saw your professional journey and would love your mentorship and technical guidance to prepare for placements and build industry skills."
  );
  const [mentorshipGoal, setMentorshipGoal] = useState(
    "Crack tier-1 product software engineering placement rounds and master system design fundamentals."
  );
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen || !mentor) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!message.trim() || !mentorshipGoal.trim()) {
      setError('Please provide both an introductory message and a specific mentorship goal.');
      return;
    }

    setLoading(true);

    setTimeout(() => {
      const res = db.sendMentorshipRequest({
        studentId,
        alumniId: mentor.user_id,
        message: message.trim(),
        mentorshipGoal: mentorshipGoal.trim(),
      });

      setLoading(false);
      if (res.success) {
        onSuccess();
        onClose();
      } else {
        setError(res.message);
      }
    }, 400);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in zoom-in-95">
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-blue-900 to-indigo-900 text-white flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold">Request Mentorship</h3>
            <p className="text-xs text-blue-200">
              Sending to <strong>{mentor.profile.full_name}</strong> ({mentor.job_role} at {mentor.company})
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/10 rounded-lg text-white/80 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
              <span>Personalized Message to Mentor *</span>
            </label>
            <textarea
              rows={4}
              required
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder="Introduce yourself, your semester, and why you are reaching out..."
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-indigo-600" />
              <span>Initial Mentorship Goal / Milestone *</span>
            </label>
            <input
              type="text"
              required
              value={mentorshipGoal}
              onChange={e => setMentorshipGoal(e.target.value)}
              placeholder="e.g. Master DSA Graph Algorithms and complete 2 mock interviews before October"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Once approved, this goal will be automatically added to your collaborative goal tracker.
            </p>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm transition flex items-center gap-1.5 disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{loading ? 'Sending Request...' : 'Send Request'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
