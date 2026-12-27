import { useCallback, useEffect, useState } from 'react';
import { AppSettings, HealthStatus, PageLesson, VoiceLangPref } from './types/pustak';
import { SAMPLE_PAGES } from './data/samplePages';
import {
  analyzeTextbookPage,
  checkServerHealth,
  loadSettings,
  saveSettings,
  saveVoiceLang,
} from './services/patramClient';
import { LandingPage } from './components/LandingPage';
import { ArScanner } from './components/ArScanner';
import { LivingLessonOverlay } from './components/LivingLessonOverlay';
import { SettingsModal } from './components/SettingsModal';
import { ScanLibraryDrawer } from './components/ScanLibraryDrawer';
import {
  SavedScan,
  deleteSavedScan,
  loadSavedScans,
  saveScanToLibrary,
} from './utils/scanLibrary';
import { measureDataUrlQuality } from './utils/pageQuality';

type SimId = 'physics' | 'biology' | 'blurry' | null;
type AppRoute = 'landing' | 'scan';

interface RouteState {
  route: AppRoute;
  simId: SimId;
}

function parseSimFromSearch(search: string): SimId {
  const params = new URLSearchParams(search);
  const sim = params.get('sim');
  if (!sim) return null;
  if (sim === 'biology' || sim === 'bio') return 'biology';
  if (sim === 'blurry' || sim === 'abstain') return 'blurry';
  return 'physics';
}

