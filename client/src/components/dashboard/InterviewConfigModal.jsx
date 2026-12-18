import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, FileText, Layers, Clock, Gauge, Languages, Bot, AlertCircle, ArrowRight } from 'lucide-react';
import api from '../../services/api';

export default function InterviewConfigModal({
  open,
  onClose,
  domains = [],
  resumes = [],
  activeResumeId,
  user,
  initialMode = 'domain',
}) {
  const navigate = useNavigate();

  const [mode, setMode] = useState(initialMode);
  const [domainId, setDomainId] = useState(domains[0]?._id || '');
  const [resumeId, setResumeId] = useState(activeResumeId || resumes[0]?._id || '');
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [difficulty, setDifficulty] = useState('Intermediate');
  const [language, setLanguage] = useState('en-US');
  const [personality, setPersonality] = useState('Professional');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!domainId && domains.length > 0) {
      setDomainId(domains[0]._id);
    }
  }, [domains, domainId]);

  useEffect(() => {
    if (!resumeId && (activeResumeId || resumes.length > 0)) {
      setResumeId(activeResumeId || resumes[0]?._id || '');
    }
  }, [activeResumeId, resumes, resumeId]);

  if (!open) return null;

  const allowedDurations = user?.subscription?.planId?.allowedDurations || [15, 30, 45];
  const remainingCredits = user?.subscription?.interviewsRemaining ?? 0;

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');

    if (remainingCredits <= 0 && user?.role !== 'admin') {
      setError('You have 0 interview credits left. Please upgrade your subscription plan first.');
      return;
    }

    if (mode === 'domain' && !(domainId || domains[0]?._id)) {
      setError('Please select a domain.');
      return;
    }

    if (mode === 'resume' && !(resumeId || activeResumeId || resumes[0]?._id)) {
      setError('Please upload a resume first to start a Resume-Based interview.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        mode,
        domainId: mode === 'domain' ? domainId || domains[0]?._id : null,
        resumeId: mode === 'resume' ? resumeId || activeResumeId || resumes[0]?._id : null,
        config: {
          durationMinutes: Number(durationMinutes),
          difficulty,
          language,
          personality,
        },
      };
      const { data } = await api.post('/interviews', payload);
      onClose();
      navigate(`/interview/${data.interview._id}/setup`);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not initialize interview session.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Configure New Mock Interview</h2>
            <p className="text-xs text-slate-500">
              Remaining Credits: <span className="font-semibold text-indigo-600">{remainingCredits}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleCreate} className="mt-6 space-y-6">
          {/* Mode Switch */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              1. Interview Mode
            </label>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setMode('domain')}
                className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
                  mode === 'domain'
                    ? 'border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-100'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Layers className={`h-5 w-5 ${mode === 'domain' ? 'text-indigo-600' : 'text-slate-500'}`} />
                <div>
                  <div className="text-sm font-bold text-slate-900">Domain-Based</div>
                  <div className="text-xs text-slate-500">Role-specific bank + follow-ups</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMode('resume')}
                className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
                  mode === 'resume'
                    ? 'border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-100'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <FileText className={`h-5 w-5 ${mode === 'resume' ? 'text-indigo-600' : 'text-slate-500'}`} />
                <div>
                  <div className="text-sm font-bold text-slate-900">Resume-Based</div>
                  <div className="text-xs text-slate-500">Tailored to your CV &amp; projects</div>
                </div>
              </button>
            </div>
          </div>

          {/* Domain or Resume Selector */}
          {mode === 'domain' ? (
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                2. Target Job Domain
              </label>
              <select
                value={domainId || domains[0]?._id || ''}
                onChange={(e) => setDomainId(e.target.value)}
                className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-indigo-600"
              >
                {domains.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.title} ({d.questionStats?.total || 0} questions)
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                2. Select Uploaded Resume
              </label>
              {resumes.length === 0 ? (
                <div className="mt-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  No resumes found. Close this modal and upload a PDF/DOCX in the Resume Manager first.
                </div>
              ) : (
                <select
                  value={resumeId || activeResumeId || resumes[0]?._id || ''}
                  onChange={(e) => setResumeId(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-indigo-600"
                >
                  {resumes.map((r) => (
                    <option key={r._id} value={r._id}>
                      {r.fileName} ({r.parsedProfile?.skills?.slice(0, 3).join(', ')})
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {/* Duration & Difficulty */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <Clock className="h-3.5 w-3.5" /> Duration
              </label>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {[15, 30, 45].map((mins) => {
                  const isAllowed = user?.role === 'admin' || allowedDurations.includes(mins);
                  return (
                    <button
                      key={mins}
                      type="button"
                      disabled={!isAllowed}
                      onClick={() => setDurationMinutes(mins)}
                      className={`rounded-xl border py-2.5 text-sm font-semibold transition ${
                        durationMinutes === mins
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : isAllowed
                          ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          : 'cursor-not-allowed border-slate-100 bg-slate-50 text-slate-300'
                      }`}
                      title={!isAllowed ? 'Upgrade plan to unlock this duration' : ''}
                    >
                      {mins}m
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <Gauge className="h-3.5 w-3.5" /> Difficulty
              </label>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {['Beginner', 'Intermediate', 'Advanced'].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setDifficulty(lvl)}
                    className={`rounded-xl border py-2.5 text-xs font-semibold transition ${
                      difficulty === lvl
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Language (Strictly en-US / hi-IN) & AI Personality */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <Languages className="h-3.5 w-3.5" /> Interview Language
              </label>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {[
                  { code: 'en-US', label: 'English (en-US)' },
                  { code: 'hi-IN', label: 'Hindi (hi-IN)' },
                ].map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => setLanguage(lang.code)}
                    className={`rounded-xl border py-2.5 text-xs font-semibold transition ${
                      language === lang.code
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <Bot className="h-3.5 w-3.5" /> AI Personality
              </label>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {['Professional', 'Friendly', 'Strict'].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPersonality(p)}
                    className={`rounded-xl border py-2.5 text-xs font-semibold transition ${
                      personality === p
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? 'Creating Session...' : 'Proceed to Pre-Interview Check'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
