import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  BarChart3,
  CreditCard,
  Award,
  Layers,
  HelpCircle,
  Settings,
  Search,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import Navbar from '../components/common/Navbar';
import DomainCrud from '../components/admin/DomainCrud';
import QuestionBankManager from '../components/admin/QuestionBankManager';
import PlanManager from '../components/admin/PlanManager';
import ContentEditor from '../components/admin/ContentEditor';
import api from '../services/api';

const TABS = [
  { id: 'overview', label: 'Analytics Overview', icon: BarChart3 },
  { id: 'domains', label: 'Domains', icon: Layers },
  { id: 'questions', label: 'Question Bank', icon: HelpCircle },
  { id: 'plans', label: 'Plans & Pricing', icon: CreditCard },
  { id: 'users', label: 'Users & Reports', icon: Users },
  { id: 'settings', label: 'Resume & Content', icon: Settings },
];

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [analytics, setAnalytics] = useState(null);
  const [domains, setDomains] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [plans, setPlans] = useState([]);
  const [config, setConfig] = useState(null);
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadAdminData = useCallback(async () => {
    try {
      const [anaRes, domRes, qRes, pRes, cfgRes, uRes, repRes] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/admin/domains'),
        api.get('/admin/questions'),
        api.get('/admin/plans'),
        api.get('/admin/config'),
        api.get('/admin/users'),
        api.get('/admin/reports'),
      ]);

      setAnalytics(anaRes.data);
      setDomains(domRes.data.domains || []);
      setQuestions(qRes.data.questions || []);
      setPlans(pRes.data.plans || []);
      setConfig(cfgRes.data.config);
      setUsers(uRes.data.users || []);
      setReports(repRes.data.reports || []);
    } catch (err) {
      console.error('Admin load error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleToggleUserActive = async (u) => {
    await api.patch(`/admin/users/${u._id}`, { isActive: !u.isActive });
    await loadAdminData();
  };

  const handleGrantCredit = async (u, delta) => {
    const nextCredits = Math.max(0, (u.subscription?.interviewsRemaining || 0) + delta);
    await api.patch(`/admin/users/${u._id}`, { interviewsRemaining: nextCredits });
    await loadAdminData();
  };

  const filteredUsers = userSearch.trim()
    ? users.filter(
        (u) =>
          u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
          u.email.toLowerCase().includes(userSearch.toLowerCase())
      )
    : users;

  const totalRevenue = (analytics?.revenue || [])
    .map((r) => `${r.currency} ${r.totalRevenue}`)
    .join(' • ') || 'INR 0';

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
              <ShieldCheck className="h-3.5 w-3.5 text-indigo-400" />
              Platform Administration
            </div>
            <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
              MockAI Admin Control Center
            </h1>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                activeTab === tab.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="mt-8 h-64 animate-pulse rounded-2xl bg-slate-200" />
        ) : (
          <div className="mt-8">
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    { label: 'Total Students', value: analytics?.totalStudents || 0, icon: Users },
                    { label: 'Total Interviews', value: analytics?.totalInterviews || 0, icon: BarChart3 },
                    { label: 'Active Subscriptions', value: analytics?.activeSubscriptions || 0, icon: CreditCard },
                    { label: 'Platform Avg Score', value: `${analytics?.averageScore || 0}%`, icon: Award },
                  ].map((item) => (
                    <div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <span>{item.label}</span>
                        <item.icon className="h-4 w-4 text-indigo-600" />
                      </div>
                      <div className="mt-3 text-2xl font-extrabold text-slate-900">{item.value}</div>
                    </div>
                  ))}
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h3 className="text-base font-bold text-slate-900">Revenue Summary</h3>
                    <div className="mt-4 text-3xl font-extrabold text-emerald-600">{totalRevenue}</div>
                    <p className="mt-1 text-xs text-slate-500">
                      Aggregated across all verified paid subscription orders.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h3 className="text-base font-bold text-slate-900">Average Score by Domain / Mode</h3>
                    <div className="mt-4 space-y-2.5">
                      {(analytics?.domainAverages || []).length === 0 ? (
                        <p className="text-xs text-slate-400">No completed evaluations yet.</p>
                      ) : (
                        analytics.domainAverages.map((row) => (
                          <div key={row.domain} className="flex items-center justify-between text-sm">
                            <span className="font-medium text-slate-700">
                              {row.domain} ({row.interviews})
                            </span>
                            <span className="font-bold text-indigo-600">{row.avgScore}/100</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'domains' && <DomainCrud domains={domains} onRefresh={loadAdminData} />}

            {activeTab === 'questions' && (
              <QuestionBankManager
                domains={domains}
                questions={questions}
                onRefresh={loadAdminData}
              />
            )}

            {activeTab === 'plans' && <PlanManager plans={plans} onRefresh={loadAdminData} />}

            {activeTab === 'users' && (
              <div className="space-y-8">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-base font-bold text-slate-900">Users ({filteredUsers.length})</h3>
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                      <input
                        type="text"
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        placeholder="Search name or email..."
                        className="rounded-xl border border-slate-200 py-1.5 pl-8 pr-3 text-xs"
                      />
                    </div>
                  </div>

                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                          <th className="pb-2.5">User</th>
                          <th className="pb-2.5">Role</th>
                          <th className="pb-2.5">Plan &amp; Credits</th>
                          <th className="pb-2.5">Status</th>
                          <th className="pb-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredUsers.map((u) => (
                          <tr key={u._id}>
                            <td className="py-3 pr-3">
                              <div className="font-semibold text-slate-900">{u.name}</div>
                              <div className="text-xs text-slate-500">{u.email}</div>
                            </td>
                            <td className="py-3 pr-3 capitalize text-slate-600">{u.role}</td>
                            <td className="py-3 pr-3">
                              <span className="font-medium text-slate-800">
                                {u.subscription?.planId?.name || u.subscription?.status}
                              </span>
                              <span className="ml-2 rounded bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-700">
                                {u.subscription?.interviewsRemaining ?? 0} credits
                              </span>
                            </td>
                            <td className="py-3 pr-3">
                              <span
                                className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                                  u.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                                }`}
                              >
                                {u.isActive ? 'Active' : 'Disabled'}
                              </span>
                            </td>
                            <td className="py-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  onClick={() => handleGrantCredit(u, 1)}
                                  className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                  +1 Credit
                                </button>
                                <button
                                  onClick={() => handleToggleUserActive(u)}
                                  className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                  {u.isActive ? 'Disable' : 'Enable'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h3 className="text-base font-bold text-slate-900">Student Evaluation Reports</h3>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                          <th className="pb-2.5">Student</th>
                          <th className="pb-2.5">Mode / Domain</th>
                          <th className="pb-2.5">Score</th>
                          <th className="pb-2.5">Date</th>
                          <th className="pb-2.5 text-right">Inspect</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {reports.map((rep) => (
                          <tr key={rep._id}>
                            <td className="py-3 pr-3 font-medium text-slate-900">
                              {rep.studentId?.name || 'Student'}
                            </td>
                            <td className="py-3 pr-3 text-slate-600">
                              {rep.interviewId?.mode === 'resume'
                                ? 'Resume-Based'
                                : rep.interviewId?.domainId?.title || 'Domain'}
                            </td>
                            <td className="py-3 pr-3 font-bold text-indigo-600">{rep.overallScore}/100</td>
                            <td className="py-3 pr-3 text-xs text-slate-500">
                              {new Date(rep.createdAt).toLocaleDateString()}
                            </td>
                            <td className="py-3 text-right">
                              <Link
                                to={`/interview/${rep.interviewId?._id || rep.interviewId}/report`}
                                className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                              >
                                Report <ExternalLink className="h-3 w-3" />
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'settings' && <ContentEditor config={config} onRefresh={loadAdminData} />}
          </div>
        )}
      </main>
    </div>
  );
}
