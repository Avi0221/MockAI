import { CheckCircle2, Circle, Loader2, AlertCircle } from 'lucide-react';

export default function TechCheckSteps({ steps }) {
  return (
    <div className="space-y-3">
      {steps.map((step, idx) => {
        const isDone = step.status === 'passed';
        const isLoading = step.status === 'checking';
        const isFailed = step.status === 'failed';

        return (
          <div
            key={step.id}
            className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm transition ${
              isDone
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                : isFailed
                ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                : 'border-slate-800 bg-slate-900/60 text-slate-300'
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-slate-400">0{idx + 1}</span>
              <span className="font-medium">{step.label}</span>
            </div>
            <div>
              {isDone && <CheckCircle2 className="h-5 w-5 text-emerald-400" />}
              {isLoading && <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />}
              {isFailed && <AlertCircle className="h-5 w-5 text-rose-400" />}
              {step.status === 'pending' && <Circle className="h-5 w-5 text-slate-600" />}
            </div>
          </div>
        );
      })}
    </div>
  );
}
