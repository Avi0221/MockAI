import { useState, useEffect } from 'react';
import { Save, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';

export default function ContentEditor({ config, onRefresh }) {
  const [form, setForm] = useState({
    heroTitle: '',
    heroSubtitle: '',
    aboutText: '',
    resumePromptGuidelines: '',
    maxFollowUpsPerQuestion: 1,
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (config) {
      setForm({
        heroTitle: config.heroTitle || '',
        heroSubtitle: config.heroSubtitle || '',
        aboutText: config.aboutText || '',
        resumePromptGuidelines: config.resumePromptGuidelines || '',
        maxFollowUpsPerQuestion: config.maxFollowUpsPerQuestion ?? 1,
      });
    }
  }, [config]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await api.put('/admin/config', {
        ...form,
        maxFollowUpsPerQuestion: Number(form.maxFollowUpsPerQuestion),
      });
      setSaved(true);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Platform Settings &amp; Landing Page Content
          </h3>
          <p className="text-xs text-slate-500">
            Update landing copy and AI resume-interview follow-up depth dynamically.
          </p>
        </div>
        {saved && (
          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" /> Saved
          </span>
        )}
      </div>

      <div className="mt-5 space-y-4">
        <div>
          <label className="text-xs font-semibold text-slate-700">Hero Title</label>
          <input
            type="text"
            value={form.heroTitle}
            onChange={(e) => setForm({ ...form, heroTitle: e.target.value })}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-700">Hero Subtitle</label>
          <textarea
            rows={2}
            value={form.heroSubtitle}
            onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-700">About Section Copy</label>
          <textarea
            rows={3}
            value={form.aboutText}
            onChange={(e) => setForm({ ...form, aboutText: e.target.value })}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-700">
            Resume Interview AI Prompt Guidelines
          </label>
          <textarea
            rows={3}
            value={form.resumePromptGuidelines}
            onChange={(e) => setForm({ ...form, resumePromptGuidelines: e.target.value })}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-700">
            Max Follow-Up Questions per Core Question (0–3)
          </label>
          <input
            type="number"
            min={0}
            max={3}
            value={form.maxFollowUpsPerQuestion}
            onChange={(e) => setForm({ ...form, maxFollowUpsPerQuestion: e.target.value })}
            className="mt-1 w-32 rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
      >
        <Save className="h-4 w-4" />
        {saving ? 'Saving...' : 'Save Platform Configuration'}
      </button>
    </form>
  );
}
