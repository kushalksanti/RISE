import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  Plus,
  Search,
  ExternalLink,
  Calendar,
  MapPin,
  CheckCircle2,
  Clock,
  XCircle,
  Send,
  AlertCircle,
  ShieldCheck,
  X,
  FileText,
} from 'lucide-react';
import { db } from '../../lib/supabase';
import { OpportunityType, ReferralOpportunity, ReferralRequest, UserRole } from '../../types/database';
import { formatDate } from '../../lib/utils';

interface ReferralsHubProps {
  currentUser: {
    id: string;
    name: string;
    role: UserRole;
  };
  isVerifiedAlumni?: boolean;
  defaultResumeUrl?: string;
}

export const ReferralsHub: React.FC<ReferralsHubProps> = ({
  currentUser,
  isVerifiedAlumni = false,
  defaultResumeUrl = '',
}) => {
  const isAlumni = currentUser.role === 'alumni';
  const isStudent = currentUser.role === 'student';

  const [subTab, setSubTab] = useState<'browse' | 'my-requests' | 'manage'>('browse');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | OpportunityType>('all');
  const [skillFilter, setSkillFilter] = useState('');

  // Create opportunity modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [oppType, setOppType] = useState<OpportunityType>('referral');
  const [location, setLocation] = useState('Bengaluru, India');
  const [workMode, setWorkMode] = useState<'Onsite' | 'Remote' | 'Hybrid'>('Hybrid');
  const [description, setDescription] = useState('');
  const [eligibility, setEligibility] = useState('BEC ISE 2025/2026/2027 batch • Strong DSA & CS fundamentals');
  const [skillsText, setSkillsText] = useState('Java, Python, DSA, SQL');
  const [applicationLink, setApplicationLink] = useState('');
  const [deadline, setDeadline] = useState('');
  const [isReferralAvailable, setIsReferralAvailable] = useState(true);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Request referral modal
  const [targetOpp, setTargetOpp] = useState<ReferralOpportunity | null>(null);
  const [resumeUrl, setResumeUrl] = useState(defaultResumeUrl);
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [reqNote, setReqNote] = useState('');
  const [reqError, setReqError] = useState('');
  const [reqSuccess, setReqSuccess] = useState('');

  // Alumni note modal for referral request
  const [reviewingReq, setReviewingReq] = useState<ReferralRequest | null>(null);
  const [reviewStatus, setReviewStatus] = useState<ReferralRequest['status']>('under_review');
  const [reviewNote, setReviewNote] = useState('');

  const allOpportunities = db.getReferrals();
  const allRequests = db.getReferralRequests();

  const myPostedOpps = useMemo(
    () => allOpportunities.filter((o) => o.alumni_id === currentUser.id),
    [allOpportunities, currentUser.id]
  );

  const myStudentRequests = useMemo(
    () => allRequests.filter((r) => r.student_id === currentUser.id),
    [allRequests, currentUser.id]
  );

  const incomingAlumniRequests = useMemo(
    () => allRequests.filter((r) => r.alumni_id === currentUser.id),
    [allRequests, currentUser.id]
  );

  const allSkills = useMemo(
    () =>
      Array.from(
        new Set(allOpportunities.flatMap((o) => o.required_skills || []))
      ).sort(),
    [allOpportunities]
  );

  const filteredOpps = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return allOpportunities.filter((o) => {
      if (o.status === 'removed') return false;
      if (typeFilter !== 'all' && o.opportunity_type !== typeFilter) return false;
      if (skillFilter && !(o.required_skills || []).includes(skillFilter)) return false;
      if (!q) return true;
      return (
        o.title.toLowerCase().includes(q) ||
        o.company.toLowerCase().includes(q) ||
        o.description.toLowerCase().includes(q) ||
        (o.required_skills || []).some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [allOpportunities, searchQuery, typeFilter, skillFilter]);

  const hasRequestedOpp = (oppId: string) =>
    myStudentRequests.some((r) => r.opportunity_id === oppId);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!title.trim() || !company.trim() || !description.trim() || !eligibility.trim()) {
      setFormError('Please fill in all required opportunity fields.');
      return;
    }

    const requiredSkills = skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setSubmitting(true);
    const res = await db.createReferral({
      title: title.trim(),
      company: company.trim(),
      opportunity_type: oppType,
      location: location.trim(),
      work_mode: workMode,
      description: description.trim(),
      eligibility: eligibility.trim(),
      required_skills: requiredSkills,
      application_link: applicationLink.trim() || undefined,
      deadline: deadline || undefined,
      is_referral_available: isReferralAvailable,
    });
    setSubmitting(false);

    if (!res.ok) {
      setFormError(res.error || 'Could not publish opportunity.');
      return;
    }

    setTitle('');
    setCompany('');
    setDescription('');
    setApplicationLink('');
    setDeadline('');
    setShowCreateModal(false);
    setSubTab('manage');
  };

  const handleReferralRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetOpp) return;
    setReqError('');
    if (!reqNote.trim()) {
      setReqError('Please include a brief note explaining your fit and skills.');
      return;
    }

    setSubmitting(true);
    const res = await db.requestReferral({
      opportunityId: targetOpp.id,
      alumniId: targetOpp.alumni_id,
      resumeUrl: resumeUrl.trim() || undefined,
      portfolioUrl: portfolioUrl.trim() || undefined,
      note: reqNote.trim(),
    });
    setSubmitting(false);

    if (!res.ok) {
      setReqError(res.error || 'Unable to submit referral request.');
      return;
    }

    setTargetOpp(null);
    setReqNote('');
    setReqSuccess('Referral request sent! Track updates under "My Referral Requests".');
    setTimeout(() => setReqSuccess(''), 4000);
  };

  const handleUpdateReqStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewingReq) return;
    await db.updateReferralRequestStatus(reviewingReq.id, reviewStatus, reviewNote.trim());
    setReviewingReq(null);
    setReviewNote('');
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-extrabold text-slate-900">
              Jobs, Internships & Alumni Referrals
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Verified BEC ISE alumni share openings, fresher roles, internships, and referral evaluations. Referrals are reviewed at alumni discretion and are never guaranteed.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            <button
              type="button"
              onClick={() => setSubTab('browse')}
              className={`px-3 py-1.5 rounded-lg transition ${
                subTab === 'browse' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              Opportunities ({filteredOpps.length})
            </button>
            {isStudent && (
              <button
                type="button"
                onClick={() => setSubTab('my-requests')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  subTab === 'my-requests' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                }`}
              >
                My Requests ({myStudentRequests.length})
              </button>
            )}
            {isAlumni && (
              <button
                type="button"
                onClick={() => setSubTab('manage')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  subTab === 'manage' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600'
                }`}
              >
                Manage & Review ({incomingAlumniRequests.length})
              </button>
            )}
          </div>

          {isAlumni && (
            <button
              type="button"
              disabled={!isVerifiedAlumni}
              onClick={() => setShowCreateModal(true)}
              title={
                isVerifiedAlumni
                  ? 'Publish a new job, internship, or referral'
                  : 'Faculty verification required to publish opportunities'
              }
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition flex items-center gap-1.5 disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>Post Opportunity</span>
            </button>
          )}
        </div>
      </div>

      {reqSuccess && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{reqSuccess}</span>
        </div>
      )}

      {/* SubTab 1: Browse Opportunities */}
      {subTab === 'browse' && (
        <div className="space-y-5">
          {/* Search & Filters */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 shadow-xs">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search role, company, tech..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as any)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            >
              <option value="all">All Opportunity Types</option>
              <option value="referral">Referral Opportunities</option>
              <option value="internship">Internships</option>
              <option value="fresher">Fresher Openings</option>
              <option value="job">Full-Time Jobs</option>
            </select>

            <select
              value={skillFilter}
              onChange={(e) => setSkillFilter(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            >
              <option value="">All Required Skills</option>
              {allSkills.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {filteredOpps.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-xs text-slate-500">
              No opportunities match your filter yet. Check back soon or ask your mentors!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredOpps.map((opp) => {
                const alreadyRequested = hasRequestedOpp(opp.id);
                const isClosed = opp.status === 'closed';
                return (
                  <div
                    key={opp.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between space-y-4 hover:border-blue-300 transition"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-blue-100 text-blue-800">
                              {opp.opportunity_type}
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                              {opp.work_mode}
                            </span>
                            {opp.is_referral_available && !isClosed && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                Referral Open
                              </span>
                            )}
                            {isClosed && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">
                                Closed
                              </span>
                            )}
                          </div>
                          <h3 className="text-base font-bold text-slate-900 mt-2">{opp.title}</h3>
                          <p className="text-xs font-semibold text-blue-700">
                            {opp.company} • Shared by {opp.alumni_name || 'Verified Alumni'}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-3 text-[11px] text-slate-500">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {opp.location}
                        </span>
                        {opp.deadline && (
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            Deadline: {formatDate(opp.deadline)}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed">{opp.description}</p>

                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-700">
                        <strong>Eligibility:</strong> {opp.eligibility}
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {(opp.required_skills || []).map((sk, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-indigo-50 text-indigo-800 border border-indigo-200"
                          >
                            {sk}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      {opp.application_link ? (
                        <a
                          href={opp.application_link}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center gap-1.5 transition"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Official Apply Link</span>
                        </a>
                      ) : (
                        <span className="text-[11px] text-slate-400">Apply via referral request</span>
                      )}

                      {isStudent && opp.is_referral_available && !isClosed && (
                        <button
                          type="button"
                          disabled={alreadyRequested}
                          onClick={() => {
                            setTargetOpp(opp);
                            setResumeUrl(defaultResumeUrl);
                            setReqError('');
                          }}
                          className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50 transition"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{alreadyRequested ? 'Requested' : 'Request Referral'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SubTab 2: Student Referral Request Tracker */}
      {subTab === 'my-requests' && isStudent && (
        <div className="space-y-4">
          {myStudentRequests.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-xs text-slate-500">
              You have not requested any referrals yet. Browse opportunities to request one.
            </div>
          ) : (
            myStudentRequests.map((req) => (
              <div
                key={req.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      {req.opportunity?.title || 'Opportunity'} — {req.opportunity?.company || ''}
                    </h4>
                    <p className="text-xs text-slate-500">
                      Reviewer: {req.alumni_name} • Submitted {formatDate(req.created_at)}
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase ${
                      req.status === 'referred'
                        ? 'bg-emerald-100 text-emerald-800'
                        : req.status === 'declined'
                        ? 'bg-rose-100 text-rose-700'
                        : req.status === 'under_review'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {req.status.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200/70">
                  <strong>Your Pitch:</strong> {req.note}
                </p>
                {req.alumni_note && (
                  <p className="text-xs text-blue-900 bg-blue-50 p-3 rounded-xl border border-blue-200">
                    <strong>Alumni Feedback:</strong> {req.alumni_note}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* SubTab 3: Alumni Manage Opportunities & Review Requests */}
      {subTab === 'manage' && isAlumni && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              Your Posted Opportunities ({myPostedOpps.length})
            </h3>
            {myPostedOpps.length === 0 ? (
              <p className="text-xs text-slate-500">You have not posted any opportunities yet.</p>
            ) : (
              <div className="space-y-3">
                {myPostedOpps.map((opp) => (
                  <div
                    key={opp.id}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">
                        {opp.title} • {opp.company}
                      </h4>
                      <p className="text-xs text-slate-500">
                        {opp.opportunity_type} • Status: <strong>{opp.status}</strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          db.updateReferralStatus(opp.id, opp.status === 'open' ? 'closed' : 'open')
                        }
                        className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        {opp.status === 'open' ? 'Close' : 'Reopen'}
                      </button>
                      <button
                        type="button"
                        onClick={() => db.updateReferralStatus(opp.id, 'removed')}
                        className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              Student Referral Requests ({incomingAlumniRequests.length})
            </h3>
            {incomingAlumniRequests.length === 0 ? (
              <p className="text-xs text-slate-500">No student referral requests received yet.</p>
            ) : (
              <div className="space-y-3">
                {incomingAlumniRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">
                          {req.student_name} ({req.student_usn || 'ISE Student'})
                        </h4>
                        <p className="text-xs text-slate-500">
                          For: <strong>{req.opportunity?.title}</strong> at {req.opportunity?.company}
                        </p>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-blue-100 text-blue-800">
                        {req.status.replace('_', ' ')}
                      </span>
                    </div>

                    <p className="text-xs text-slate-700">{req.note}</p>

                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      {req.resume_url && (
                        <a
                          href={req.resume_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-600 hover:underline font-semibold flex items-center gap-1"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>View Resume</span>
                        </a>
                      )}
                      {req.portfolio_url && (
                        <a
                          href={req.portfolio_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-indigo-600 hover:underline font-semibold flex items-center gap-1"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Portfolio / GitHub</span>
                        </a>
                      )}
                    </div>

                    <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-200/70">
                      <button
                        type="button"
                        onClick={() => {
                          setReviewingReq(req);
                          setReviewStatus('under_review');
                          setReviewNote(req.alumni_note || 'Reviewing your resume and profile.');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100"
                      >
                        Mark Under Review
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setReviewingReq(req);
                          setReviewStatus('referred');
                          setReviewNote(req.alumni_note || 'Submitted internal referral! Check your email for the company portal link.');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                      >
                        Confirm Referred
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setReviewingReq(req);
                          setReviewStatus('declined');
                          setReviewNote(req.alumni_note || 'Not a strong match for this specific requisition.');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: Post Opportunity (Alumni) */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="p-5 bg-gradient-to-r from-emerald-900 to-teal-900 text-white flex items-center justify-between">
              <h3 className="text-base font-bold">Publish Job / Internship / Referral</h3>
              <button type="button" onClick={() => setShowCreateModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold block mb-1">Role / Title *</label>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Software Engineer Intern 2026"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Company *</label>
                  <input
                    required
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="e.g. Cisco / Google"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Opportunity Type *</label>
                  <select
                    value={oppType}
                    onChange={(e) => setOppType(e.target.value as OpportunityType)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="referral">Referral Opportunity</option>
                    <option value="internship">Internship</option>
                    <option value="fresher">Fresher Opening</option>
                    <option value="job">Full-Time Job</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold block mb-1">Work Mode</label>
                  <select
                    value={workMode}
                    onChange={(e) => setWorkMode(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="Hybrid">Hybrid</option>
                    <option value="Remote">Remote</option>
                    <option value="Onsite">Onsite</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold block mb-1">Location</label>
                  <input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Application Deadline</label>
                  <input
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>
              <div>
                <label className="font-semibold block mb-1">Official Application Link</label>
                <input
                  type="url"
                  value={applicationLink}
                  onChange={(e) => setApplicationLink(e.target.value)}
                  placeholder="https://careers.company.com/job/..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Required Skills (comma-separated) *</label>
                <input
                  required
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Eligibility Criteria *</label>
                <input
                  required
                  value={eligibility}
                  onChange={(e) => setEligibility(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Role Description *</label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl resize-none"
                />
              </div>
              <label className="flex items-center gap-2 font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={isReferralAvailable}
                  onChange={(e) => setIsReferralAvailable(e.target.checked)}
                />
                <span>Accept referral requests from eligible BEC ISE students</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                >
                  {submitting ? 'Publishing...' : 'Publish Opportunity'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Request Referral (Student) */}
      {targetOpp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="p-5 bg-gradient-to-r from-blue-900 to-indigo-900 text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold">Request Referral</h3>
                <p className="text-xs text-blue-200">
                  {targetOpp.title} @ {targetOpp.company}
                </p>
              </div>
              <button type="button" onClick={() => setTargetOpp(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleReferralRequestSubmit} className="p-6 space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Note: Submitting a request does not guarantee a referral. Alumni evaluate eligibility, resume quality, and open requisitions.
                </span>
              </div>
              {reqError && (
                <div className="p-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200">
                  {reqError}
                </div>
              )}
              <div>
                <label className="font-semibold block mb-1">Resume Link (Google Drive / PDF URL)</label>
                <input
                  type="url"
                  value={resumeUrl}
                  onChange={(e) => setResumeUrl(e.target.value)}
                  placeholder="https://drive.google.com/..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">GitHub / Portfolio Link</label>
                <input
                  type="url"
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  placeholder="https://github.com/..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Why are you a strong fit? *</label>
                <textarea
                  rows={3}
                  required
                  value={reqNote}
                  onChange={(e) => setReqNote(e.target.value)}
                  placeholder="Highlight relevant skills, projects, and coursework..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl resize-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setTargetOpp(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold"
                >
                  {submitting ? 'Submitting...' : 'Submit Referral Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Alumni Update Referral Request */}
      {reviewingReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 space-y-4 text-xs">
            <h3 className="text-base font-bold text-slate-900">
              Update Referral Request ({reviewStatus.replace('_', ' ')})
            </h3>
            <form onSubmit={handleUpdateReqStatus} className="space-y-4">
              <div>
                <label className="font-semibold block mb-1">Note to Student</label>
                <textarea
                  rows={3}
                  required
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl resize-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReviewingReq(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                >
                  Save Decision
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
