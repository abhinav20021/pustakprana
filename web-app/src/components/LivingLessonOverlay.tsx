import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import {
  AskTutorResponse,
  HealthStatus,
  PageLesson,
  VoiceEngine,
  VoiceLangPref,
} from '../types/pustak';
import { useVoiceTutor } from '../hooks/useVoiceTutor';
import { askLiveWithSarvam, askPageTutor } from '../services/patramClient';
import { TopBar } from './TopBar';
import { AnimatedDiagram } from './AnimatedDiagram';
import { FormulaWidget } from './FormulaWidget';
import { QuizDrawer } from './QuizDrawer';
import { VoiceTutorDock } from './VoiceTutorDock';
import { AbstentionCard } from './AbstentionCard';
import { TrustSeal } from './TrustSeal';

interface LivingLessonOverlayProps {
  imageDataUrl: string;
  lesson: PageLesson;
  health: HealthStatus;
  savedCount: number;
  apiUrl: string;
  voiceLang: VoiceLangPref;
  voiceEngine: VoiceEngine;
  sarvamApiKey: string;
  onChangeVoiceLang: (lang: VoiceLangPref) => void;
  onOpenSettings: () => void;
  onOpenLibrary: () => void;
  onRescan: () => void;
  onTrySamplePhysics: () => void;
}

