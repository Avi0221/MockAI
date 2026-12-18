import { useState } from 'react';
import { Plus, Trash2, Pencil, Check, X } from 'lucide-react';
import api from '../../services/api';

export default function QuestionBankManager({ domains = [], questions = [], onRefresh }) {
  const [domainId, setDomainId] = useState(domains[0]?._id || '');
  const [questionText, setQuestionText] = useState('');
  const [difficulty, setDifficulty] = useState('Intermediate');
  const [expectedKeyPoints, setExpectedKeyPoints] = useState('');
  const [filterDomain, setFilterDomain] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    questionText: '',
    difficulty: 'Intermediate',
    expectedKeyPoints: '',
  });

  const handleCreate = async (e) => {
    e.preventDefault();
    const targetDomain = domainId || domains[0]?._id;
    if (!targetDomain || !questionText.trim()) return;
    setSubmitting(true);
    try {
      await api.post('/admin/questions', {
        domainId: targetDomain,
        questionText: questionText.trim(),
        difficulty,
        expectedKeyPoints: expectedKeyPoints
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setQuestionText('');
      setExpectedKeyPoints('');
      await onRefresh();
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (q) => {
    setEditingId(q._id);
    setEditForm({
      questionText: q.questionText,
      difficulty: q.difficulty,
      expectedKeyPoints: (q.expectedKeyPoints || []).join(', '),
    });
  };

  const handleSaveEdit = async (id) => {
    if (!editForm.questionText.trim()) return;
    await api.put(`/admin/questions/${id}`, {
      questionText: editForm.questionText.trim(),
      difficulty: editForm.difficulty,
      expectedKeyPoints: editForm.expectedKeyPoints
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setEditingId(null);
    await onRefresh();
  };

  const handleDelete = async (id) => {
    await api.delete(`/admin/questions/${id}`);
    await onRefresh();
  };

  const visibleQuestions = filterDomain
    ? questions.filter((q) => (q.domainId?._id || q.domainId) === filterDomain)
    : questions;

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-base font-bold text-slate-900">Add Question to Bank</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <select
            value={domainId || domains[0]?._id || ''}
            onChange={(e) => setDomainId(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
          >
            {domains.map((d) => (
              <option key={d._id} value={d._id}>
                {d.title}
              </option>
            ))}
          </select>

          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
          >
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </div>

        <textarea
          required
          rows={2}
          value={questionText}
          onChange={(e) => setQuestionText(e.target.value)}
          placeholder="Enter interview question..."
          className="mt-3 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-indigo-600"
        />

        <input
          type="text"
          value={expectedKeyPoints}
          onChange={(e) => setExpectedKeyPoints(e.target.value)}
          placeholder="Expected key points (comma-separated)..."
          className="mt-3 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-indigo-600"
        />

        <button
          type="submit"
          disabled={submitting}
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          {submitting ? 'Saving...' : 'Add Question'}
        </button>
      </form>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-bold text-slate-900">
            Question Bank ({visibleQuestions.length})
          </h3>
          <select
            value={filterDomain}
            onChange={(e) => setFilterDomain(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium"
          >
            <option value="">All Domains</option>
            {domains.map((d) => (
              <option key={d._id} value={d._id}>
                {d.title}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 space-y-3">
          {visibleQuestions.map((q) => {
            const isEditing = editingId === q._id;
            return (
              <div
                key={q._id}
                className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 p-4"
              >
                {isEditing ? (
                  <div className="w-full space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                        {q.domainId?.title || 'Domain'}
                      </span>
                      <select
                        value={editForm.difficulty}
                        onChange={(e) => setEditForm({ ...editForm, difficulty: e.target.value })}
                        className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
                      >
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                      </select>
                    </div>
                    <textarea
                      rows={2}
                      value={editForm.questionText}
                      onChange={(e) => setEditForm({ ...editForm, questionText: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                    <input
                      type="text"
                      value={editForm.expectedKeyPoints}
                      onChange={(e) =>
                        setEditForm({ ...editForm, expectedKeyPoints: e.target.value })
                      }
                      placeholder="Expected key points (comma-separated)"
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(q._id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white"
                      >
                        <Check className="h-3.5 w-3.5" /> Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600"
                      >
                        <X className="h-3.5 w-3.5" /> Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-700">
                          {q.domainId?.title || 'Domain'}
                        </span>
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                          {q.difficulty}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm font-medium text-slate-900">{q.questionText}</p>
                      {q.expectedKeyPoints?.length > 0 && (
                        <p className="mt-1 text-xs text-slate-500">
                          Key Points: {q.expectedKeyPoints.join(' • ')}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        onClick={() => startEdit(q)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"
                        title="Edit question"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(q._id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete question"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
