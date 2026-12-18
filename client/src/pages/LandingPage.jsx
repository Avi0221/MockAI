import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Layers,
  Mic,
  ShieldCheck,
  BarChart3,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Languages,
  MonitorCheck,
  Award,
} from 'lucide-react';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { user } = useAuth();
  const [plans, setPlans] = useState([]);
  const [config, setConfig] = useState({
    heroTitle: 'Master Your Next Technical Interview with Realistic AI Practice',
    heroSubtitle:
      'Practice resume-tailored or domain-specific interviews in English or Hindi with live voice interaction, privacy-first browser proctoring, and structured evaluation reports.',
    aboutText:
      'MockAI bridges the gap between studying concepts and performing under real interview pressure. Our adaptive AI interviewer probes your actual projects, asks realistic follow-ups, and delivers rubric-backed feedback without saving raw video or screen recordings.',
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    api
      .get('/plans')
      .then(({ data }) => {
        if (!mounted) return;
        if (Array.isArray(data.plans)) setPlans(data.plans);
        if (data.platformConfig) {
          setConfig((prev) => ({ ...prev, ...data.platformConfig }));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const primaryCta = user
    ? user.role === 'admin'
      ? '/admin'
      : '/dashboard'
    : '/register';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-indigo-50/40 to-slate-50 pt-16 pb-20 sm:pt-24 sm:pb-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700">
              <Sparkles className="h-3.5 w-3.5" />
              Adaptive AI Interviewer • English &amp; Hindi • Privacy-First Proctoring
            </div>
            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              {config.heroTitle}
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-slate-600 sm:text-xl">
              {config.heroSubtitle}
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link
                to={primaryCta}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700 sm:w-auto"
              >
                {user ? 'Go to Workspace' : 'Start Free Mock Interview'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#modes"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-base font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
              >
                Explore Interview Modes
              </a>
            </div>
          </div>

          {/* Highlight Metrics Strip */}
          <div className="mx-auto mt-14 grid max-w-4xl grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: 'Interview Modes', value: 'Resume & Domain' },
              { label: 'Voice Languages', value: 'English & Hindi' },
              { label: 'Media Privacy', value: '0 Video Stored' },
              { label: 'Scoring Rubric', value: '5-Axis Weighted' },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-slate-200/80 bg-white p-4 text-center shadow-sm"
              >
                <div className="text-sm font-bold text-indigo-600 sm:text-base">{item.value}</div>
                <div className="mt-1 text-xs font-medium text-slate-500">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Two-Mode Showcase */}
      <section id="modes" className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Two Specialized Interview Modes
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Practice deeply on your own resume or sharpen core fundamentals across curated engineering &amp; HR tracks.
            </p>
          </div>

          <div className="mt-12 grid gap-8 lg:grid-cols-2">
            {/* Option A: Resume-Based */}
            <div className="flex flex-col justify-between rounded-3xl border border-indigo-200/80 bg-white p-8 shadow-sm transition hover:shadow-md">
              <div>
                <div className="inline-flex items-center gap-2 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">
                  <FileText className="h-4 w-4" />
                  Option A — Resume-Based Interview
                </div>
                <h3 className="mt-4 text-2xl font-bold text-slate-900">
                  Deep-Dive Questions Tailored to Your Resume
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  Upload your PDF or DOCX resume (up to 5MB). Our parser extracts your technical skills, projects, and experience so the AI interviewer probes your actual architectural decisions and project trade-offs.
                </p>
                <ul className="mt-6 space-y-3 text-sm text-slate-700">
                  {[
                    'Automatic PDF & DOCX text extraction & skill profiling',
                    'Project-specific core questions + dynamic follow-up probing',
                    'Validates real depth of understanding on claims in your CV',
                  ].map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-8">
                <Link
                  to={primaryCta}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Try Resume Interview <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Option B: Domain-Based */}
            <div className="flex flex-col justify-between rounded-3xl border border-violet-200/80 bg-white p-8 shadow-sm transition hover:shadow-md">
              <div>
                <div className="inline-flex items-center gap-2 rounded-xl bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700">
                  <Layers className="h-4 w-4" />
                  Option B — Domain-Based Interview
                </div>
                <h3 className="mt-4 text-2xl font-bold text-slate-900">
                  Role-Specific Tracks with Adaptive Follow-Ups
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  Choose from curated domains including Java Developer, Python Developer, DevOps Engineer, Software Engineer, and HR Interview. Questions are matched to Beginner, Intermediate, or Advanced levels.
                </p>
                <ul className="mt-6 space-y-3 text-sm text-slate-700">
                  {[
                    'Structured difficulty-tagged question banks per role',
                    'Dynamic AI follow-ups when answers need deeper clarification',
                    'Strict non-disclosure mode: realistic pressure without premature hints',
                  ].map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-8">
                <Link
                  to={primaryCta}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-violet-600 hover:text-violet-700"
                >
                  Explore Role Tracks <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Platform Features */}
      <section className="border-y border-slate-200 bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              Built for Authentic Interview Readiness
            </h2>
            <p className="mt-3 text-slate-600">{config.aboutText}</p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Mic,
                title: 'Live Voice + Text Fallback',
                desc: 'Speak naturally using Web Speech Recognition and hear AI questions via Speech Synthesis, with an instant text fallback.',
              },
              {
                icon: Languages,
                title: 'Bilingual (English & Hindi)',
                desc: 'Practice in English (en-US) or Hindi (hi-IN) with identical technical evaluation standards and zero language bias.',
              },
              {
                icon: ShieldCheck,
                title: 'Privacy-First Proctoring',
                desc: 'Live webcam, mic, and screen-share checks with auto-pause protection—zero raw video or audio files are ever uploaded.',
              },
              {
                icon: BarChart3,
                title: 'Weighted Rubric Reports',
                desc: 'Actionable 0–100 scorecards, radar visualizations, question-by-question key points, and study recommendations.',
              },
            ].map((feat) => (
              <div key={feat.title} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white">
                  <feat.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">{feat.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{feat.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works 3-Step Guide */}
      <section id="how-it-works" className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              How It Works in 3 Simple Steps
            </h2>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {[
              {
                step: '01',
                icon: FileText,
                title: 'Configure Mode & Resume',
                desc: 'Choose Resume-Based or Domain-Based mode, pick duration (15/30/45 min), difficulty, language, and AI personality.',
              },
              {
                step: '02',
                icon: MonitorCheck,
                title: 'Pass 5-Point Tech Check',
                desc: 'Verify desktop compatibility, network latency, webcam, mic levels, and explicit screen-sharing consent.',
              },
              {
                step: '03',
                icon: Award,
                title: 'Interview & Review Report',
                desc: 'Complete your timed voice interview in the distraction-free dark room and inspect your structured evaluation.',
              },
            ].map((item) => (
              <div key={item.step} className="relative rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-indigo-600">
                  Step {item.step}
                </span>
                <div className="mt-3 flex items-center gap-3">
                  <item.icon className="h-6 w-6 text-slate-800" />
                  <h3 className="text-lg font-bold text-slate-900">{item.title}</h3>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dynamic Pricing Table */}
      <section id="pricing" className="border-t border-slate-200 bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Flexible Plans for Every Prep Stage
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Start with a free trial upon registration and upgrade anytime as you scale your practice.
            </p>
          </div>

          {loading ? (
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-80 animate-pulse rounded-3xl bg-slate-100" />
              ))}
            </div>
          ) : (
            <div className="mt-12 grid gap-8 md:grid-cols-3">
              {plans.map((plan) => {
                const isFeatured = !plan.isDefaultFreeTrial && plan.interviewCredits >= 10;
                return (
                  <div
                    key={plan._id}
                    className={`flex flex-col justify-between rounded-3xl border p-8 ${
                      isFeatured
                        ? 'border-indigo-600 bg-slate-900 text-white shadow-xl'
                        : 'border-slate-200 bg-white text-slate-900 shadow-sm'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="text-xl font-bold">{plan.name}</h3>
                        {plan.isDefaultFreeTrial && (
                          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                            Free Trial
                          </span>
                        )}
                      </div>
                      <div className="mt-5 flex items-baseline gap-1">
                        <span className="text-4xl font-extrabold">
                          {plan.price === 0 ? 'Free' : `${plan.currency} ${plan.price}`}
                        </span>
                        {plan.price > 0 && (
                          <span className={isFeatured ? 'text-slate-300 text-sm' : 'text-slate-500 text-sm'}>
                            / {plan.durationDays} days
                          </span>
                        )}
                      </div>
                      <p className={`mt-2 text-sm font-medium ${isFeatured ? 'text-indigo-300' : 'text-indigo-600'}`}>
                        {plan.interviewCredits} Interview Credit{plan.interviewCredits > 1 ? 's' : ''} •{' '}
                        {plan.allowedDurations?.join('/')} min sessions
                      </p>

                      <ul className="mt-6 space-y-3 text-sm">
                        {(plan.features || []).map((f) => (
                          <li key={f} className="flex items-start gap-2.5">
                            <CheckCircle2
                              className={`mt-0.5 h-4 w-4 shrink-0 ${
                                isFeatured ? 'text-indigo-400' : 'text-indigo-600'
                              }`}
                            />
                            <span className={isFeatured ? 'text-slate-200' : 'text-slate-600'}>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <Link
                      to={user ? '/dashboard' : '/register'}
                      className={`mt-8 block rounded-xl px-4 py-3 text-center text-sm font-semibold transition ${
                        isFeatured
                          ? 'bg-indigo-500 text-white hover:bg-indigo-400'
                          : 'bg-slate-900 text-white hover:bg-slate-800'
                      }`}
                    >
                      {plan.isDefaultFreeTrial ? 'Claim Free Trial' : 'Get Started'}
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
}
