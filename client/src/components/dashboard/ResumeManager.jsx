import { useState, useRef } from 'react';
import { Upload, FileText, CheckCircle2, Trash2, AlertCircle, Sparkles } from 'lucide-react';
import api from '../../services/api';

export default function ResumeManager({ resumes = [], activeResumeId, onUpdated }) {
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');

    if (file.size > 5 * 1024 * 1024) {
      setError('File size exceeds 5MB limit.');
      return;
    }

    const formData = new FormData();
    formData.append('resume', file);

    setUploading(true);
    try {
      await api.post('/resumes/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await onUpdated?.();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload and parse resume.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleActivate = async (id) => {
    try {
      await api.patch(`/resumes/${id}/activate`);
      await onUpdated?.();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to switch active resume.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/resumes/${id}`);
      await onUpdated?.();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete resume.');
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-base font-bold text-slate-900">Resume Manager</h3>
          <p className="text-xs text-slate-500">
            Upload PDF or DOCX (max 5MB). AI extracts skills &amp; projects for personalized questions.
          </p>
        </div>

        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
          >
            <Upload className="h-4 w-4" />
            {uploading ? 'Parsing Resume...' : 'Upload Resume'}
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {resumes.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center">
          <FileText className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 text-sm font-medium text-slate-700">No resumes uploaded yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Upload a PDF or DOCX resume to unlock Resume-Based mock interviews.
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {resumes.map((res) => {
            const isActive = activeResumeId === res._id;
            const isExpanded = expandedId === res._id;
            const skills = res.parsedProfile?.skills || [];
            const projects = res.parsedProfile?.projects || [];

            return (
              <div
                key={res._id}
                className={`rounded-xl border p-4 transition ${
                  isActive ? 'border-indigo-300 bg-indigo-50/30' : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">{res.fileName}</span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] uppercase text-slate-600">
                          {res.fileType}
                        </span>
                        {isActive && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" /> Active
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {skills.length} skills • {projects.length} projects extracted • Uploaded{' '}
                        {new Date(res.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => setExpandedId(isExpanded ? null : res._id)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {isExpanded ? 'Hide Parsed' : 'Inspect Parsed'}
                    </button>
                    {!isActive && (
                      <button
                        onClick={() => handleActivate(res._id)}
                        className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        Set Active
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(res._id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete resume"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-4 space-y-3 border-t border-slate-200/80 pt-3 text-xs">
                    <div>
                      <span className="flex items-center gap-1 font-semibold text-slate-700">
                        <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                        Extracted Skills
                      </span>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {skills.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-md bg-white px-2 py-0.5 font-medium text-slate-700 ring-1 ring-slate-200"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>

                    {projects.length > 0 && (
                      <div>
                        <span className="font-semibold text-slate-700">Extracted Projects</span>
                        <div className="mt-1.5 space-y-2">
                          {projects.map((p, idx) => (
                            <div key={idx} className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200">
                              <div className="font-semibold text-slate-800">{p.title}</div>
                              <p className="mt-0.5 text-slate-600">{p.summary}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