function readLocationRoute(): RouteState {
  if (typeof window === 'undefined') {
    return { route: 'landing', simId: null };
  }
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const simId = parseSimFromSearch(window.location.search);

  // Route /scan or any direct ?sim=... link to the AR scanner flow
  if (pathname === '/scan' || simId !== null) {
    return { route: 'scan', simId };
  }
  return { route: 'landing', simId: null };
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [health, setHealth] = useState<HealthStatus>({ online: false, url: '' });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [savedScans, setSavedScans] = useState<SavedScan[]>(() => loadSavedScans());

  const [locationState, setLocationState] = useState<RouteState>(() => readLocationRoute());
  const [analyzing, setAnalyzing] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [lesson, setLesson] = useState<PageLesson | null>(null);

  // Sync browser back/forward buttons
  useEffect(() => {
    const handlePopState = () => {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      setLesson(null);
      setCapturedImage(null);
      setLocationState(readLocationRoute());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Probe Kaggle /health on initial load if a URL is already saved or in .env
  useEffect(() => {
    if (!settings.apiUrl) {
      setHealth({ online: false, url: '' });
      return;
    }
    let cancelled = false;
    checkServerHealth(settings.apiUrl).then((res) => {
      if (!cancelled) setHealth(res);
    });
    return () => {
      cancelled = true;
    };
  }, [settings.apiUrl]);

  const navigate = useCallback((path: string) => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setLesson(null);
    setCapturedImage(null);
    if (window.location.pathname + window.location.search !== path) {
      window.history.pushState({}, '', path);
    }
    setLocationState(readLocationRoute());
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleGoHome = useCallback(() => navigate('/'), [navigate]);
  const handleLaunchScanner = useCallback(() => navigate('/scan'), [navigate]);
  const handleTrySample = useCallback(
    (sim: '1' | 'biology' | 'blurry' = '1') => navigate(`/scan?sim=${sim}`),
    [navigate]
  );

  const handleSaveSettings = useCallback((nextSettings: AppSettings, nextHealth: HealthStatus) => {
    saveSettings(nextSettings);
    setSettings(nextSettings);
    setHealth(nextHealth);
  }, []);

  const handleChangeVoiceLang = useCallback((nextLang: VoiceLangPref) => {
    saveVoiceLang(nextLang);
    setSettings((prev) => ({ ...prev, voiceLang: nextLang }));
  }, []);

  const handleCaptureAndAnalyze = useCallback(
    async (payload: {
      imageDataUrl: string;
      file?: File;
      sampleId?: 'physics' | 'biology' | 'blurry';
      localSharpness?: number;
    }) => {
      setAnalyzing(true);
      try {
        const result = await analyzeTextbookPage({
          imageDataUrl: payload.imageDataUrl,
          file: payload.file,
          sampleId: payload.sampleId,
          apiUrl: settings.apiUrl,
          serverOnline: health.online,
        });
        let enriched = result;
        if (typeof enriched.sharpness !== 'number') {
          const fallbackSharpness =
            typeof payload.localSharpness === 'number'
              ? payload.localSharpness
              : (await measureDataUrlQuality(payload.imageDataUrl))?.sharpness;
          if (typeof fallbackSharpness === 'number') {
            enriched = { ...enriched, sharpness: fallbackSharpness };
          }
        }
        setCapturedImage(payload.imageDataUrl);
        setLesson(enriched);

        // Auto-save successful non-abstained scans to offline localStorage library (latest 8)
        if (!enriched.abstained) {
          const nextScans = await saveScanToLibrary(payload.imageDataUrl, enriched);
          setSavedScans(nextScans);
        }
      } catch (err) {
        setCapturedImage(payload.imageDataUrl);
        setLesson({
          abstained: true,
          abstention_reason:
            err instanceof Error
              ? `Could not analyze page on Patram 1.5 (${err.message}). Check your Kaggle ngrok URL in Settings or try a Sample NCERT Page.`
              : 'Unexpected error analyzing page.',
        });
      } finally {
        setAnalyzing(false);
      }
    },
    [settings.apiUrl, health.online]
  );

  const handleReopenSavedScan = useCallback((scan: SavedScan) => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setLibraryOpen(false);
    if (window.location.pathname !== '/scan') {
      window.history.pushState({}, '', '/scan');
    }
    setLocationState({ route: 'scan', simId: null });
    setCapturedImage(scan.thumbnailDataUrl);
    setLesson(scan.lesson);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleDeleteSavedScan = useCallback((id: string) => {
    setSavedScans(deleteSavedScan(id));
  }, []);

  const handleTrySamplePhysics = useCallback(() => {
    const physics = SAMPLE_PAGES[0];
    setCapturedImage(physics.dataUrl);
    setLesson(physics.lesson);
  }, []);

  const handleRescan = useCallback(() => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setLesson(null);
    setCapturedImage(null);
  }, []);

  return (
    <div className="min-h-dvh bg-slate-950">
      {locationState.route === 'landing' ? (
        <LandingPage
          health={health}
          savedCount={savedScans.length}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenLibrary={() => setLibraryOpen(true)}
          onLaunchScanner={handleLaunchScanner}
          onTrySample={handleTrySample}
        />
      ) : lesson && capturedImage ? (
        <LivingLessonOverlay
          imageDataUrl={capturedImage}
          lesson={lesson}
          health={health}
          savedCount={savedScans.length}
          apiUrl={settings.apiUrl}
          voiceLang={settings.voiceLang}
          voiceEngine={settings.voiceEngine}
          sarvamApiKey={settings.sarvamApiKey}
          onChangeVoiceLang={handleChangeVoiceLang}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenLibrary={() => setLibraryOpen(true)}
          onRescan={handleRescan}
          onTrySamplePhysics={handleTrySamplePhysics}
        />
      ) : (
        <ArScanner
          health={health}
          savedCount={savedScans.length}
          initialSimId={locationState.simId}
          analyzing={analyzing}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenLibrary={() => setLibraryOpen(true)}
          onGoHome={handleGoHome}
          onCaptureAndAnalyze={handleCaptureAndAnalyze}
        />
      )}

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        health={health}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveSettings}
      />

      <ScanLibraryDrawer
        open={libraryOpen}
        scans={savedScans}
        onClose={() => setLibraryOpen(false)}
        onReopen={handleReopenSavedScan}
        onDelete={handleDeleteSavedScan}
      />
    </div>
  );
}
