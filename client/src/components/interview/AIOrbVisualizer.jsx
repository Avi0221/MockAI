import { useEffect, useRef } from 'react';
import { Bot, Volume2, Mic, Loader2 } from 'lucide-react';

/**
 * Compact circular animated AI waveform/orb (no large human avatar).
 * States: 'speaking' | 'listening' | 'processing'
 */
export default function AIOrbVisualizer({
  aiState = 'listening',
  currentQuestion = '',
  transcript = [],
  personality = 'Professional',
  language = 'en-US',
}) {
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [transcript]);

  const stateMeta = {
    speaking: {
      label: 'AI Speaking',
      badgeClass: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/30',
      ringClass: 'border-indigo-400 shadow-[0_0_45px_rgba(99,102,241,0.45)] scale-105',
      icon: Volume2,
    },
    listening: {
      label: 'Listening to You',
      badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30',
      ringClass: 'border-emerald-400 shadow-[0_0_40px_rgba(16,185,129,0.35)]',
      icon: Mic,
    },
    processing: {
      label: 'Thinking...',
      badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-400/30',
      ringClass: 'border-amber-400 shadow-[0_0_35px_rgba(245,158,11,0.3)]',
      icon: Loader2,
    },
  };

  const active = stateMeta[aiState] || stateMeta.listening;
  const StatusIcon = active.icon;

  return (
    <aside className="flex h-full min-w-[320px] w-[28%] flex-col justify-between border-r border-slate-800/80 bg-slate-950/90 p-5 text-slate-100">
      {/* Top Orb Card */}
      <div className="glass-dark rounded-2xl p-5">
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-300">
            <Bot className="h-4 w-4 text-indigo-400" />
            AI Interviewer
          </span>
          <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-400">
            {personality} • {language}
          </span>
        </div>

        {/* Compact Circular Animated Orb */}
        <div className="my-6 flex flex-col items-center">
          <div className="relative flex h-28 w-28 items-center justify-center">
            {aiState === 'processing' ? (
              <div className="absolute inset-0 animate-spin rounded-full border-2 border-dashed border-amber-400/70" />
            ) : (
              <div
                className={`absolute inset-0 rounded-full border-2 transition-all duration-500 ${
                  aiState === 'speaking'
                    ? 'animate-ping border-indigo-500/30'
                    : 'animate-pulse border-emerald-500/30'
                }`}
              />
            )}

            <div
              className={`relative flex h-24 w-24 items-center justify-center rounded-full border-2 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 transition-all duration-300 ${active.ringClass}`}
            >
              {aiState === 'speaking' ? (
                <div className="flex items-end gap-1 h-8">
                  {[0.5, 1, 0.7, 0.95, 0.6].map((h, i) => (
                    <span
                      key={i}
                      style={{
                        height: `${Math.round(h * 26)}px`,
                        animationDelay: `${i * 120}ms`,
                      }}
                      className="w-1.5 animate-pulse rounded-full bg-indigo-400"
                    />
                  ))}
                </div>
              ) : aiState === 'processing' ? (
                <Loader2 className="h-8 w-8 animate-spin text-amber-400" />
              ) : (
                <div className="flex items-center justify-center">
                  <span className="h-4 w-4 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_16px_#34d399]" />
                </div>
              )}
            </div>
          </div>

          <div
            className={`mt-3 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${active.badgeClass}`}
          >
            <StatusIcon className={`h-3.5 w-3.5 ${aiState === 'processing' ? 'animate-spin' : ''}`} />
            {active.label}
          </div>
        </div>

        {/* Live Question Caption */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-indigo-400">
            Current Question
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-100">
            {currentQuestion || 'Preparing your opening question...'}
          </p>
        </div>
      </div>

      {/* Scrollable Recent Transcript */}
      <div className="mt-4 flex min-h-0 flex-1 flex-col rounded-2xl border border-slate-800/80 bg-slate-900/40 p-4">
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Session Transcript
        </div>
        <div ref={scrollRef} className="dark-scrollbar flex-1 space-y-3 overflow-y-auto pr-1 text-xs">
          {transcript.length === 0 ? (
            <p className="text-slate-500">Conversation history will appear here...</p>
          ) : (
            transcript.map((entry, idx) => (
              <div
                key={idx}
                className={`rounded-xl p-2.5 ${
                  entry.sender === 'ai'
                    ? 'bg-slate-800/80 text-slate-200'
                    : 'ml-3 bg-indigo-600/20 text-indigo-100 border border-indigo-500/20'
                }`}
              >
                <div className="mb-0.5 flex items-center justify-between text-[10px] font-semibold uppercase text-slate-400">
                  <span>{entry.sender === 'ai' ? 'AI Interviewer' : 'You'}</span>
                  {entry.questionType === 'followup' && entry.sender === 'ai' && (
                    <span className="text-violet-400">Follow-up</span>
                  )}
                </div>
                <p className="leading-relaxed">{entry.text}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </aside>
  );
}
