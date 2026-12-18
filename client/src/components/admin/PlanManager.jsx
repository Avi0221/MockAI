import { useState } from 'react';
import { Plus, CheckCircle2, Pencil, Check, X } from 'lucide-react';
import api from '../../services/api';

export default function PlanManager({ plans = [], onRefresh }) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState(499);
  const [durationDays, setDurationDays] = useState(30);
  const [interviewCredits, setInterviewCredits] = useState(5);
  const [allowedDurations, setAllowedDurations] = useState('15,30');
  const [features, setFeatures] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '',
    price: 0,
    interviewCredits: 1,
    durationDays: 14,
    allowedDurations: '15',
  });

  const handleCreate = async (e) => {
    e.preventDefault();
    await api.post('/admin/plans', {
      name,
      price: Number(price),
      currency: 'INR',
      durationDays: Number(durationDays),
      interviewCredits: Number(interviewCredits),
      allowedDurations: allowedDurations
        .split(',')
        .map((n) => Number(n.trim()))
        .filter((n) => [15, 30, 45].includes(n)),
      features: features
        .split(',')
        .map((f) => f.trim())
        .filter(Boolean),
      isActive: true,
    });
    setName('');
    setFeatures('');
    await onRefresh();
  };

  const startEdit = (plan) => {
    setEditingId(plan._id);
    setEditForm({
      name: plan.name,
      price: plan.price,
      interviewCredits: plan.interviewCredits,
      durationDays: plan.durationDays,
      allowedDurations: (plan.allowedDurations || [15]).join(','),
    });
  };

  const handleSaveEdit = async (id) => {
    await api.put(`/admin/plans/${id}`, {
      name: editForm.name,
      price: Number(editForm.price),
      interviewCredits: Number(editForm.interviewCredits),
      durationDays: Number(editForm.durationDays),
      allowedDurations: editForm.allowedDurations
        .split(',')
        .map((n) => Number(n.trim()))
        .filter((n) => [15, 30, 45].includes(n)),
    });
    setEditingId(null);
    await onRefresh();
  };

  const handleToggleFreeTrial = async (plan) => {
    await api.put(`/admin/plans/${plan._id}`, { isDefaultFreeTrial: true, isActive: true });
    await onRefresh();
  };

  const handleToggleActive = async (plan) => {
    await api.put(`/admin/plans/${plan._id}`, { isActive: !plan.isActive });
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-base font-bold text-slate-900">Create Subscription Plan</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-5">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Plan Name"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
          />
          <input
            type="number"
            min={0}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Price (INR)"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="number"
            min={1}
            value={interviewCredits}
            onChange={(e) => setInterviewCredits(e.target.value)}
            placeholder="Credits"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="number"
            min={1}
            value={durationDays}
            onChange={(e) => setDurationDays(e.target.value)}
            placeholder="Days"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <input
            type="text"
            value={allowedDurations}
            onChange={(e) => setAllowedDurations(e.target.value)}
            placeholder="Allowed durations (e.g. 15,30,45)"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={features}
            onChange={(e) => setFeatures(e.target.value)}
            placeholder="Features (comma-separated)"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add Plan
        </button>
      </form>

      <div className="grid gap-4 md:grid-cols-3">
        {plans.map((plan) => {
          const isEditing = editingId === plan._id;
          return (
            <div key={plan._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              {isEditing ? (
                <div className="space-y-2.5 text-xs">
                  <input
                    type="text"
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-semibold"
                    placeholder="Plan Name"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="number"
                      min={0}
                      value={editForm.price}
                      onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                      className="rounded-lg border border-slate-300 px-2 py-1"
                      title="Price"
                    />
                    <input
                      type="number"
                      min={1}
                      value={editForm.interviewCredits}
                      onChange={(e) => setEditForm({ ...editForm, interviewCredits: e.target.value })}
                      className="rounded-lg border border-slate-300 px-2 py-1"
                      title="Credits"
                    />
                    <input
                      type="number"
                      min={1}
                      value={editForm.durationDays}
                      onChange={(e) => setEditForm({ ...editForm, durationDays: e.target.value })}
                      className="rounded-lg border border-slate-300 px-2 py-1"
                      title="Duration Days"
                    />
                  </div>
                  <input
                    type="text"
                    value={editForm.allowedDurations}
                    onChange={(e) => setEditForm({ ...editForm, allowedDurations: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1"
                    placeholder="Durations: 15,30,45"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleSaveEdit(plan._id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 font-semibold text-white"
                    >
                      <Check className="h-3.5 w-3.5" /> Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-600"
                    >
                      <X className="h-3.5 w-3.5" /> Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-slate-900">{plan.name}</h4>
                    {plan.isDefaultFreeTrial && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" /> Default Free Trial
                      </span>
                    )}
                  </div>
                  <div className="mt-2 text-2xl font-extrabold text-slate-900">
                    {plan.currency} {plan.price}
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {plan.interviewCredits} credits • {plan.durationDays} days •{' '}
                    {plan.allowedDurations?.join('/')}m
                  </p>
                </>
              )}
              <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                {!isEditing && (
                  <button
                    onClick={() => startEdit(plan)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                )}
                {!plan.isDefaultFreeTrial && (
                  <button
                    onClick={() => handleToggleFreeTrial(plan)}
                    className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    Set Free Trial
                  </button>
                )}
                <button
                  onClick={() => handleToggleActive(plan)}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {plan.isActive ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
