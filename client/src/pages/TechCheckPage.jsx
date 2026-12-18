import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Laptop,
  Wifi,
  Video,
  Mic,
  Monitor,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
} from 'lucide-react';
import DesktopOnlyGuard from '../components/common/DesktopOnlyGuard';
import TechCheckSteps from '../components/interview/TechCheckSteps';
import { useMediaStreams } from '../context/MediaStreamContext';
import api from '../services/api';

export default function TechCheckPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    cameraStream,
    micStream,
    screenStream,
    setCameraStream,
    setMicStream,
    setScreenStream,
  } = useMediaStreams();

  const videoRef = useRef(null);
  const audioCtxRef = useRef(null);
  const animFrameRef = useRef(null);

  const [interview, setInterview] = useState(null);
  const [latencyMs, setLatencyMs] = useState(null);
  const [micLevel, setMicLevel] = useState(0);
  const [consentChecked, setConsentChecked] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [checks, setChecks] = useState({
    desktop: 'passed',
    network: 'checking',
    camera: 'pending',
    microphone: 'pending',
    screen: 'pending',
  });

  useEffect(() => {
    api
      .get(`/interviews/${id}`)
      .then(({ data }) => setInterview(data.interview))
      .catch((err) => setErrorMsg(err.response?.data?.message || 'Unable to load interview.'));
  }, [id]);

  // Step 2: Internet Connectivity Latency Ping
  const runNetworkCheck = async () => {
    setChecks((c) => ({ ...c, network: 'checking' }));
    try {
      const start = performance.now();
      await api.get('/health');
      const elapsed = Math.round(performance.now() - start);
      setLatencyMs(elapsed);
      setChecks((c) => ({ ...c, network: 'passed' }));
    } catch {
      setChecks((c) => ({ ...c, network: 'failed' }));
      setErrorMsg('Cannot reach the MockAI server. Check your internet connection.');
    }
  };

  useEffect(() => {
    runNetworkCheck();
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  useEffect(() => {
    if (videoRef.current && cameraStream) {
      videoRef.current.srcObject = cameraStream;
    }
  }, [cameraStream]);

  // Step 3: Camera Check
  const runCameraCheck = async () => {
    setErrorMsg('');
    setChecks((c) => ({ ...c, camera: 'checking' }));
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      setCameraStream(stream);
      setChecks((c) => ({ ...c, camera: 'passed' }));
    } catch {
      setChecks((c) => ({ ...c, camera: 'failed' }));
      setErrorMsg('Camera permission denied or no webcam detected.');
    }
  };

  // Step 4: Microphone Check with Web Audio AnalyserNode
  const runMicCheck = async () => {
    setErrorMsg('');
    setChecks((c) => ({ ...c, microphone: 'checking' }));
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setMicStream(stream);

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const updateVolume = () => {
        analyser.getByteFrequencyData(dataArray);
        const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        setMicLevel(Math.min(100, Math.round((avg / 128) * 100)));
        animFrameRef.current = requestAnimationFrame(updateVolume);
      };
      updateVolume();

      setChecks((c) => ({ ...c, microphone: 'passed' }));
    } catch {
      setChecks((c) => ({ ...c, microphone: 'failed' }));
      setErrorMsg('Microphone permission denied or no audio input detected.');
    }
  };

  // Step 5: Screen Share & Explicit Consent
  const runScreenShareCheck = async () => {
    if (!consentChecked) {
      setErrorMsg('Please confirm the privacy & proctoring consent checkbox before sharing your screen.');
      return;
    }
    setErrorMsg('');
    setChecks((c) => ({ ...c, screen: 'checking' }));
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const activeTrack = stream.getVideoTracks()[0];
      if (!activeTrack || activeTrack.readyState !== 'live') {
        throw new Error('Screen track not active');
      }
      activeTrack.addEventListener('ended', () => {
        setChecks((c) => ({ ...c, screen: 'pending' }));
      });
      setScreenStream(stream);
      setChecks((c) => ({ ...c, screen: 'passed' }));
    } catch {
      setChecks((c) => ({ ...c, screen: 'failed' }));
      setErrorMsg('Screen sharing was cancelled or blocked. Screen share is required to enter the room.');
    }
  };

  const allPassed =
    checks.desktop === 'passed' &&
    checks.network === 'passed' &&
    checks.camera === 'passed' &&
    checks.microphone === 'passed' &&
    checks.screen === 'passed' &&
    Boolean(cameraStream && micStream && screenStream);

  const stepsList = [
    { id: 'desktop', label: 'Desktop / Laptop Browser Compatibility (>=1024px)', status: checks.desktop },
    {
      id: 'network',
      label: `Internet Connectivity (${latencyMs !== null ? `${latencyMs} ms` : 'Pinging API...'})`,
      status: checks.network,
    },
    { id: 'camera', label: 'Webcam Video Stream Verification', status: checks.camera },
    { id: 'microphone', label: 'Microphone Input & Audio Level Check', status: checks.microphone },
    { id: 'screen', label: 'Screen Sharing & Explicit Privacy Consent', status: checks.screen },
  ];

  return (
    <DesktopOnlyGuard>
      <div className="min-h-screen bg-slate-950 px-6 py-10 text-slate-100">
        <div className="mx-auto max-w-6xl">
          <div className="flex items-center justify-between">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-400 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </Link>
            {interview && (
              <div className="rounded-full border border-slate-800 bg-slate-900 px-4 py-1.5 text-xs font-medium text-slate-300">
                {interview.mode === 'resume' ? 'Resume-Based' : interview.domainId?.title} •{' '}
                {interview.config?.durationMinutes} mins •{' '}
                {interview.config?.language === 'hi-IN' ? 'Hindi' : 'English'}
              </div>
            )}
          </div>

          <div className="mt-6 grid gap-8 lg:grid-cols-12">
            {/* Left Checklist & Controls */}
            <div className="space-y-6 lg:col-span-6">
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-white">
                  Pre-Interview Technical Check
                </h1>
                <p className="mt-2 text-sm text-slate-400">
                  Complete all 5 environment checks below before entering the live AI interview room.
                </p>
              </div>

              {errorMsg && (
                <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <TechCheckSteps steps={stepsList} />

              {/* Action Buttons for checks */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={runNetworkCheck}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-4 py-3 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                >
                  <Wifi className="h-4 w-4 text-indigo-400" />
                  Re-test Network
                </button>

                <button
                  type="button"
                  onClick={runCameraCheck}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-4 py-3 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                >
                  <Video className="h-4 w-4 text-indigo-400" />
                  {checks.camera === 'passed' ? 'Camera Verified' : 'Enable Camera'}
                </button>

                <button
                  type="button"
                  onClick={runMicCheck}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-4 py-3 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                >
                  <Mic className="h-4 w-4 text-indigo-400" />
                  {checks.microphone === 'passed' ? 'Microphone Verified' : 'Enable Microphone'}
                </button>

                <button
                  type="button"
                  onClick={runScreenShareCheck}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-xs font-semibold text-white hover:bg-indigo-500"
                >
                  <Monitor className="h-4 w-4" />
                  {checks.screen === 'passed' ? 'Screen Share Active' : 'Share Screen'}
                </button>
              </div>

              {/* Explicit Privacy Consent Box */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                  <div className="text-xs leading-relaxed text-slate-300">
                    <span className="font-semibold text-white">Privacy-First Proctoring Notice:</span>{' '}
                    MockAI never records, uploads, or stores raw webcam video, screen video, or audio files. Only text transcripts and neutral focus/permission event timestamps are stored for your evaluation report.
                  </div>
                </div>

                <label className="mt-3 flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-200">
                  <input
                    type="checkbox"
                    checked={consentChecked}
                    onChange={(e) => setConsentChecked(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-700 bg-slate-800 text-indigo-600"
                  />
                  I understand and explicitly consent to live camera, microphone, and screen-sharing checks.
                </label>
              </div>

              <button
                type="button"
                disabled={!allPassed}
                onClick={() => navigate(`/interview/${id}/room`)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-6 py-4 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500 disabled:shadow-none"
              >
                Enter AI Interview Room
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            {/* Right Live Preview Pane */}
            <div className="space-y-5 lg:col-span-6">
              <div className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3 text-xs font-semibold text-slate-300">
                  <span className="flex items-center gap-2">
                    <Laptop className="h-4 w-4 text-indigo-400" />
                    Live Camera Preview
                  </span>
                  <span className={checks.camera === 'passed' ? 'text-emerald-400' : 'text-slate-500'}>
                    {checks.camera === 'passed' ? 'Stream Active' : 'Waiting for camera...'}
                  </span>
                </div>
                <div className="aspect-video bg-slate-950">
                  {cameraStream ? (
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="h-full w-full -scale-x-100 object-cover"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center text-slate-500">
                      <Video className="h-10 w-10 opacity-40" />
                      <p className="mt-2 text-xs">Click &ldquo;Enable Camera&rdquo; to preview your video</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Microphone Volume Meter */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                  <span className="flex items-center gap-2">
                    <Mic className="h-4 w-4 text-indigo-400" />
                    Live Microphone Input Level
                  </span>
                  <span className="font-mono text-slate-400">{micLevel}%</span>
                </div>
                <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-indigo-500 transition-all duration-75"
                    style={{ width: `${micLevel}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-slate-400">
                  Speak a short test phrase to verify the volume meter responds smoothly.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DesktopOnlyGuard>
  );
}
