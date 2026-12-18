import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Play,
  Award,
  BarChart2,
  Coins,
  Briefcase,
  CreditCard,
  Clock,
  CheckCircle2,
  ExternalLink,
  Search,
  Sparkles,
} from 'lucide-react';
import Navbar from '../components/common/Navbar';
import ProgressCharts from '../components/dashboard/ProgressCharts';
import ResumeManager from '../components/dashboard/ResumeManager';
import InterviewConfigModal from '../components/dashboard/InterviewConfigModal';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function StudentDashboard() {
  const { setUser, refreshUser } = useAuth();

  const [dashboard, setDashboard] = useState(null);
  const [domains, setDomains] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [plans, setPlans] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('domain');

  const [modeFilter, setModeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [checkoutPlan, setCheckoutPlan] = useState(null);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutMsg, setCheckoutMsg] = useState('');

  const loadAll = useCallback(async () => {
    try {
      const [dashRes, domRes, resRes, planRes, txRes] = await Promise.all([
        api.get('/student/dashboard'),
        api.get('/student/domains'),
        api.get('/resumes'),
        api.get('/plans'),
        api.get('/payments/history'),
      ]);

      setDashboard(dashRes.data);
      if (dashRes.data.user) setUser(dashRes.data.user);
      setDomains(domRes.data.domains || []);
      setResumes(resRes.data.resumes || []);
      setPlans(planRes.data.plans || []);
      setTransactions(txRes.data.transactions || []);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setLoading(false);
    }
  }, [setUser]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const loadRazorpayScript = () =>
    new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const handlePurchasePlan = async (plan) => {
    setCheckoutPlan(plan);
    setCheckoutMsg('');
    setCheckoutLoading(true);
    try {
      const { data: orderData } = await api.post('/payments/create-order', { planId: plan._id });
      const { order, transactionId } = orderData;

      if (order.gateway === 'razorpay') {
        const loaded = await loadRazorpayScript();
        if (!loaded || !window.Razorpay) {
          setCheckoutMsg('Unable to load Razorpay Checkout. Check your internet connection.');
          setCheckoutLoading(false);
          return;
        }

        const rzp = new window.Razorpay({
          key: order.keyId,
          amount: Math.round(order.amount * 100),
          currency: order.currency,
          name: 'MockAI',
          description: `${plan.name} (${plan.interviewCredits} Interview Credits)`,
          order_id: order.gatewayOrderId,
          prefill: {
            name: dashboard?.user?.name || '',
            email: dashboard?.user?.email || '',
          },
          theme: {
            color: '#4f46e5',
          },
          handler: async (response) => {
            try {
              const { data: verifyData } = await api.post('/payments/verify', {
                transactionId,
                gatewayOrderId: response.razorpay_order_id,
                gatewayPaymentId: response.razorpay_payment_id,
                signature: response.razorpay_signature,
              });
              setCheckoutMsg(verifyData.message || 'Plan activated!');
              await refreshUser();
              await loadAll();
            } catch (err) {
              setCheckoutMsg(err.response?.data?.message || 'Payment verification failed.');
            } finally {
              setCheckoutLoading(false);
            }
          },
          modal: {
            ondismiss: () => {
              setCheckoutLoading(false);
              setCheckoutMsg('Checkout cancelled.');
            },
          },
        });

        rzp.on('payment.failed', (resp) => {
          setCheckoutLoading(false);
          setCheckoutMsg(resp.error?.description || 'Razorpay payment failed.');
        });

        rzp.open();
        return;
      }

      // Fallback Test Sandbox mode when Razorpay/Stripe keys are not configured in .env
      const { data: verifyData } = await api.post('/payments/verify', {
        transactionId,
        gatewayOrderId: order.gatewayOrderId,
        gatewayPaymentId: `pay_demo_${Date.now()}`,
        signature: 'test_mode_verified',
      });
      setCheckoutMsg(`${verifyData.message || 'Plan activated!'} (Test Sandbox Mode)`);
      await refreshUser();
      await loadAll();
      setCheckoutLoading(false);
    } catch (err) {
      setCheckoutMsg(err.response?.data?.message || 'Payment checkout failed.');
      setCheckoutLoading(false);
    }
  };

  const history = dashboard?.history || [];
  const filteredHistory = history.filter((item) => {
    if (modeFilter !== 'all' && item.mode !== modeFilter) return false;
    if (statusFilter !== 'all' && item.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const label = item.mode === 'resume' ? item.resume?.fileName || 'resume' : item.domain?.title || 'domain';
      return label.toLowerCase().includes(q) || item.config?.difficulty?.toLowerCase().includes(q);
    }
    return true;
  });

  const kpis = dashboard?.kpis || {
    totalInterviews: 0,
    averageScore: 0,
    strongestDomain: 'N/A',
    remainingCredits: 0,
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="mx-auto max-w-7xl px-4 py-12">
          <div className="h-32 animate-pulse rounded-2xl bg-slate-200" />
          <div className="mt-6 grid gap-4 sm:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const user = dashboard?.user;

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        {/* Header & Primary Action */}
        <div className="flex flex-col justify-between gap-4 rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 text-white shadow-lg sm:flex-row sm:items-center sm:p-8">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-medium text-indigo-200">
              <Sparkles className="h-3.5 w-3.5" />
              Welcome back, {user?.name}
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              Your Interview Readiness Hub
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Practice with your resume or target domain, track progress, and review detailed rubric evaluations.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => {
                setModalMode('domain');
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-indigo-400"
            >
              <Play className="h-4 w-4 fill-current" />
              Start New Interview
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: 'Total Interviews',
              value: kpis.totalInterviews,
              icon: BarChart2,
              accent: 'bg-indigo-50 text-indigo-600',
            },
            {
              label: 'Average Score',
              value: `${kpis.averageScore}%`,
              icon: Award,
              accent: 'bg-emerald-50 text-emerald-600',
            },
            {
              label: 'Strongest Domain',
              value: kpis.strongestDomain,
              icon: Briefcase,
              accent: 'bg-violet-50 text-violet-600',
            },
            {
              label: 'Remaining Credits',
              value: kpis.remainingCredits,
              icon: Coins,
              accent: 'bg-amber-50 text-amber-600',
            },
          ].map((card) => (
            <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {card.label}
                </span>
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.accent}`}>
                  <card.icon className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 truncate text-2xl font-extrabold text-slate-900">{card.value}</div>
            </div>
          ))}
        </div>

        {/* Progress Charts */}
        <div className="mt-8">
          <ProgressCharts
            scoreHistory={dashboard?.scoreHistory || []}
            avgRubric={dashboard?.avgRubric || {}}
            weakTopics={dashboard?.recurringWeakTopics || []}
          />
        </div>

        {/* Resume Manager */}
        <div className="mt-8">
          <ResumeManager
            resumes={resumes}
            activeResumeId={user?.activeResumeId?._id || user?.activeResumeId}
            onUpdated={loadAll}
          />
        </div>

        {/* Interview History Table */}
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-base font-bold text-slate-900">Interview History</h3>
              <p className="text-xs text-slate-500">Filter past sessions and inspect post-interview reports</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search domain/resume..."
                  className="rounded-xl border border-slate-200 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-indigo-600"
                />
              </div>
              <select
                value={modeFilter}
                onChange={(e) => setModeFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
              >
                <option value="all">All Modes</option>
                <option value="domain">Domain-Based</option>
                <option value="resume">Resume-Based</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
              >
                <option value="all">All Statuses</option>
                <option value="completed">Completed</option>
                <option value="setup">Pending Setup</option>
                <option value="in_progress">In Progress</option>
              </select>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto">
            {filteredHistory.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500">
                No matching interview sessions found. Click &ldquo;Start New Interview&rdquo; to begin.
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                    <th className="pb-3 font-semibold">Mode / Target</th>
                    <th className="pb-3 font-semibold">Config</th>
                    <th className="pb-3 font-semibold">Status</th>
                    <th className="pb-3 font-semibold">Score</th>
                    <th className="pb-3 font-semibold">Date</th>
                    <th className="pb-3 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredHistory.map((item) => (
                    <tr key={item._id} className="hover:bg-slate-50/80">
                      <td className="py-3.5 pr-4">
                        <div className="font-semibold text-slate-900">
                          {item.mode === 'resume'
                            ? item.resume?.fileName || 'Resume Interview'
                            : item.domain?.title || 'Domain Interview'}
                        </div>
                        <div className="text-xs capitalize text-slate-500">{item.mode} mode</div>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-slate-600">
                        {item.config?.durationMinutes}m • {item.config?.difficulty} •{' '}
                        {item.config?.language === 'hi-IN' ? 'Hindi' : 'English'}
                      </td>
                      <td className="py-3.5 pr-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            item.status === 'completed'
                              ? 'bg-emerald-100 text-emerald-700'
                              : item.status === 'setup'
                              ? 'bg-slate-100 text-slate-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {item.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-3.5 pr-4 font-bold text-slate-900">
                        {item.overallScore !== null ? `${item.overallScore}/100` : '—'}
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-slate-500">
                        {new Date(item.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 text-right">
                        {item.hasReport ? (
                          <Link
                            to={`/interview/${item._id}/report`}
                            className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                          >
                            View Report <ExternalLink className="h-3 w-3" />
                          </Link>
                        ) : (
                          <Link
                            to={`/interview/${item._id}/setup`}
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                          >
                            Continue
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Subscription & Billing */}
        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 text-base font-bold text-slate-900">
              <CreditCard className="h-4 w-4 text-indigo-600" />
              Active Subscription
            </div>
            <div className="mt-4 rounded-xl bg-slate-50 p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Current Plan
              </div>
              <div className="mt-1 text-lg font-bold text-slate-900">
                {user?.subscription?.planId?.name || 'Free Trial'}
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
                <span>Credits remaining:</span>
                <span className="font-bold text-indigo-600">
                  {user?.subscription?.interviewsRemaining ?? 0}
                </span>
              </div>
              {user?.subscription?.expiresAt && (
                <div className="mt-1 flex items-center justify-between text-xs text-slate-600">
                  <span>Expires:</span>
                  <span>{new Date(user.subscription.expiresAt).toLocaleDateString()}</span>
                </div>
              )}
            </div>

            {transactions.length > 0 && (
              <div className="mt-5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Recent Transactions
                </h4>
                <div className="mt-2 space-y-2">
                  {transactions.slice(0, 4).map((tx) => (
                    <div
                      key={tx._id}
                      className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-slate-800">{tx.planId?.name || 'Plan'}</div>
                        <div className="text-[11px] text-slate-500">
                          {new Date(tx.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-slate-900">
                          {tx.currency} {tx.amount}
                        </div>
                        <span className="text-[11px] font-medium capitalize text-emerald-600">
                          {tx.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900">Upgrade Interview Credits</h3>
                <p className="text-xs text-slate-500">
                  Unlock longer 30 &amp; 45-minute deep-dive sessions (Test-mode checkout enabled)
                </p>
              </div>
              {checkoutMsg && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {checkoutMsg}
                </span>
              )}
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {plans
                .filter((p) => p.price > 0)
                .map((plan) => (
                  <div
                    key={plan._id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-slate-900">{plan.name}</h4>
                        <span className="rounded-lg bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-700">
                          {plan.currency} {plan.price}
                        </span>
                      </div>
                      <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                        <Clock className="h-3.5 w-3.5" />
                        {plan.interviewCredits} interviews • {plan.allowedDurations?.join('/')}m •{' '}
                        {plan.durationDays} days
                      </p>
                      <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
                        {(plan.features || []).slice(0, 3).map((f) => (
                          <li key={f} className="flex items-center gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      onClick={() => handlePurchasePlan(plan)}
                      disabled={checkoutLoading && checkoutPlan?._id === plan._id}
                      className="mt-4 w-full rounded-xl bg-slate-900 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
                    >
                      {checkoutLoading && checkoutPlan?._id === plan._id
                        ? 'Processing...'
                        : `Purchase ${plan.name}`}
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </main>

      <InterviewConfigModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        domains={domains}
        resumes={resumes}
        activeResumeId={user?.activeResumeId?._id || user?.activeResumeId}
        user={user}
        initialMode={modalMode}
      />
    </div>
  );
}
