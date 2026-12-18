import { useState, useEffect } from 'react';
import { Laptop, MonitorX, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

const checkDesktopCompatibility = () => {
  if (typeof window === 'undefined') return { ok: true, reason: '' };
  const wideEnough = window.innerWidth >= 1024;
  const hasDisplayMedia =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices) &&
    typeof navigator.mediaDevices.getDisplayMedia === 'function';

  if (!wideEnough) {
    return {
      ok: false,
      reason: `Current viewport width is ${window.innerWidth}px. A minimum width of 1024px (Laptop or Desktop screen) is required for live proctored interviews.`,
    };
  }
  if (!hasDisplayMedia) {
    return {
      ok: false,
      reason:
        'Your current browser does not support screen sharing (getDisplayMedia). Please switch to a modern Desktop/Laptop browser such as Chrome, Edge, or Firefox.',
    };
  }
  return { ok: true, reason: '' };
};

export default function DesktopOnlyGuard({ children }) {
  const [compat, setCompat] = useState(checkDesktopCompatibility);

  useEffect(() => {
    const handleResize = () => setCompat(checkDesktopCompatibility());
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  if (!compat.ok) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-12 text-slate-100">
        <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center shadow-2xl">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
            <MonitorX className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Laptop or Desktop Browser Required
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">{compat.reason}</p>
          <div className="mt-6 rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-left text-xs text-slate-400">
            <div className="flex items-center gap-2 font-semibold text-slate-200">
              <Laptop className="h-4 w-4 text-indigo-400" />
              Why is Desktop required?
            </div>
            <p className="mt-1.5">
              Our Pre-Interview Technical Check and Live AI Interview Room require simultaneous webcam, microphone, and screen-sharing capabilities only available on desktop/laptop browsers.
            </p>
          </div>
          <Link
            to="/dashboard"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            <ArrowLeft className="h-4 w-4" />
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return children;
}
