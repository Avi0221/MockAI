import { ShieldAlert, Monitor, RefreshCw } from 'lucide-react';

export default function PauseModal({ open, reason, onRestorePermissions, restoring }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 p-6 backdrop-blur-md">
      <div className="w-full max-w-lg rounded-3xl border border-amber-500/40 bg-slate-900 p-8 text-center text-slate-100 shadow-2xl">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <h2 className="mt-5 text-2xl font-bold text-white">Interview Session Paused</h2>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
          {reason ||
            'Screen sharing or camera/microphone permissions stopped mid-interview. Your countdown timer is paused.'}
        </p>

        <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950/80 p-4 text-left text-xs text-slate-400">
          <div className="flex items-center gap-2 font-semibold text-slate-200">
            <Monitor className="h-4 w-4 text-indigo-400" />
            Privacy Safeguard
          </div>
          <p className="mt-1">
            Re-share your screen and verify camera/microphone access to resume right where you left off. No video or audio files are ever recorded or uploaded.
          </p>
        </div>

        <button
          onClick={onRestorePermissions}
          disabled={restoring}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${restoring ? 'animate-spin' : ''}`} />
          {restoring ? 'Restoring Streams...' : 'Re-share Screen & Resume Interview'}
        </button>
      </div>
    </div>
  );
}
