import React, { useState } from 'react';
import { Calendar, Clock, Video, CheckCircle2, MessageSquare, Plus, X, BookOpen } from 'lucide-react';
import { db } from '../../lib/supabase';
import { MockInterview, UserRole } from '../../types/database';
import { formatDate } from '../../lib/utils';

interface MockInterviewsHubProps {
  currentUser: {
    id: string;
    name: string;
    role: UserRole;
  };
}

export const MockInterviewsHub: React.FC<MockInterviewsHubProps> = ({ currentUser }) => {
  const isStudent = currentUser.role === 'student';
  const isAlumni = currentUser.role === 'alumni';

  const [showRequestModal, setShowRequestModal] = useState(false);
  const [selectedAlumniId, setSelectedAlumniId] = useState('');
  const [topic, setTopic] = useState('');
  const [interviewType, setInterviewType] = useState<MockInterview['interview_type']>('DSA');
  const [preferredSlots, setPreferredSlots] = useState('Sat/Sun 5:00 PM - 7:00 PM IST');
  const [studentNotes, setStudentNotes] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Alumni scheduling/feedback modal
  const [activeInterview, setActiveInterview] = useState<MockInterview | null>(null);
  const [modalMode, setModalMode] = useState<'schedule' | 'feedback'>('schedule');
  const [scheduledAt, setScheduledAt] = useState('');
  const [meetingLink, setMeetingLink] = useState('');
  const [feedback, setFeedback] = useState('');
  const [improvementSuggestions, setImprovementSuggestions] = useState('');
  const [prepResourcesText, setPrepResourcesText] = useState('');
  const [rating, setRating] = useState(4);

  const approvedAlumni = db.getApprovedAlumni();
  const interviews = db
    .getMockInterviews()
    .filter((m) => (isStudent ? m.student_id === currentUser.id : m.alumni_id === currentUser.id));

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const targetAlumni = selectedAlumniId || approvedAlumni[0]?.user_id;
    if (!targetAlumni || !topic.trim() || !preferredSlots.trim()) {
      setError('Please select a mentor, topic, and preferred slots.');
      return;
    }

    setSubmitting(true);
    const res = await db.requestMockInterview({
      alumniId: targetAlumni,
      topic: topic.trim(),
      interviewType,
      preferredSlots: preferredSlots.trim(),
      studentNotes: studentNotes.trim(),
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error || 'Could not submit mock interview request.');
      return;
    }

    setShowRequestModal(false);
    setTopic('');
    setStudentNotes('');
  };

  const handleAlumniUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeInterview) return;

    if (modalMode === 'schedule') {
      await db.updateMockInterview(activeInterview.id, {
        status: 'scheduled',
        scheduled_at: scheduledAt ? new Date(scheduledAt).toISOString() : new Date(Date.now() + 86400000).toISOString(),
        meeting_link: meetingLink.trim() || `https://meet.jit.si/RISE-BEC-MOCK-${activeInterview.id.slice(0, 8)}`,
      });
    } else {
      const resources = prepResourcesText
        .split('\n')
        .map((r) => r.trim())
        .filter(Boolean);
      await db.updateMockInterview(activeInterview.id, {
        status: 'completed',
        feedback: feedback.trim(),
        improvement_suggestions: improvementSuggestions.trim(),
        prep_resources: resources,
        rating,
      });
    }
    setActiveInterview(null);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <Video className="w-5 h-5 text-indigo-600" />
            <span>Mock Interview System</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {isStudent
              ? 'Request 1-on-1 mock technical, system design, or HR interviews with verified BEC ISE alumni and receive structured feedback.'
              : 'Review student mock interview requests, schedule sessions, and share actionable feedback & preparation resources.'}
          </p>
        </div>

        {isStudent && (
          <button
            type="button"
            onClick={() => {
              setSelectedAlumniId(approvedAlumni[0]?.user_id || '');
              setShowRequestModal(true);
            }}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Request Mock Interview</span>
          </button>
        )}
      </div>

      {interviews.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-xs text-slate-500">
          No mock interviews {isStudent ? 'requested' : 'received'} yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {interviews.map((mi) => (
            <div
              key={mi.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-indigo-100 text-indigo-800">
                    {mi.interview_type}
                  </span>
                  <h4 className="text-sm font-bold text-slate-900 mt-1.5">{mi.topic}</h4>
                  <p className="text-xs text-slate-500">
                    {isStudent
                      ? `Mentor: ${mi.alumni_name} (${mi.alumni_company || 'BEC Alumni'})`
                      : `Student: ${mi.student_name} (${mi.student_usn || ''})`}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                    mi.status === 'completed'
                      ? 'bg-emerald-100 text-emerald-800'
                      : mi.status === 'scheduled'
                      ? 'bg-blue-100 text-blue-800'
                      : mi.status === 'declined' || mi.status === 'cancelled'
                      ? 'bg-rose-100 text-rose-700'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {mi.status}
                </span>
              </div>

              <div className="text-xs text-slate-600 space-y-1 bg-slate-50 p-3 rounded-xl border border-slate-200/70">
                <p className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>
                    <strong>Preferred Slots:</strong> {mi.preferred_slots}
                  </span>
                </p>
                {mi.scheduled_at && (
                  <p className="flex items-center gap-1.5 text-blue-700 font-semibold">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Scheduled: {new Date(mi.scheduled_at).toLocaleString()}</span>
                  </p>
                )}
                {mi.student_notes && (
                  <p>
                    <strong>Notes:</strong> {mi.student_notes}
                  </p>
                )}
              </div>

              {mi.meeting_link && mi.status === 'scheduled' && (
                <a
                  href={mi.meeting_link}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition"
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>Join Interview Session</span>
                </a>
              )}

              {mi.feedback && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 space-y-1.5">
                  <div className="flex items-center justify-between font-bold">
                    <span className="flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      Mentor Feedback
                    </span>
                    {mi.rating && <span>Score: {mi.rating}/5</span>}
                  </div>
                  <p>{mi.feedback}</p>
                  {mi.improvement_suggestions && (
                    <p>
                      <strong>Areas to Improve:</strong> {mi.improvement_suggestions}
                    </p>
                  )}
                  {mi.prep_resources && mi.prep_resources.length > 0 && (
                    <div>
                      <strong className="flex items-center gap-1">
                        <BookOpen className="w-3 h-3" /> Prep Resources:
                      </strong>
                      <ul className="list-disc pl-4 mt-0.5 space-y-0.5">
                        {mi.prep_resources.map((res, i) => (
                          <li key={i} className="break-all">
                            {res}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {isAlumni && (mi.status === 'requested' || mi.status === 'scheduled') && (
                <div className="pt-2 border-t border-slate-100 flex flex-wrap justify-end gap-2">
                  {mi.status === 'requested' && (
                    <>
                      <button
                        type="button"
                        onClick={() => db.updateMockInterview(mi.id, { status: 'declined' })}
                        className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100"
                      >
                        Decline
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveInterview(mi);
                          setModalMode('schedule');
                          setScheduledAt('');
                          setMeetingLink('');
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold hover:bg-blue-700"
                      >
                        Accept & Schedule
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveInterview(mi);
                      setModalMode('feedback');
                      setFeedback(mi.feedback || '');
                      setImprovementSuggestions(mi.improvement_suggestions || '');
                      setPrepResourcesText((mi.prep_resources || []).join('\n'));
                      setRating(mi.rating || 4);
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 flex items-center gap-1"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Submit Feedback</span>
                  </button>
                </div>
              )}
              <p className="text-[10px] text-slate-400">Requested {formatDate(mi.created_at)}</p>
            </div>
          ))}
        </div>
      )}

      {/* Request Modal */}
      {showRequestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="p-5 bg-gradient-to-r from-indigo-900 to-blue-900 text-white flex items-center justify-between">
              <h3 className="text-base font-bold">Request Mock Interview</h3>
              <button type="button" onClick={() => setShowRequestModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleRequestSubmit} className="p-6 space-y-4 text-xs">
              {error && <div className="p-3 rounded-xl bg-rose-50 text-rose-700">{error}</div>}
              <div>
                <label className="font-semibold block mb-1">Select Verified Alumni Interviewer *</label>
                <select
                  value={selectedAlumniId}
                  onChange={(e) => setSelectedAlumniId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                >
                  {approvedAlumni.map((a) => (
                    <option key={a.user_id} value={a.user_id}>
                      {a.profile.full_name} — {a.job_role} @ {a.company}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold block mb-1">Interview Type *</label>
                <select
                  value={interviewType}
                  onChange={(e) => setInterviewType(e.target.value as any)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                >
                  <option value="DSA">DSA & Problem Solving</option>
                  <option value="System Design">System Design</option>
                  <option value="Full Stack">Full Stack Development</option>
                  <option value="AI/ML">AI / Machine Learning</option>
                  <option value="HR & Behavioral">HR & Behavioral</option>
                  <option value="Resume Review">Resume Deep-Dive</option>
                </select>
              </div>
              <div>
                <label className="font-semibold block mb-1">Focus Topic *</label>
                <input
                  required
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. Trees, Graphs & Java Backend Architecture"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Preferred Availability Slots *</label>
                <input
                  required
                  value={preferredSlots}
                  onChange={(e) => setPreferredSlots(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Notes for Interviewer</label>
                <textarea
                  rows={2}
                  value={studentNotes}
                  onChange={(e) => setStudentNotes(e.target.value)}
                  placeholder="Target companies or specific areas to evaluate..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl resize-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRequestModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
                >
                  {submitting ? 'Sending...' : 'Send Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Alumni Schedule / Feedback Modal */}
      {activeInterview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {modalMode === 'schedule' ? 'Schedule Mock Interview' : 'Mock Interview Feedback'}
              </h3>
              <button type="button" onClick={() => setActiveInterview(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleAlumniUpdate} className="space-y-4">
              {modalMode === 'schedule' ? (
                <>
                  <div>
                    <label className="font-semibold block mb-1">Date & Time *</label>
                    <input
                      type="datetime-local"
                      required
                      value={scheduledAt}
                      onChange={(e) => setScheduledAt(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="font-semibold block mb-1">Meeting Link (Optional — auto-generates if blank)</label>
                    <input
                      type="url"
                      value={meetingLink}
                      onChange={(e) => setMeetingLink(e.target.value)}
                      placeholder="https://meet.jit.si/... or Google Meet link"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="font-semibold block mb-1">Overall Performance Rating (1–5)</label>
                    <select
                      value={rating}
                      onChange={(e) => setRating(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>
                          {n} / 5
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold block mb-1">Detailed Feedback *</label>
                    <textarea
                      rows={3}
                      required
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      placeholder="Strengths demonstrated in problem solving, communication, code clarity..."
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl resize-none"
                    />
                  </div>
                  <div>
                    <label className="font-semibold block mb-1">Suggested Improvements *</label>
                    <textarea
                      rows={2}
                      required
                      value={improvementSuggestions}
                      onChange={(e) => setImprovementSuggestions(e.target.value)}
                      placeholder="Edge case testing, time complexity analysis, STAR storytelling..."
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl resize-none"
                    />
                  </div>
                  <div>
                    <label className="font-semibold block mb-1">Prep Resources (one link/topic per line)</label>
                    <textarea
                      rows={2}
                      value={prepResourcesText}
                      onChange={(e) => setPrepResourcesText(e.target.value)}
                      placeholder="https://neetcode.io/roadmap"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl resize-none"
                    />
                  </div>
                </>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveInterview(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
