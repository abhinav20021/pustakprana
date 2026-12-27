import {
  Camera,
  Sparkles,
  ScanLine,
  SlidersHorizontal,
  Mic,
  FileSearch,
  Globe2,
  ShieldCheck,
  ArrowRight,
  BookOpen,
  History,
  ScanEye,
  GitBranch,
  ClipboardCheck,
  Volume2,
  CheckCircle2,
} from 'lucide-react';
import { HealthStatus } from '../types/pustak';
import { TopBar } from './TopBar';
import { PustakPranaLogo } from './PustakPranaLogo';

interface LandingPageProps {
  health: HealthStatus;
  savedCount: number;
  onOpenSettings: () => void;
  onOpenLibrary: () => void;
  onLaunchScanner: () => void;
  onTrySample: (sim?: '1' | 'biology' | 'blurry') => void;
}

const STEPS = [
  {
    number: '01',
    icon: ScanLine,
    title: 'Scan Any Page',
    description:
      'Snap a photo of NCERT or any printed textbook page—text, diagrams, tables, and formulas.',
    accent: 'text-amber-300 bg-amber-500/15 border-amber-400/30',
  },
  {
    number: '02',
    icon: SlidersHorizontal,
    title: 'Watch Concepts Come Alive',
    description:
      'Static diagrams animate step-by-step while formula sliders let you tweak variables live.',
    accent: 'text-sky-300 bg-sky-500/15 border-sky-400/30',
  },
  {
    number: '03',
    icon: Mic,
    title: 'Interrupt & Ask by Voice',
    description:
      "Talk naturally to your personal tutor in Indian English or Hindi, backed by Patram 1.5's zero-hallucination abstention guardrail.",
    accent: 'text-emerald-300 bg-emerald-500/15 border-emerald-400/30',
  },
];

const FEATURES = [
  {
    icon: ScanEye,
    title: 'Pre-Capture Blur & Light Check',
    description:
      'Live Laplacian sharpness and brightness check runs on your phone before upload—preventing wasted GPU time on shaky or dark shots.',
    badge: 'Sharp & Well-Lit • Ready',
    badgeCls: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
    iconCls: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    action: 'scanner' as const,
  },
  {
    icon: GitBranch,
    title: 'Animated Diagrams & Paper Overlay',
    description:
      'Keeps your captured textbook page in view while translucent cards and animated SVG/Mermaid diagrams light up step-by-step.',
    badge: 'Step 2/4 • Synced',
    badgeCls: 'border-sky-400/40 bg-sky-500/15 text-sky-200',
    iconCls: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
    action: 'physics' as const,
  },
  {
    icon: SlidersHorizontal,
    title: 'Slider-Aware Live Voice Tutor',
    description:
      'Drag a formula slider, tap Interrupt & Ask, and talk in English or Hinglish. Sarvam AI (Saaras v3 + Bulbul v3) answers with your exact live numbers.',
    badge: 'Synced: I=4.5A, R=10Ω → V=45V',
    badgeCls: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
    iconCls: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
    action: 'physics' as const,
  },
  {
    icon: ShieldCheck,
    title: 'Verified Trust Seal & Abstention',
    description:
      'Every lesson and tutor reply carries a tap-to-inspect Trust Seal showing source model, sharpness score, and exact page quote—or safely abstains.',
    badge: 'Verified on Page • Zero Hallucination',
    badgeCls: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
    iconCls: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    action: 'blurry' as const,
  },
  {
    icon: ClipboardCheck,
    title: '3-Question Grounded Quiz',
    description:
      'Instant multiple-choice check built strictly from the scanned page with clear explanations and live score feedback.',
    badge: 'Instant Score • 3/3',
    badgeCls: 'border-indigo-400/40 bg-indigo-500/15 text-indigo-200',
    iconCls: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/30',
    action: 'biology' as const,
  },
  {
    icon: History,
    title: 'Offline Saved Scan Library',
    description:
      'Every analyzed page is saved locally in your browser (up to 8 recent scans) so students can revise anytime in 1 tap—even offline.',
    badge: 'Local • Instant Reopen',
    badgeCls: 'border-amber-400/35 bg-amber-500/12 text-amber-200',
    iconCls: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
    action: 'library' as const,
  },
];

