import { Sparkles, Shield } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex flex-col items-center gap-1 sm:items-start">
          <div className="flex items-center gap-2 text-slate-700">
            <Sparkles className="h-4 w-4 text-indigo-600" />
            <span className="font-semibold">MockAI</span>
            <span>— Privacy-First AI Mock Interview Platform</span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <Shield className="h-3.5 w-3.5 text-emerald-600" />
            Zero video/audio recording storage
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 text-xs sm:text-sm">
          <Link to="/terms" className="hover:text-slate-900">
            Terms
          </Link>
          <Link to="/privacy" className="hover:text-slate-900">
            Privacy
          </Link>
          <Link to="/refund-policy" className="hover:text-slate-900">
            Refund Policy
          </Link>
          <Link to="/contact" className="hover:text-slate-900">
            Contact Us
          </Link>
          <Link to="/login" className="font-medium text-slate-700 hover:text-slate-900">
            Sign In
          </Link>
        </div>
      </div>
    </footer>
  );
}
