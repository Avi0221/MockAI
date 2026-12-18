import { useState } from 'react';
import { Plus, Power, Pencil, Check, X } from 'lucide-react';
import api from '../../services/api';

export default function DomainCrud({ domains = [], onRefresh }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      await api.post('/admin/domains', { title, description });
      setTitle('');
      setDescription('');
      await onRefresh();
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (id) => {
    await api.patch(`/admin/domains/${id}/toggle`);
    await onRefresh();
  };

  const startEdit = (domain) => {
    setEditingId(domain._id);
    setEditTitle(domain.title);
    setEditDescription(domain.description || '');
  };

  const handleSaveEdit = async (id) => {
    if (!editTitle.trim()) return;
    await api.put(`/admin/domains/${id}`, {
      title: editTitle.trim(),
      description: editDescription,
    });
    setEditingId(null);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-base font-bold text-slate-900">Create Job Domain</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Domain title (e.g. Frontend React)"
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-indigo-600"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description..."
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-indigo-600 sm:col-span-2"
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          {submitting ? 'Adding...' : 'Add Domain'}
        </button>
      </form>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {domains.map((domain) => {
          const isEditing = editingId === domain._id;
          return (
            <div key={domain._id} className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              {isEditing ? (
                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold"
                  />
                  <textarea
                    rows={2}
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleSaveEdit(domain._id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white"
                    >
                      <Check className="h-3.5 w-3.5" /> Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600"
                    >
                      <X className="h-3.5 w-3.5" /> Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-slate-900">{domain.title}</h4>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        domain.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {domain.isActive ? 'Active' : 'Disabled'}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-600">{domain.description || 'No description'}</p>
                </div>
              )}
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                <span className="font-medium text-slate-500">{domain.questionCount || 0} questions</span>
                <div className="flex items-center gap-1.5">
                  {!isEditing && (
                    <button
                      onClick={() => startEdit(domain)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil className="h-3 w-3" /> Edit
                    </button>
                  )}
                  <button
                    onClick={() => handleToggle(domain._id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Power className="h-3.5 w-3.5" />
                    {domain.isActive ? 'Disable' : 'Enable'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
