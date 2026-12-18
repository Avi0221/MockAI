import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from 'recharts';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Eye,
  MessageSquare,
} from 'lucide-react';
import Navbar from '../components/common/Navbar';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ReportPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openIndex, setOpenIndex] = useState(0);

  useEffect(() => {
    api
      .get(`/interviews/${id}/report`)
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Could not load evaluation report.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="mx-auto max-w-6xl px-4 py-12">
          <div className="h-44 animate-pulse rounded-3xl bg-slate-200" />
        </div>
      </div>
    );
  }

  if (error || !data?.report) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="mx-auto max-w-xl px-4 py-16 text-center">
          <p className="text-base font-semibold text-rose-600">{error || 'Report unavailable.'}</p>
          <Link
            to={user?.role === 'admin' ? '/admin' : '/dashboard'}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </Link>
        </div>
      </div>
    );
  }

  const { report, interview } = data;
  const rubric = report.rubricScores || {};

  const radarData = [
    { metric: 'Technical (35%)', score: rubric.technicalKnowledge || 0 },
    { metric: 'Problem Solving (25%)', score: rubric.problemSolving || 0 },
    { metric: 'Relevance (20%)', score: rubric.answerRelevance || 0 },
    { metric: 'Communication (10%)', score: rubric.communicationSkills || 0 },
    { metric: 'Professionalism (10%)', score: rubric.professionalism || 0 },
  ];

  const backHref = user?.role === 'admin' ? '/admin' : '/dashboard';

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 lg:px-8">
        <Link
          to={backHref}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to {user?.role === 'admin' ? 'Admin Panel' : 'Dashboard'}
        </Link>

        {/* Top Score Summary Banner */}
        <div className="mt-4 grid gap-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:grid-cols-12 sm:p-8">
          <div className="flex flex-col justify-center lg:col-span-5">
            <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <Award className="h-3.5 w-3.5" />
              Post-Interview Evaluation Report
            </div>
            <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {interview.mode === 'resume'
                ? interview.resumeId?.fileName || 'Resume-Based Interview'
                : interview.domainId?.title || 'Domain Interview'}
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Difficulty: {interview.config?.difficulty} • Duration: {interview.config?.durationMinutes} mins • Language:{' '}
              {interview.config?.language === 'hi-IN' ? 'Hindi (hi-IN)' : 'English (en-US)'}
            </p>

            {/* Overall Score Gauge */}
            <div className="mt-6 flex items-center gap-5">
              <div className="relative flex h-28 w-28 items-center justify-center rounded-full border-8 border-indigo-600 bg-indigo-50/50">
                <div className="text-center">
                  <div className="text-3xl font-extrabold text-slate-900">{report.overallScore}</div>
                  <div className="text-[10px] font-semibold uppercase text-slate-500">out of 100</div>
                </div>
              </div>
              <div className="space-y-1 text-xs text-slate-600">
                <div>Technical Knowledge: <strong>{rubric.technicalKnowledge}%</strong></div>
                <div>Problem Solving: <strong>{rubric.problemSolving}%</strong></div>
                <div>Answer Relevance: <strong>{rubric.answerRelevance}%</strong></div>
                <div>Communication: <strong>{rubric.communicationSkills}%</strong></div>
                <div>Professionalism: <strong>{rubric.professionalism}%</strong></div>
              </div>
            </div>
          </div>

          <div className="h-72 lg:col-span-7">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11, fill: '#334155' }} />
                <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                <Radar dataKey="score" stroke="#4f46e5" fill="#4f46e5" fillOpacity={0.3} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Strengths, Weaknesses, Improvements, Study Topics */}
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-emerald-200/80 bg-white p-6 shadow-sm">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Key Strengths
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-700">
              {(report.strengths || []).map((s, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-amber-200/80 bg-white p-6 shadow-sm">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <AlertTriangle className="h-4 w-4 text-amber-600" /> Areas to Strengthen
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-700">
              {(report.weaknesses || []).map((w, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                  <span>{w}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Lightbulb className="h-4 w-4 text-indigo-600" /> Actionable Improvements
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-700">
              {(report.improvements || []).map((imp, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                  <span>{imp}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <BookOpen className="h-4 w-4 text-violet-600" /> Suggested Study Topics
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {(report.suggestedTopics || []).map((topic, i) => (
                <span
                  key={i}
                  className="rounded-xl bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-800"
                >
                  {topic}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Question-by-Question Expandable Cards */}
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-900">Question-by-Question Evaluation</h3>
          <div className="mt-4 space-y-3">
            {(report.questionWiseEvaluation || []).map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div key={idx} className="overflow-hidden rounded-xl border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 bg-slate-50/70 px-4 py-3.5 text-left"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-bold text-indigo-600">Q{idx + 1}</span>
                      <span className="text-sm font-semibold text-slate-900">{item.question}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="rounded-lg bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                        {item.score}/10
                      </span>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 text-slate-500" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-500" />
                      )}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="space-y-3 border-t border-slate-200 bg-white p-4 text-sm">
                      <div>
                        <div className="text-xs font-semibold uppercase text-slate-500">Your Answer</div>
                        <p className="mt-1 rounded-lg bg-slate-50 p-3 text-slate-700">
                          {item.studentAnswer}
                        </p>
                      </div>
                      <div>
                        <div className="text-xs font-semibold uppercase text-slate-500">Evaluator Feedback</div>
                        <p className="mt-1 text-slate-700">{item.feedback}</p>
                      </div>
                      {item.expectedKeyPoints?.length > 0 && (
                        <div>
                          <div className="text-xs font-semibold uppercase text-slate-500">
                            Ideal Key Points
                          </div>
                          <ul className="mt-1 list-inside list-disc text-xs text-slate-600">
                            {item.expectedKeyPoints.map((kp, kIdx) => (
                              <li key={kIdx}>{kp}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Neutral Monitoring Event Summary & Full Transcript */}
        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Eye className="h-4 w-4 text-slate-700" />
              Session Indicators for Review
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              {report.monitoringSummary?.reviewNotes}
            </p>
            <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-3.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600">Tab / Window Focus Changes</span>
                <span className="font-bold text-slate-900">
                  {report.monitoringSummary?.totalTabSwitches ?? 0}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Screen / Media Interruptions</span>
                <span className="font-bold text-slate-900">
                  {report.monitoringSummary?.screenShareInterruptions ?? 0}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <MessageSquare className="h-4 w-4 text-indigo-600" />
              Full Interview Transcript
            </h3>
            <div className="mt-4 max-h-80 space-y-2.5 overflow-y-auto pr-2 text-xs">
              {(interview.transcript || []).map((entry, idx) => (
                <div
                  key={idx}
                  className={`rounded-xl p-3 ${
                    entry.sender === 'ai'
                      ? 'bg-slate-100 text-slate-800'
                      : 'bg-indigo-50 text-indigo-950'
                  }`}
                >
                  <div className="mb-1 flex justify-between font-semibold uppercase text-slate-500">
                    <span>{entry.sender === 'ai' ? 'AI Interviewer' : 'Candidate'}</span>
                    <span>{new Date(entry.timestamp).toLocaleTimeString()}</span>
                  </div>
                  <p className="leading-relaxed">{entry.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