export function LivingLessonOverlay({
  imageDataUrl,
  lesson,
  health,
  savedCount,
  apiUrl,
  voiceLang,
  voiceEngine,
  sarvamApiKey,
  onChangeVoiceLang,
  onOpenSettings,
  onOpenLibrary,
  onRescan,
  onTrySamplePhysics,
}: LivingLessonOverlayProps) {
  const steps = lesson.steps || [];
  const [stepIdx, setStepIdx] = useState(0);
  const [quizOpen, setQuizOpen] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [lastQuestion, setLastQuestion] = useState('');
  const [tutorReply, setTutorReply] = useState<AskTutorResponse | null>(null);
  const [autoPlay, setAutoPlay] = useState(true);
  const [sliderSummary, setSliderSummary] = useState<string | null>(null);
  const lessonMainRef = useRef<HTMLElement | null>(null);

  const handleSliderValuesChange = useCallback((summary: string) => {
    setSliderSummary(summary);
  }, []);

  const buildGroundedLesson = useCallback((): PageLesson => {
    if (!sliderSummary) return lesson;
    const base = lesson.detected_text || lesson.title || '';
    return {
      ...lesson,
      detected_text: `${base}\nLive formula slider values currently set by student: ${sliderSummary}`,
    };
  }, [lesson, sliderSummary]);

  const voice = useVoiceTutor({
    langPref: voiceLang,
    voiceEngine,
    apiUrl,
    serverOnline: health.online,
    serverSarvamConfigured: Boolean(health.sarvam_configured),
    sarvamApiKey,
  });
  const activeStep = steps[stepIdx];

  const showInlineReply = Boolean(
    tutorReply && !thinking && !voice.isListening && voice.voiceStage !== 'transcribing'
  );

  // Scroll lesson gently to top when a tutor answer arrives so diagram + answer are both visible
  useEffect(() => {
    if (showInlineReply) {
      lessonMainRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [showInlineReply]);

  // Auto-read active step aloud whenever step changes
  useEffect(() => {
    if (lesson.abstained || !activeStep || !autoPlay) return;
    voice.speak(activeStep.narration);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIdx, lesson.title, lesson.abstained, autoPlay]);

  const handleStepSelect = useCallback(
    (nextIndex: number) => {
      if (nextIndex < 0 || nextIndex >= steps.length) return;
      setTutorReply(null);
      setAutoPlay(true);
      setStepIdx(nextIndex);
    },
    [steps.length]
  );

  const handleSubmitQuestion = useCallback(
    async (question: string) => {
      voice.stopSpeaking();
      voice.stopListening();
      voice.clearSpeechError();
      setAutoPlay(false);
      setLastQuestion(question);
      setTutorReply(null);
      setThinking(true);
      voice.setVoiceStage('thinking');

      try {
        const res = await askPageTutor({
          question,
          lesson: buildGroundedLesson(),
          imageDataUrl,
          apiUrl,
          serverOnline: health.online,
        });
        setTutorReply(res);
        if (!res.abstained && res.answer) {
          voice.speak(res.answer);
        } else if (res.abstained) {
          voice.speak('I cannot answer that from this textbook page. Please ask something visible on the page.');
        }
      } catch (err) {
        voice.setVoiceStage('idle');
        setTutorReply({
          abstained: true,
          abstention_reason:
            err instanceof Error
              ? `Could not reach Patram 1.5 (${err.message}). Check your Kaggle ngrok URL in Settings.`
              : 'Network error while asking Patram 1.5.',
          answer: '',
        });
      } finally {
        setThinking(false);
      }
    },
    [voice, buildGroundedLesson, imageDataUrl, apiUrl, health.online]
  );

  /** Combined low-latency Sarvam pipeline: audio -> Saaras v3 -> Patram 1.5 -> Bulbul v3. */
  const handleSarvamAudioQuestion = useCallback(
    async (audioBlob: Blob) => {
      voice.clearSpeechError();
      setAutoPlay(false);
      setLastQuestion('');
      setTutorReply(null);
      setThinking(true);
      voice.setVoiceStage('transcribing');

      // Show "Reading Page (Patram 1.5)..." shortly after STT starts while waiting on single round-trip
      const stageTimer = window.setTimeout(() => {
        voice.setVoiceStage((prev) => (prev === 'transcribing' ? 'thinking' : prev));
      }, 1500);

      try {
        const res = await askLiveWithSarvam({
          audioBlob,
          lesson: buildGroundedLesson(),
          imageDataUrl,
          languageCode: voiceLang,
          apiUrl,
          sarvamApiKey,
        });
        window.clearTimeout(stageTimer);
        if (res.transcript) {
          setLastQuestion(res.transcript);
          voice.setTranscript(res.transcript);
        }
        setTutorReply(res);

        if (res.audio_base64) {
          voice.playBase64Audio(res.audio_base64, res.format || 'wav');
        } else if (!res.abstained && res.answer) {
          voice.speak(res.answer);
        } else if (res.abstained) {
          voice.speak('I cannot answer that from this textbook page. Please ask something visible on the page.');
        } else {
          voice.setVoiceStage('idle');
        }
      } catch (err) {
        window.clearTimeout(stageTimer);
        voice.setVoiceStage('idle');
        setTutorReply({
          abstained: true,
          abstention_reason:
            err instanceof Error
              ? `Sarvam live voice error (${err.message}). Verify SARVAM_API_KEY or switch to Browser Fallback in Settings.`
              : 'Could not complete live voice request.',
          answer: '',
        });
      } finally {
        setThinking(false);
      }
    },
    [voice, buildGroundedLesson, imageDataUrl, voiceLang, apiUrl, sarvamApiKey]
  );

  const handleInterruptAndAsk = useCallback(() => {
    setAutoPlay(false);
    setTutorReply(null);

    if (voice.sarvamAvailable && voice.mediaRecorderSupported) {
      voice.startRecording((audioBlob) => {
        handleSarvamAudioQuestion(audioBlob);
      });
      return;
    }

    voice.startListening((spoken) => {
      handleSubmitQuestion(spoken);
    });
  }, [voice, handleSarvamAudioQuestion, handleSubmitQuestion]);

  const handleResumeLesson = useCallback(() => {
    setTutorReply(null);
    voice.clearSpeechError();
    setAutoPlay(true);
    if (activeStep) {
      voice.speak(activeStep.narration);
    }
  }, [activeStep, voice]);

  const handleSelectDiagramNode = useCallback(
    (nodeKey: string) => {
      let idx = steps.findIndex((s) => s.highlight_node === nodeKey);
      if (idx < 0) {
        const aliasMap: Record<string, string> = {
          battery: 'A',
          resistor: 'B',
          ammeter: 'C',
          voltmeter: 'B',
          right: 'A',
          lungs: 'B',
          left: 'C',
          body: 'C',
        };
        const alias = aliasMap[nodeKey];
        if (alias) idx = steps.findIndex((s) => s.highlight_node === alias);
      }
      if (idx >= 0) handleStepSelect(idx);
    },
    [steps, handleStepSelect]
  );

  return (
    <div className="relative min-h-dvh w-full max-w-lg mx-auto overflow-hidden bg-slate-950 flex flex-col">
      {/* Persistent Scanned Textbook Page in Background */}
      <div className="fixed inset-y-0 left-1/2 -translate-x-1/2 w-full max-w-lg pointer-events-none">
        <img
          src={imageDataUrl}
          alt={lesson.title || 'Scanned textbook page'}
          className="h-full w-full object-cover opacity-55 transition-transform duration-700"
          style={{
            transform: activeStep
              ? `scale(1.06) translateY(${((activeStep.anchor_y ?? 50) - 50) * -0.18}%)`
              : 'scale(1)',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-950/45 to-slate-950/88" />
      </div>

      {/* Top Header */}
      <div className="relative z-20">
        <TopBar
          compact
          health={health}
          savedCount={savedCount}
          onOpenLibrary={onOpenLibrary}
          onOpenSettings={onOpenSettings}
          onGoHome={onRescan}
        />
        <div className="px-4 pb-2 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onRescan}
            className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-slate-900/70 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-md hover:bg-slate-800 active:scale-95"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Rescan
          </button>

          {!lesson.abstained && (
            <button
              type="button"
              onClick={() => {
                voice.stopSpeaking();
                setQuizOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-3.5 py-1.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-emerald-500/25 hover:bg-emerald-400 active:scale-95"
            >
              <ClipboardCheck className="h-3.5 w-3.5" />
              Take 3-Question Quiz
            </button>
          )}
        </div>
      </div>

      {/* AI Overlay Content Stack */}
      <main ref={lessonMainRef} className="relative z-10 flex-1 overflow-y-auto px-4 pt-1 pb-40 space-y-3">
        {lesson.abstained ? (
          <div className="mt-10">
            <AbstentionCard
              title="Page Unclear — Please Rescan"
              reason={lesson.abstention_reason}
              onRescan={onRescan}
              onTrySample={onTrySamplePhysics}
            />
          </div>
        ) : (
          <>
            {/* Translucent Lesson Header + Animated Diagram Card */}
            <section className="ar-glass rounded-3xl p-4 text-white shadow-2xl">
              <div className="flex items-start justify-between gap-2 mb-2">
                <div>
                  <div className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200 mb-1">
                    <Sparkles className="h-3 w-3" />
                    {lesson.subject || 'NCERT Textbook'}
                  </div>
                  <h1 className="text-lg font-extrabold leading-tight text-white">
                    {lesson.title}
                  </h1>
                </div>
                <span className="shrink-0 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-amber-200">
                  {steps.length > 0 ? `Step ${stepIdx + 1}/${steps.length}` : 'Live'}
                </span>
              </div>

              <div className="mb-2.5">
                <TrustSeal
                  sharpness={lesson.sharpness}
                  groundedQuote={lesson.detected_text || activeStep?.card_text}
                />
              </div>

              {/* Animated SVG / Mermaid Diagram synced to activeStep */}
              <div className="rounded-2xl border border-white/10 bg-slate-950/55 p-2.5">
                <AnimatedDiagram
                  builtinKind={lesson.builtin_diagram}
                  title={lesson.title}
                  detectedText={lesson.detected_text}
                  mermaidCode={lesson.mermaid_diagram}
                  steps={steps}
                  isCycle={/cycle|circulation|loop/i.test(lesson.title || '')}
                  activeNode={activeStep?.highlight_node}
                  onSelectNode={handleSelectDiagramNode}
                />
              </div>

              {/* Swap active step card cleanly for the Tutor Answer while paused — zero overlap */}
              {showInlineReply && tutorReply ? (
                <div className="mt-3">
                  {tutorReply.abstained ? (
                    <AbstentionCard
                      compact
                      title="Off-Page / Unclear Question"
                      reason={tutorReply.abstention_reason}
                      onDismiss={handleResumeLesson}
                    />
                  ) : (
                    <div className="rounded-2xl border border-emerald-400/50 bg-slate-950/92 p-3.5 text-white shadow-inner">
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                          <Sparkles className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {tutorReply.voice_source === 'sarvam'
                              ? 'Sarvam • Bulbul v3 Answer'
                              : 'Patram Tutor Answer'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {voice.isSpeaking && (
                            <button
                              type="button"
                              onClick={() => voice.stopSpeaking()}
                              className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-white/25"
                            >
                              <Square className="h-2.5 w-2.5 fill-current" />
                              Stop
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={handleResumeLesson}
                            aria-label="Close answer and resume lesson"
                            className="text-slate-400 hover:text-white"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      {lastQuestion && (
                        <p className="text-[11px] text-slate-300 italic mb-1.5">Q: “{lastQuestion}”</p>
                      )}
                      <p className="text-[13px] leading-relaxed text-white font-medium">
                        {tutorReply.answer}
                      </p>
                      {tutorReply.grounded_quote && (
                        <div className="mt-2 rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] text-amber-200">
                          Page evidence: “{tutorReply.grounded_quote}”
                        </div>
                      )}
                      <div className="mt-2">
                        <TrustSeal
                          compact
                          sharpness={lesson.sharpness}
                          groundedQuote={tutorReply.grounded_quote || tutorReply.answer}
                        />
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={handleResumeLesson}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 active:scale-95"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" />
                          {steps.length > 0 ? `Resume Step ${stepIdx + 1}/${steps.length}` : 'Resume Lesson'}
                        </button>
                        {voice.isSpeaking && (
                          <span className="text-[10px] font-semibold text-emerald-200">
                            {voice.activeTtsSource === 'sarvam' ? 'Speaking (Bulbul v3)...' : 'Speaking...'}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {/* Active Step Translucent Paper Card + Controls */}
                  {activeStep && (
                    <div className="mt-3 rounded-2xl border border-amber-400/40 bg-amber-500/12 p-3">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <div className="text-xs font-extrabold text-amber-300">
                          {stepIdx + 1}. {activeStep.label}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            voice.isSpeaking
                              ? voice.stopSpeaking()
                              : voice.speak(activeStep.narration)
                          }
                          className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-white/25"
                        >
                          {voice.isSpeaking ? (
                            <>
                              <Square className="h-2.5 w-2.5 fill-current" />
                              Stop
                            </>
                          ) : (
                            <>
                              <Play className="h-2.5 w-2.5 fill-current" />
                              Speak
                            </>
                          )}
                        </button>
                      </div>
                      <p className="text-[13px] font-medium leading-relaxed text-white">
                        {activeStep.narration}
                      </p>
                      <div className="mt-2 rounded-lg bg-slate-950/50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-100">
                        Overlay note: {activeStep.card_text}
                      </div>
                    </div>
                  )}

                  {/* Step Progress Dots + Prev/Next */}
                  {steps.length > 0 && (
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        disabled={stepIdx === 0}
                        onClick={() => handleStepSelect(stepIdx - 1)}
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white hover:bg-white/20 disabled:opacity-35"
                        aria-label="Previous step"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>

                      <div className="flex items-center gap-1.5">
                        {steps.map((s, idx) => (
                          <button
                            key={s.id || idx}
                            type="button"
                            onClick={() => handleStepSelect(idx)}
                            aria-label={`Go to step ${idx + 1}`}
                            className={`h-2 rounded-full transition-all ${
                              idx === stepIdx ? 'w-6 bg-amber-400' : 'w-2 bg-white/30 hover:bg-white/50'
                            }`}
                          />
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          stepIdx < steps.length - 1 ? handleStepSelect(stepIdx + 1) : handleStepSelect(0)
                        }
                        className="flex h-9 items-center gap-1 rounded-full bg-white/15 px-3 text-xs font-bold text-white hover:bg-white/25"
                      >
                        {stepIdx < steps.length - 1 ? (
                          <>
                            <span>Next</span>
                            <ChevronRight className="h-4 w-4" />
                          </>
                        ) : (
                          <>
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Replay</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>

            {/* "Change a Number" Interactive Formula Widget */}
            {lesson.formula && (
              <FormulaWidget
                formula={lesson.formula}
                onValuesChange={handleSliderValuesChange}
              />
            )}

            {/* Subtle model provenance footer */}
            <div className="text-center text-[10px] font-medium text-slate-400 pb-2">
              {lesson.model_id || 'BharatGen Patram 1.5'}
              {voice.sarvamAvailable ? ' • Voice: Sarvam AI (Saaras v3 + Bulbul v3)' : ' • Voice: Browser Fallback'}
              {lesson.inference_ms ? ` • ${(lesson.inference_ms / 1000).toFixed(1)}s` : ''}
            </div>
          </>
        )}
      </main>

      {/* Interruptible Voice Tutor Floating Dock */}
      {!lesson.abstained && (
        <VoiceTutorDock
          isSpeaking={voice.isSpeaking}
          isListening={voice.isListening}
          isMuted={voice.isMuted}
          voiceStage={voice.voiceStage}
          voiceLabel={voice.voiceLabel}
          activeTtsSource={voice.activeTtsSource}
          sarvamAvailable={voice.sarvamAvailable}
          voiceLang={voiceLang}
          sliderSummary={lesson.formula ? sliderSummary : null}
          pageSharpness={lesson.sharpness}
          transcript={voice.transcript}
          speechError={voice.speechError}
          thinking={thinking}
          lastQuestion={lastQuestion}
          tutorReply={tutorReply}
          onChangeVoiceLang={onChangeVoiceLang}
          onInterruptAndAsk={handleInterruptAndAsk}
          onStopListening={voice.stopListening}
          onSubmitQuestion={handleSubmitQuestion}
          onResumeLesson={handleResumeLesson}
          onToggleMute={voice.toggleMute}
          onDismissReply={() => setTutorReply(null)}
        />
      )}

      {/* 3-Question Grounded Quiz Drawer */}
      <QuizDrawer
        open={quizOpen}
        pageTitle={lesson.title}
        questions={lesson.quiz || []}
        onClose={() => setQuizOpen(false)}
      />
    </div>
  );
}
