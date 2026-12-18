import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DesktopOnlyGuard from '../components/common/DesktopOnlyGuard';
import AIOrbVisualizer from '../components/interview/AIOrbVisualizer';
import StudentVideoPane from '../components/interview/StudentVideoPane';
import PauseModal from '../components/interview/PauseModal';
import { useMediaStreams } from '../context/MediaStreamContext';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { useTextToSpeech } from '../hooks/useTextToSpeech';
import { useProctoring } from '../hooks/useProctoring';
import { getSocket } from '../services/socket';
import api from '../services/api';

export default function InterviewRoomPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const {
    cameraStream,
    micStream,
    screenStream,
    setCameraStream,
    setMicStream,
    setScreenStream,
    stopAllStreams,
    hasAllActiveMedia,
  } = useMediaStreams();

  const [interview, setInterview] = useState(null);
  const [transcript, setTranscript] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState('');
  const [remainingSeconds, setRemainingSeconds] = useState(900);
  const [aiState, setAiState] = useState('processing'); // 'speaking' | 'listening' | 'processing'
  const [isPaused, setIsPaused] = useState(false);
  const [pauseReason, setPauseReason] = useState('');
  const [restoring, setRestoring] = useState(false);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [endingSession, setEndingSession] = useState(false);

  const [textFallbackMode, setTextFallbackMode] = useState(false);
  const [manualText, setManualText] = useState('');

  const language = interview?.config?.language || 'en-US';
  const speech = useSpeechRecognition(language);
  const tts = useTextToSpeech(language);

  const endingRef = useRef(false);
  const initializedRef = useRef(false);
  const socketRef = useRef(null);

  // Redirect back to setup if user lacks active media streams on initial load
  useEffect(() => {
    if (!hasAllActiveMedia && !initializedRef.current) {
      navigate(`/interview/${id}/setup`, { replace: true });
    }
  }, [hasAllActiveMedia, id, navigate]);

  const speakAndListen = useCallback(
    (questionText) => {
      if (!questionText) return;
      speech.stopListening();
      setAiState('speaking');
      tts.speak(questionText, () => {
        setAiState('listening');
        if (speech.isSupported && !textFallbackMode) {
          speech.startListening();
        }
      });
    },
    [speech, tts, textFallbackMode]
  );

  // Start / resume interview session once
  useEffect(() => {
    if (!hasAllActiveMedia || initializedRef.current) return;
    initializedRef.current = true;

    const socket = getSocket();
    socketRef.current = socket;
    socket.emit('interview:join', { interviewId: id });

    api
      .post(`/interviews/${id}/start`)
      .then(({ data }) => {
        const sess = data.interview;
        setInterview(sess);
        setTranscript(sess.transcript || []);
        setRemainingSeconds(sess.remainingSeconds ?? sess.config.durationMinutes * 60);

        const lastAi = [...(sess.transcript || [])].reverse().find((t) => t.sender === 'ai');
        const qText = data.currentQuestion || lastAi?.text || '';
        setCurrentQuestion(qText);
        if (!speech.isSupported) setTextFallbackMode(true);
        speakAndListen(qText);
      })
      .catch((err) => {
        console.error('Failed to start interview:', err);
        navigate('/dashboard');
      });

    return () => {
      tts.stop();
      speech.stopListening();
    };
  }, [hasAllActiveMedia, id, navigate]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleCompleteInterview = useCallback(
    async (reason = 'user_ended') => {
      if (endingRef.current) return;
      endingRef.current = true;
      setEndingSession(true);
      tts.stop();
      speech.stopListening();

      try {
        await api.post(`/interviews/${id}/end`, {
          remainingSeconds,
          reason,
        });
      } catch (err) {
        console.error('End interview error:', err);
      } finally {
        stopAllStreams();
        navigate(`/interview/${id}/report`, { replace: true });
      }
    },
    [id, navigate, remainingSeconds, speech, stopAllStreams, tts]
  );

  // Countdown timer + Socket heartbeat
  useEffect(() => {
    if (!interview || isPaused || endingSession) return undefined;

    const timer = setInterval(() => {
      setRemainingSeconds((prev) => {
        const next = prev - 1;
        if (next > 0 && next % 10 === 0 && socketRef.current) {
          socketRef.current.emit('interview:heartbeat', {
            interviewId: id,
            remainingSeconds: next,
          });
        }
        if (next <= 0) {
          clearInterval(timer);
          handleCompleteInterview('timer_expired');
          return 0;
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [interview, isPaused, endingSession, id, handleCompleteInterview]);

  // Proctoring & Auto-Pause
  const handleProctoringEvent = useCallback(
    async (eventType, details) => {
      if (endingRef.current) return;
      try {
        await api.post(`/interviews/${id}/monitoring`, {
          eventType,
          details,
          remainingSeconds,
        });
        socketRef.current?.emit('interview:monitoring', { interviewId: id, eventType });
      } catch {
        // ignore background telemetry failures
      }
    },
    [id, remainingSeconds]
  );

  const handleStreamInterrupted = useCallback(
    async (_eventType, message) => {
      if (endingRef.current || isPaused) return;
      tts.stop();
      speech.stopListening();
      setIsPaused(true);
      setPauseReason(message);
      try {
        await api.post(`/interviews/${id}/pause`, { remainingSeconds });
      } catch {
        // ignore
      }
    },
    [id, isPaused, remainingSeconds, speech, tts]
  );

  useProctoring({
    enabled: Boolean(interview) && !isPaused && !endingSession,
    screenStream,
    cameraStream,
    micStream,
    onEvent: handleProctoringEvent,
    onStreamInterrupted: handleStreamInterrupted,
  });

  const handleRestorePermissions = async () => {
    setRestoring(true);
    try {
      const cam = await navigator.mediaDevices.getUserMedia({ video: true });
      const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
      const scr = await navigator.mediaDevices.getDisplayMedia({ video: true });
      setCameraStream(cam);
      setMicStream(mic);
      setScreenStream(scr);

      await api.post(`/interviews/${id}/resume`);
      setIsPaused(false);
      setPauseReason('');
      setAiState('listening');
      if (speech.isSupported && !textFallbackMode) {
        speech.startListening();
      }
    } catch {
      setPauseReason('All permissions (camera, microphone, and screen share) are required to resume.');
    } finally {
      setRestoring(false);
    }
  };

  const handleSubmitAnswer = async (rawAnswer, isSkipped = false) => {
    if (aiState === 'processing' || endingRef.current) return;
    tts.stop();
    speech.stopListening();
    setAiState('processing');

    try {
      const { data } = await api.post(`/interviews/${id}/answer`, {
        answerText: isSkipped ? '' : rawAnswer,
        isSkipped,
        remainingSeconds,
      });

      speech.resetTranscript();
      setManualText('');
      setTranscript(data.interview.transcript || []);
      setCurrentQuestion(data.nextQuestion || '');

      if (data.isCompleted) {
        tts.speak(data.nextQuestion, () => {
          stopAllStreams();
          navigate(`/interview/${id}/report`, { replace: true });
        });
      } else {
        speakAndListen(data.nextQuestion);
      }
    } catch (err) {
      console.error('Submit answer failed:', err);
      setAiState('listening');
    }
  };

  const handleToggleListening = () => {
    if (speech.isListening) {
      speech.stopListening();
    } else {
      speech.startListening();
    }
  };

  return (
    <DesktopOnlyGuard>
      <div className="flex h-screen w-screen overflow-hidden bg-slate-950">
        {/* Left Panel (28%, min-width 320px): AI Interviewer */}
        <AIOrbVisualizer
          aiState={aiState}
          currentQuestion={currentQuestion}
          transcript={transcript}
          personality={interview?.config?.personality || 'Professional'}
          language={language}
        />

        {/* Right Panel (72%): Student Video & Controls */}
        <StudentVideoPane
          cameraStream={cameraStream}
          micActive={Boolean(micStream)}
          screenActive={Boolean(
            screenStream && screenStream.getVideoTracks().some((t) => t.readyState === 'live')
          )}
          remainingSeconds={remainingSeconds}
          isListening={speech.isListening}
          speechSupported={speech.isSupported}
          combinedTranscript={speech.combinedTranscript}
          textFallbackMode={textFallbackMode}
          setTextFallbackMode={setTextFallbackMode}
          manualText={manualText}
          setManualText={setManualText}
          aiState={aiState}
          onToggleListening={handleToggleListening}
          onSubmitAnswer={(txt) => handleSubmitAnswer(txt, false)}
          onRepeatQuestion={() => speakAndListen(currentQuestion)}
          onSkipQuestion={() => handleSubmitAnswer('', true)}
          onRequestEnd={() => setShowEndConfirm(true)}
        />

        {/* Auto-Pause Lock Overlay */}
        <PauseModal
          open={isPaused}
          reason={pauseReason}
          onRestorePermissions={handleRestorePermissions}
          restoring={restoring}
        />

        {/* End Interview Confirmation Dialog */}
        {showEndConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 text-slate-100 shadow-2xl">
              <h3 className="text-lg font-bold text-white">End Interview Session?</h3>
              <p className="mt-2 text-sm text-slate-300">
                Your answered questions will be evaluated immediately and a structured feedback report will be generated.
              </p>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={() => setShowEndConfirm(false)}
                  disabled={endingSession}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-300 hover:bg-slate-800"
                >
                  Continue Interview
                </button>
                <button
                  onClick={() => handleCompleteInterview('user_ended')}
                  disabled={endingSession}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500 disabled:opacity-60"
                >
                  {endingSession ? 'Generating Report...' : 'End & Evaluate'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DesktopOnlyGuard>
  );
}
