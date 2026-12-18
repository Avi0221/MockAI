import { useEffect, useRef } from 'react';
import {
  Video,
  Mic,
  MicOff,
  Monitor,
  Clock,
  Volume2,
  SkipForward,
  Send,
  PhoneOff,
  Keyboard,
} from 'lucide-react';

const formatTime = (totalSeconds) => {
  const mins = Math.floor(Math.max(0, totalSeconds) / 60);
  const secs = Math.max(0, totalSeconds) % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export default function StudentVideoPane({
  cameraStream,
  micActive,
  screenActive,
  remainingSeconds,
  isListening,
  speechSupported,
  combinedTranscript,
  textFallbackMode,
  setTextFallbackMode,
  manualText,
  setManualText,
  aiState,
  onToggleListening,
  onSubmitAnswer,
  onRepeatQuestion,
  onSkipQuestion,
  onRequestEnd,
}) {
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current && cameraStream) {
      videoRef.current.srcObject = cameraStream;
    }
  }, [cameraStream]);

  const busy = aiState === 'processing';
  const answerDraft = textFallbackMode ? manualText : combinedTranscript;

  return (
    <section className="flex h-full w-[72%] flex-1 flex-col justify-between bg-slate-950 p-5 text-slate-100">
      {/* Top HUD Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/20 px-3 py-1 text-xs font-semibold text-rose-300">
            <span className="h-2 w-2 animate-pulse rounded-full bg-rose-400" />
            LIVE SESSION
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/80 px-3 py-1 text-xs font-medium text-emerald-300">
            <Video className="h-3.5 w-3.5" /> Cam On
          </span>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/80 px-3 py-1 text-xs font-medium ${
              micActive ? 'text-emerald-300' : 'text-rose-300'
            }`}
          >
            {micActive ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
            {isListening ? 'Listening' : 'Mic Ready'}
          </span>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
              screenActive
                ? 'border-indigo-500/30 bg-indigo-500/15 text-indigo-300'
                : 'border-rose-500/40 bg-rose-500/20 text-rose-300'
            }`}
          >
            <Monitor className="h-3.5 w-3.5" />
            {screenActive ? 'Screen Share Active' : 'Screen Share Off'}
          </span>
        </div>

        {/* Countdown Timer */}
        <div
          className={`inline-flex items-center gap-2 rounded-xl border px-4 py-1.5 font-mono text-base font-bold ${
            remainingSeconds <= 60
              ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
              : 'border-slate-700 bg-slate-950 text-white'
          }`}
        >
          <Clock className="h-4 w-4 text-indigo-400" />
          {formatTime(remainingSeconds)}
        </div>
      </div>

      {/* Prominent Student Webcam Preview */}
      <div className="relative my-4 min-h-0 flex-1 overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 shadow-2xl">
        {cameraStream ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="h-full w-full -scale-x-100 object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-slate-400">
            Camera stream unavailable
          </div>
        )}

        {/* Live Voice Caption Overlay */}
        {!textFallbackMode && (combinedTranscript || isListening) && (
          <div className="absolute bottom-4 left-4 right-4 rounded-2xl border border-slate-700/80 bg-slate-950/85 p-3.5 backdrop-blur-md">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
              <span>Live Voice Transcript</span>
              {isListening && <span className="animate-pulse">Recording voice...</span>}
            </div>
            <p className="mt-1 max-h-20 overflow-y-auto text-sm text-slate-100">
              {combinedTranscript || 'Speak clearly into your microphone...'}
            </p>
          </div>
        )}
      </div>

      {/* Answer Input & Controls Bar */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
        {textFallbackMode && (
          <div className="mb-3">
            <textarea
              rows={3}
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              placeholder="Type your answer here..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500"
            />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Left Input Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            {speechSupported && !textFallbackMode && (
              <button
                type="button"
                disabled={busy}
                onClick={onToggleListening}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                  isListening
                    ? 'bg-rose-600 text-white hover:bg-rose-500'
                    : 'bg-emerald-600 text-white hover:bg-emerald-500'
                } disabled:opacity-50`}
              >
                {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                {isListening ? 'Pause Mic' : 'Start Voice Answer'}
              </button>
            )}

            <button
              type="button"
              onClick={() => setTextFallbackMode((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
            >
              <Keyboard className="h-4 w-4" />
              {textFallbackMode ? 'Use Voice Input' : 'Text Fallback'}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={onRepeatQuestion}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-50"
            >
              <Volume2 className="h-4 w-4" />
              Repeat Question
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={onSkipQuestion}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-xs font-semibold text-amber-300 hover:bg-slate-700 disabled:opacity-50"
            >
              <SkipForward className="h-4 w-4" />
              Skip
            </button>
          </div>

          {/* Right Submit & End Controls */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={busy || !answerDraft.trim()}
              onClick={() => onSubmitAnswer(answerDraft)}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {busy ? 'Evaluating...' : 'Submit Answer'}
            </button>

            <button
              type="button"
              onClick={onRequestEnd}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/25"
            >
              <PhoneOff className="h-4 w-4" />
              End Interview
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