const HIGHLIGHTS = [
  {
    icon: FileSearch,
    title: 'Multimodal Document Understanding',
    description:
      'Reads messy printed layouts, labeled diagrams, and equations directly with Patram 1.5—no brittle external OCR chain.',
    iconBg: 'bg-amber-500/15 text-amber-300 border-amber-400/25',
  },
  {
    icon: Globe2,
    title: 'Built for Bharat',
    description:
      'Tuned for Indian curricula like NCERT with bilingual en-IN and hi-IN voice narration and interruptible Q&A.',
    iconBg: 'bg-sky-500/15 text-sky-300 border-sky-400/25',
  },
  {
    icon: ShieldCheck,
    title: 'Zero-Hallucination Guardrail',
    description:
      'Abstains honestly with a clear amber rescan alert whenever scans are blurry or student questions go off-page.',
    iconBg: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25',
  },
];

export function LandingPage({
  health,
  savedCount,
  onOpenSettings,
  onOpenLibrary,
  onLaunchScanner,
  onTrySample,
}: LandingPageProps) {
  return (
    <div className="relative min-h-dvh w-full overflow-x-hidden bg-slate-950 text-slate-100">
      {/* Subtle warm ambient academic glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 h-80 w-[36rem] rounded-full bg-amber-500/14 blur-3xl" />
        <div className="absolute top-1/3 -right-24 h-72 w-72 rounded-full bg-indigo-500/15 blur-3xl" />
        <div className="absolute bottom-0 -left-24 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #f8fafc 1px, transparent 1px), linear-gradient(to bottom, #f8fafc 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />
      </div>

      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-4xl flex-col">
        {/* Top Bar (shared across / and /scan) */}
        <TopBar
          health={health}
          savedCount={savedCount}
          onOpenLibrary={onOpenLibrary}
          onOpenSettings={onOpenSettings}
          onGoHome={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        />

        <main className="flex-1 px-4 pb-12 pt-5 sm:pt-10 space-y-12 sm:space-y-16">
          {/* HERO SECTION */}
          <section className="flex flex-col items-center text-center">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-200 mb-4 backdrop-blur-md">
              <Volume2 className="h-3.5 w-3.5 text-amber-300" />
              <span>No Ads • Grounded on Your Book</span>
            </div>

            <h1 className="max-w-2xl text-[2rem] leading-[1.12] font-extrabold tracking-tight text-white sm:text-5xl">
              Your Textbook.{' '}
              <span className="bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400 bg-clip-text text-transparent">
                Your Personal AI Tutor.
              </span>
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              Point your smartphone camera at any static textbook page to unlock animated diagrams,
              interactive formulas, and an interruptible voice tutor—grounded strictly on your book.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="mt-7 flex w-full max-w-md flex-col gap-3 sm:max-w-none sm:w-auto sm:flex-row sm:items-center sm:justify-center">
              <button
                type="button"
                onClick={onLaunchScanner}
                className="group flex items-center justify-center gap-2.5 rounded-2xl bg-amber-500 px-6 py-4 text-[15px] font-extrabold text-slate-950 shadow-xl shadow-amber-500/30 transition hover:bg-amber-400 active:scale-[0.98]"
              >
                <Camera className="h-5 w-5 stroke-[2.3]" />
                <span>Scan Textbook Page</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>

              <button
                type="button"
                onClick={() => onTrySample('1')}
                className="flex items-center justify-center gap-2 rounded-2xl border border-white/20 bg-slate-900/75 px-6 py-4 text-[15px] font-bold text-white backdrop-blur-md transition hover:border-amber-400/50 hover:bg-slate-800/85 active:scale-[0.98]"
              >
                <BookOpen className="h-5 w-5 text-amber-300" />
                <span>Try Interactive Sample</span>
              </button>
            </div>

            {/* Show Saved Scans shortcut only once the user actually has saved scans */}
            {savedCount > 0 && (
              <div className="mt-4">
                <button
                  type="button"
                  onClick={onOpenLibrary}
                  className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-500/12 px-4 py-1.5 text-xs font-bold text-amber-100 backdrop-blur-md transition hover:bg-amber-500/20 active:scale-95"
                >
                  <History className="h-3.5 w-3.5 text-amber-300" />
                  <span>Saved Scans ({savedCount})</span>
                  <span className="rounded-full bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200">
                    Offline Ready
                  </span>
                </button>
              </div>
            )}
          </section>

          {/* HOW IT WORKS — 3-Step Visual Strip */}
          <section aria-labelledby="how-it-works-heading">
            <div className="mb-4 text-center sm:mb-6">
              <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-300">
                How It Works
              </div>
              <h2
                id="how-it-works-heading"
                className="mt-1 text-xl font-extrabold tracking-tight text-white sm:text-2xl"
              >
                From static paper to live lesson in seconds
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
              {STEPS.map((step) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.number}
                    className="ar-glass relative overflow-hidden rounded-2xl p-4 sm:p-5 transition hover:border-white/25"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-xl border ${step.accent}`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="font-mono text-xs font-bold text-slate-400">
                        {step.number}
                      </span>
                    </div>
                    <h3 className="text-[15px] font-extrabold text-white">{step.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                      {step.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* KEY FEATURES SHOWCASE — placed before Why Patram 1.5 */}
          <section aria-labelledby="features-heading">
            <div className="mb-4 text-center sm:mb-6">
              <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-sky-300">
                Everything Inside PustakPrana
              </div>
              <h2
                id="features-heading"
                className="mt-1 text-xl font-extrabold tracking-tight text-white sm:text-2xl"
              >
                Built for real classrooms, real lighting, and real doubts
              </h2>
              <p className="mx-auto mt-1.5 max-w-lg text-xs text-slate-400 sm:text-sm">
                Tap any feature card below to try it live on a sample NCERT page or your own camera.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 sm:gap-4">
              {FEATURES.map((feat) => {
                const Icon = feat.icon;
                const handleClick = () => {
                  if (feat.action === 'scanner') onLaunchScanner();
                  else if (feat.action === 'library') onOpenLibrary();
                  else if (feat.action === 'biology') onTrySample('biology');
                  else if (feat.action === 'blurry') onTrySample('blurry');
                  else onTrySample('1');
                };
                return (
                  <button
                    key={feat.title}
                    type="button"
                    onClick={handleClick}
                    className="group ar-glass flex flex-col text-left rounded-2xl p-4 sm:p-5 transition hover:border-amber-400/45 hover:bg-slate-900/85 active:scale-[0.99]"
                  >
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${feat.iconCls}`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <ArrowRight className="h-4 w-4 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-amber-300" />
                    </div>
                    <h3 className="text-[15px] font-extrabold text-white leading-snug">
                      {feat.title}
                    </h3>
                    <p className="mt-1.5 flex-1 text-xs leading-relaxed text-slate-300">
                      {feat.description}
                    </p>
                    <div
                      className={`mt-3 inline-flex w-fit max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${feat.badgeCls}`}
                    >
                      <CheckCircle2 className="h-3 w-3 shrink-0" />
                      <span className="truncate">{feat.badge}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Compact proof strip inspired by living-textbook */}
            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
              {[
                { label: 'Answers Grounded', value: '100%' },
                { label: 'Offline Saved Scans', value: `${savedCount} / 8` },
                { label: 'Indian Voice Modes', value: 'EN • HI' },
                { label: 'Quiz Per Scan', value: '3 MCQs' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-white/10 bg-slate-900/60 px-3 py-3 text-center"
                >
                  <div className="font-mono text-lg font-extrabold text-amber-300">
                    {stat.value}
                  </div>
                  <div className="text-[10px] font-semibold text-slate-400">{stat.label}</div>
                </div>
              ))}
            </div>
          </section>

          {/* WHY PATRAM 1.5 7B — Judge Highlights */}
          <section aria-labelledby="why-patram-heading">
            <div className="mb-4 text-center sm:mb-6">
              <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-300">
                Why Patram 1.5 7B
              </div>
              <h2
                id="why-patram-heading"
                className="mt-1 text-xl font-extrabold tracking-tight text-white sm:text-2xl"
              >
                Purpose-built document intelligence for Indian classrooms
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
              {HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-white/12 bg-slate-900/75 p-4 sm:p-5 backdrop-blur-md transition hover:border-amber-400/30"
                  >
                    <div
                      className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl border ${item.iconBg}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-[15px] font-extrabold text-white leading-snug">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Bottom Footer with Track 4 Badge */}
          <footer className="border-t border-white/10 pt-5 pb-safe flex flex-col items-center gap-3 text-center text-[11px] text-slate-400">
            <div className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/12 px-3.5 py-1.5 text-[11px] font-bold tracking-wide text-amber-200 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-300" />
              <span className="leading-tight">
                Track 4: Built for Bharat • Powered by BharatGen Patram 1.5 7B
              </span>
            </div>
            <div className="flex w-full flex-col items-center justify-between gap-2 sm:flex-row sm:text-left">
              <div className="flex items-center gap-2">
                <PustakPranaLogo size="sm" className="!h-6 !w-6 !rounded-lg [&_svg]:!h-4 [&_svg]:!w-4" />
                <span>
                  <span className="font-bold text-slate-200">PustakPrana</span> • Powered by{' '}
                  <span className="font-mono text-amber-200/90">bharatgenai/Patram1.5-7B</span>
                </span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onLaunchScanner}
                  className="font-semibold text-amber-300 hover:text-amber-200"
                >
                  /scan
                </button>
                <span className="text-slate-600">•</span>
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="font-semibold text-slate-300 hover:text-white"
                >
                  Configure GPU URL
                </button>
              </div>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}
