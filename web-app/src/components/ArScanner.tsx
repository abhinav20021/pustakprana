import { useEffect, useRef, useState } from 'react';
import { Camera, Sparkles, Upload, BookOpen, ShieldAlert, Loader2, CameraOff, CheckCircle2, AlertTriangle } from 'lucide-react';
import { HealthStatus, SamplePageItem } from '../types/pustak';
import { SAMPLE_PAGES } from '../data/samplePages';
import { PageQualityResult, measureVideoQuality } from '../utils/pageQuality';
import { TopBar } from './TopBar';
import { AnalysisProgressOverlay } from './AnalysisProgressOverlay';

interface ArScannerProps {
  health: HealthStatus;
  savedCount: number;
  initialSimId?: 'physics' | 'biology' | 'blurry' | null;
  analyzing: boolean;
  onOpenSettings: () => void;
  onOpenLibrary: () => void;
  onGoHome: () => void;
  onCaptureAndAnalyze: (payload: {
    imageDataUrl: string;
    file?: File;
    sampleId?: 'physics' | 'biology' | 'blurry';
    localSharpness?: number;
  }) => void;
}

export function ArScanner({
  health,
  savedCount,
  initialSimId = null,
  analyzing,
  onOpenSettings,
  onOpenLibrary,
  onGoHome,
  onCaptureAndAnalyze,
}: ArScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);

  const isInsecureContext = typeof window !== 'undefined' && window.isSecureContext === false;

  const [cameraState, setCameraState] = useState<'loading' | 'active' | 'unavailable'>(
    initialSimId ? 'unavailable' : 'loading'
  );
  const [selectedSim, setSelectedSim] = useState<SamplePageItem | null>(() =>
    initialSimId ? SAMPLE_PAGES.find((p) => p.id === initialSimId) || SAMPLE_PAGES[0] : null
  );
  const [pageQuality, setPageQuality] = useState<PageQualityResult | null>(null);
  const [qualityToast, setQualityToast] = useState<PageQualityResult | null>(null);

  // Keep simulated sample synced if route query changes via History navigation
  useEffect(() => {
    if (initialSimId) {
      setSelectedSim(SAMPLE_PAGES.find((p) => p.id === initialSimId) || SAMPLE_PAGES[0]);
    } else {
      setSelectedSim(null);
    }
  }, [initialSimId]);

  // Start rear camera viewfinder when not in simulated mode
  useEffect(() => {
    if (selectedSim) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      return;
    }

    let cancelled = false;
    setCameraState('loading');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraState('unavailable');
      return;
    }

    const startCamera = async () => {
      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: 'environment' },
              width: { ideal: 1280 },
              height: { ideal: 1920 },
            },
            audio: false,
          });
        } catch {
          // Fallback for laptop webcams or browsers rejecting ideal portrait constraints
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
        setCameraState('active');
      } catch {
        if (!cancelled) setCameraState('unavailable');
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    };
  }, [selectedSim]);

  // Guarantee srcObject stays bound to the mounted <video> element once active
  useEffect(() => {
    const video = videoRef.current;
    const stream = streamRef.current;
    if (!selectedSim && cameraState === 'active' && video && stream) {
      if (video.srcObject !== stream) {
        video.srcObject = stream;
      }
      video.play().catch(() => {});
    }
  }, [cameraState, selectedSim]);

  // Throttled (~2x/sec) client-side blur & brightness check on live camera feed
  useEffect(() => {
    if (selectedSim || cameraState !== 'active' || analyzing) {
      if (selectedSim) setPageQuality(null);
      return;
    }

    const runCheck = () => {
      const video = videoRef.current;
      if (!video) return;
      const measured = measureVideoQuality(video);
      if (measured) {
        setPageQuality(measured);
        if (measured.status === 'good') {
          setQualityToast(null);
        }
      }
    };

    runCheck();
    const timer = window.setInterval(runCheck, 500);
    return () => window.clearInterval(timer);
  }, [selectedSim, cameraState, analyzing]);

  const captureLiveFrame = (knownSharpness?: number) => {
    const video = videoRef.current;
    if (!video || cameraState !== 'active') return false;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 720;
    canvas.height = video.videoHeight || 1280;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    setQualityToast(null);
    canvas.toBlob(
      (blob) => {
        const file = blob ? new File([blob], 'captured-page.jpg', { type: 'image/jpeg' }) : undefined;
        onCaptureAndAnalyze({ imageDataUrl: dataUrl, file, localSharpness: knownSharpness });
      },
      'image/jpeg',
      0.88
    );
    return true;
  };

  const handleBringToLife = () => {
    if (analyzing) return;

    if (selectedSim) {
      onCaptureAndAnalyze({
        imageDataUrl: selectedSim.dataUrl,
        sampleId: selectedSim.id,
      });
      return;
    }

    if (videoRef.current && cameraState === 'active') {
      const latest = measureVideoQuality(videoRef.current) || pageQuality;
      if (latest) setPageQuality(latest);
      // Gentle non-blocking warning toast if blurry or dark (with Capture Anyway override)
      if (latest && latest.status !== 'good' && !qualityToast) {
        setQualityToast(latest);
        return;
      }
      if (captureLiveFrame(latest?.sharpness)) return;
    }

    // When live getUserMedia viewfinder is unavailable/blocked, open native rear camera directly
    if (nativeCameraInputRef.current) {
      nativeCameraInputRef.current.click();
      return;
    }

    // Last-resort fallback: load primary NCERT sample immediately
    const fallback = SAMPLE_PAGES[0];
    setSelectedSim(fallback);
    onCaptureAndAnalyze({ imageDataUrl: fallback.dataUrl, sampleId: fallback.id });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onCaptureAndAnalyze({ imageDataUrl: reader.result, file });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="relative min-h-dvh w-full max-w-lg mx-auto overflow-hidden bg-slate-950 flex flex-col">
      {/* Background: Live Rear Camera OR Simulated NCERT Page */}
      <div className="absolute inset-0 bg-slate-950">
        {/* Always keep <video> mounted so videoRef.current is never null when stream resolves */}
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          onLoadedMetadata={(e) => {
            e.currentTarget.play().catch(() => {});
          }}
          className={`h-full w-full object-cover transition-opacity duration-300 ${
            !selectedSim && cameraState === 'active' ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        />

        {selectedSim ? (
          <img
            src={selectedSim.dataUrl}
            alt={selectedSim.title}
            className="absolute inset-0 h-full w-full object-cover opacity-90"
          />
        ) : cameraState === 'loading' ? (
          <div className="absolute inset-0 bg-gradient-to-b from-slate-900 via-slate-950 to-indigo-950 flex flex-col items-center justify-center px-6 text-center">
            <Loader2 className="h-9 w-9 text-amber-400 animate-spin mb-3" />
            <div className="text-sm font-bold text-white">Starting camera...</div>
            <p className="mt-1 text-xs text-slate-400">Allow camera permission if prompted</p>
          </div>
        ) : cameraState === 'unavailable' ? (
          <div className="absolute inset-0 bg-gradient-to-b from-slate-900 via-slate-950 to-indigo-950 flex flex-col items-center justify-center px-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/15 bg-white/5 text-amber-300 mb-4">
              <CameraOff className="h-8 w-8" />
            </div>
            <h2 className="text-lg font-extrabold text-white">No Rear Camera Detected</h2>
            <p className="mt-1.5 text-xs text-slate-300 max-w-xs leading-relaxed">
              {isInsecureContext ? (
                <>
                  Tip: Open via <span className="font-mono font-semibold text-amber-300">HTTPS</span> to enable live camera viewfinder, or tap{' '}
                  <span className="font-semibold text-amber-300">Take Photo</span> below to snap a page directly.
                </>
              ) : (
                <>
                  Tap <span className="font-semibold text-amber-300">Take Photo</span> below to open your phone&apos;s camera directly, or pick a{' '}
                  <span className="font-semibold text-emerald-300">Sample NCERT Page</span>.
                </>
              )}
            </p>
            <button
              type="button"
              onClick={() => nativeCameraInputRef.current?.click()}
              className="mt-4 inline-flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/20 px-4 py-2.5 text-xs font-bold text-amber-200 hover:bg-amber-500/30 active:scale-95"
            >
              <Camera className="h-4 w-4 text-amber-300" />
              <span>Take Photo with Camera</span>
            </button>
          </div>
        ) : null}

        {/* Dark vignette for legible HUD */}
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/65 via-transparent to-slate-950/85 pointer-events-none" />
      </div>

      {/* Top Bar */}
      <div className="relative z-10">
        <TopBar
          health={health}
          savedCount={savedCount}
          onOpenLibrary={onOpenLibrary}
          onOpenSettings={onOpenSettings}
          onGoHome={onGoHome}
        />
      </div>

      {/* AR Corner Guides Viewfinder */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-7 py-4">
        <div className="relative w-full aspect-[3/4] max-h-[54dvh]">
          {/* Four AR Corners */}
          <div className="absolute top-0 left-0 h-10 w-10 border-t-4 border-l-4 border-amber-400 rounded-tl-2xl" />
          <div className="absolute top-0 right-0 h-10 w-10 border-t-4 border-r-4 border-amber-400 rounded-tr-2xl" />
          <div className="absolute bottom-0 left-0 h-10 w-10 border-b-4 border-l-4 border-amber-400 rounded-bl-2xl" />
          <div className="absolute bottom-0 right-0 h-10 w-10 border-b-4 border-r-4 border-amber-400 rounded-br-2xl" />

          {/* Animated AR Scanline */}
          <div className="absolute inset-x-3 top-2 h-0.5 bg-gradient-to-r from-transparent via-amber-400 to-transparent shadow-[0_0_12px_#fbbf24] animate-scanline" />

          {/* Status Pill inside viewfinder */}
          <div className="absolute top-3 inset-x-0 flex justify-center">
            <div className="rounded-full bg-slate-950/75 backdrop-blur-md border border-white/20 px-3 py-1 text-[11px] font-semibold text-amber-200">
              {selectedSim
                ? `Simulated Mode • ${selectedSim.title}`
                : cameraState === 'active'
                ? 'Align textbook page inside frame'
                : 'Ready for Simulated Scan or Upload'}
            </div>
          </div>

          {analyzing && <AnalysisProgressOverlay isLiveGpu={health.online && selectedSim?.id !== 'blurry'} />}
        </div>
      </div>

      {/* Bottom Action Controls */}
      <div className="relative z-10 px-4 pb-safe space-y-2.5">
        {/* Sample NCERT Page Chips — shown only in Simulated Mode (?sim=1/biology/blurry) */}
        {selectedSim && (
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            {SAMPLE_PAGES.map((sample) => {
              const active = selectedSim.id === sample.id;
              const isBlurry = sample.id === 'blurry';
              return (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => setSelectedSim(sample)}
                  className={`shrink-0 flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold backdrop-blur-md transition active:scale-95 ${
                    active
                      ? isBlurry
                        ? 'border-amber-300 bg-amber-500 text-slate-950'
                        : 'border-emerald-300 bg-emerald-500 text-slate-950'
                      : 'border-white/20 bg-slate-900/75 text-white hover:bg-slate-800'
                  }`}
                >
                  {isBlurry ? <ShieldAlert className="h-3.5 w-3.5" /> : <BookOpen className="h-3.5 w-3.5" />}
                  <span>{isBlurry ? 'Blurry Test' : sample.shortLabel}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Non-blocking Blur / Low-Light Warning Toast with Capture Anyway */}
        {qualityToast && !analyzing && !selectedSim && (
          <div className="rounded-2xl border border-amber-400/60 bg-amber-950/92 px-3.5 py-2.5 text-xs text-amber-100 backdrop-blur-md shadow-xl flex items-center justify-between gap-2.5">
            <div className="flex items-start gap-2 min-w-0">
              <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
              <div className="leading-snug">
                <div className="font-bold text-amber-200">{qualityToast.label}</div>
                <div className="text-[10px] text-amber-100/80">
                  Sharpness {qualityToast.sharpness.toFixed(0)} • Brightness {qualityToast.brightness}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => captureLiveFrame(qualityToast.sharpness)}
              className="shrink-0 rounded-xl bg-amber-500 px-3 py-1.5 text-[11px] font-extrabold text-slate-950 hover:bg-amber-400 active:scale-95"
            >
              Capture Anyway
            </button>
          </div>
        )}

        {/* Live Page Quality Pill above shutter button */}
        {!selectedSim && cameraState === 'active' && !analyzing && pageQuality && (
          <div className="flex justify-center">
            <div
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold backdrop-blur-md shadow-lg transition-colors ${
                pageQuality.status === 'good'
                  ? 'border-emerald-400/50 bg-emerald-950/80 text-emerald-200'
                  : 'border-amber-400/50 bg-amber-950/85 text-amber-200'
              }`}
            >
              {pageQuality.status === 'good' ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
              )}
              <span>{pageQuality.label}</span>
            </div>
          </div>
        )}

        {/* Primary "Bring Page to Life" button */}
        <button
          type="button"
          onClick={handleBringToLife}
          disabled={analyzing}
          className="w-full flex items-center justify-center gap-2.5 rounded-2xl bg-amber-500 py-4 text-base font-extrabold text-slate-950 shadow-xl shadow-amber-500/30 transition hover:bg-amber-400 active:scale-[0.98] disabled:opacity-70"
        >
          {analyzing ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>Analyzing...</span>
            </>
          ) : (
            <>
              {selectedSim ? <Sparkles className="h-5 w-5" /> : <Camera className="h-5 w-5" />}
              <span>Bring Page to Life</span>
            </>
          )}
        </button>

        {/* Secondary row: Try Sample NCERT Page + Upload */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              const next = selectedSim?.id === 'physics' ? SAMPLE_PAGES[1] : SAMPLE_PAGES[0];
              setSelectedSim(next);
            }}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-slate-900/80 py-2.5 text-xs font-bold text-white backdrop-blur-md hover:bg-slate-800 active:scale-95"
          >
            <BookOpen className="h-4 w-4 text-amber-300" />
            <span>Try Sample NCERT</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-slate-900/80 py-2.5 text-xs font-bold text-white backdrop-blur-md hover:bg-slate-800 active:scale-95"
          >
            <Upload className="h-4 w-4 text-sky-300" />
            <span>Upload Photo</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          {/* Native rear camera capture fallback for iOS/Android over insecure HTTP */}
          <input
            ref={nativeCameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
      </div>
    </div>
  );
}
