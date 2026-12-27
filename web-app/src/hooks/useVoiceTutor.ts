import { useCallback, useEffect, useRef, useState } from 'react';
import { VoiceEngine, VoiceLangPref, VoiceStage } from '../types/pustak';
import { sarvamTts } from '../services/patramClient';

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function hasDevanagari(text: string): boolean {
  return /[\u0900-\u097F]/.test(text);
}

function pickBrowserVoice(
  voices: SpeechSynthesisVoice[],
  langPref: VoiceLangPref,
  text: string
): { voice: SpeechSynthesisVoice | null; langTag: string } {
  const wantsHindi =
    langPref === 'hi-IN' || (langPref === 'auto' && hasDevanagari(text));

  if (wantsHindi) {
    const hiIn = voices.find((v) => v.lang.toLowerCase().startsWith('hi-in'));
    const hiAny = voices.find((v) => v.lang.toLowerCase().startsWith('hi'));
    if (hiIn || hiAny) return { voice: hiIn || hiAny || null, langTag: 'hi-IN' };
  }

  const enIn = voices.find((v) => v.lang.toLowerCase().startsWith('en-in'));
  if (enIn) return { voice: enIn, langTag: 'en-IN' };

  const enGb = voices.find((v) => v.lang.toLowerCase().startsWith('en-gb'));
  if (enGb) return { voice: enGb, langTag: 'en-GB' };

  const enAny = voices.find((v) => v.lang.toLowerCase().startsWith('en'));
  return { voice: enAny || voices[0] || null, langTag: 'en-IN' };
}

function base64ToObjectUrl(base64: string, format = 'wav'): string {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const mime = format === 'mp3' ? 'audio/mpeg' : 'audio/wav';
  const blob = new Blob([bytes], { type: mime });
  return URL.createObjectURL(blob);
}

function pickSupportedAudioMime(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return '';
}

export interface UseVoiceTutorOptions {
  langPref: VoiceLangPref;
  voiceEngine: VoiceEngine;
  apiUrl: string;
  serverOnline: boolean;
  serverSarvamConfigured: boolean;
  sarvamApiKey: string;
}

export function useVoiceTutor({
  langPref,
  voiceEngine,
  apiUrl,
  serverOnline,
  serverSarvamConfigured,
  sarvamApiKey,
}: UseVoiceTutorOptions) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [voiceStage, setVoiceStage] = useState<VoiceStage>('idle');
  const [voiceLabel, setVoiceLabel] = useState('en-IN');
  const [activeTtsSource, setActiveTtsSource] = useState<'sarvam' | 'browser'>('browser');
  const [transcript, setTranscript] = useState('');
  const [speechError, setSpeechError] = useState<string | null>(null);

  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const speechTokenRef = useRef(0);

  const sttSupported = typeof window !== 'undefined' && getSpeechRecognitionCtor() !== null;
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const mediaRecorderSupported =
    typeof window !== 'undefined' &&
    typeof MediaRecorder !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia);

  const sarvamAvailable =
    voiceEngine === 'sarvam' &&
    serverOnline &&
    Boolean(apiUrl) &&
    (Boolean(sarvamApiKey.trim()) || serverSarvamConfigured);

  useEffect(() => {
    if (!ttsSupported) return;
    const syncVoices = () => {
      const list = window.speechSynthesis.getVoices();
      voicesRef.current = list;
      const picked = pickBrowserVoice(list, langPref, '');
      setVoiceLabel(picked.voice ? picked.voice.lang : picked.langTag);
    };
    syncVoices();
    window.speechSynthesis.addEventListener('voiceschanged', syncVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', syncVoices);
    };
  }, [ttsSupported, langPref]);

  const cleanupAudioElement = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current.src = '';
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
  }, []);

  const stopSpeaking = useCallback(() => {
    speechTokenRef.current += 1;
    cleanupAudioElement();
    if (ttsSupported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setVoiceStage((prev) => (prev === 'speaking' ? 'idle' : prev));
  }, [cleanupAudioElement, ttsSupported]);

  const stopMediaStream = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore already stopped
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    setIsListening(false);
    setVoiceStage((prev) => (prev === 'listening' ? 'idle' : prev));
  }, []);

  const speakWithBrowser = useCallback(
    (text: string, token: number, onEnd?: () => void) => {
      if (!ttsSupported || !text.trim()) {
        onEnd?.();
        return;
      }
      const utterance = new SpeechSynthesisUtterance(text);
      const picked = pickBrowserVoice(voicesRef.current, langPref, text);
      if (picked.voice) {
        utterance.voice = picked.voice;
        setVoiceLabel(picked.voice.lang);
      } else {
        setVoiceLabel(picked.langTag);
      }
      utterance.lang = picked.langTag;
      utterance.rate = 0.98;
      utterance.pitch = 1.0;

      utterance.onstart = () => {
        if (token === speechTokenRef.current) {
          setActiveTtsSource('browser');
          setIsSpeaking(true);
          setVoiceStage('speaking');
        }
      };
      utterance.onend = () => {
        if (token === speechTokenRef.current) {
          setIsSpeaking(false);
          setVoiceStage('idle');
          onEnd?.();
        }
      };
      utterance.onerror = () => {
        if (token === speechTokenRef.current) {
          setIsSpeaking(false);
          setVoiceStage('idle');
        }
      };

      setActiveTtsSource('browser');
      setIsSpeaking(true);
      setVoiceStage('speaking');
      window.speechSynthesis.speak(utterance);
    },
    [ttsSupported, langPref]
  );

  const playBase64Audio = useCallback(
    (base64: string, format = 'wav', onEnd?: () => void): boolean => {
      if (!base64 || isMuted) return false;
      stopSpeaking();
      const token = speechTokenRef.current;

      try {
        const objectUrl = base64ToObjectUrl(base64, format);
        audioUrlRef.current = objectUrl;
        const audio = audioRef.current || new Audio();
        audioRef.current = audio;
        audio.src = objectUrl;

        audio.onended = () => {
          if (token === speechTokenRef.current) {
            cleanupAudioElement();
            setIsSpeaking(false);
            setVoiceStage('idle');
            onEnd?.();
          }
        };
        audio.onerror = () => {
          if (token === speechTokenRef.current) {
            cleanupAudioElement();
            setIsSpeaking(false);
            setVoiceStage('idle');
          }
        };

        setActiveTtsSource('sarvam');
        setIsSpeaking(true);
        setVoiceStage('speaking');
        audio.play().catch(() => {
          if (token === speechTokenRef.current) {
            cleanupAudioElement();
            setIsSpeaking(false);
            setVoiceStage('idle');
          }
        });
        return true;
      } catch {
        cleanupAudioElement();
        return false;
      }
    },
    [isMuted, stopSpeaking, cleanupAudioElement]
  );

  const speak = useCallback(
    (text: string, onEnd?: () => void) => {
      stopSpeaking();
      if (isMuted || !text.trim()) {
        onEnd?.();
        return;
      }
      const token = speechTokenRef.current;

      if (sarvamAvailable) {
        const resolvedLang: 'en-IN' | 'hi-IN' =
          langPref === 'hi-IN' || (langPref === 'auto' && hasDevanagari(text)) ? 'hi-IN' : 'en-IN';
        setActiveTtsSource('sarvam');
        setVoiceLabel(resolvedLang === 'hi-IN' ? 'Bulbul v4 (HI)' : 'Bulbul v4 (EN)');

        sarvamTts({
          text,
          languageCode: resolvedLang,
          apiUrl,
          sarvamApiKey,
        })
          .then((res) => {
            if (token !== speechTokenRef.current) return;
            if (res.audio_base64 && playBase64Audio(res.audio_base64, res.format || 'wav', onEnd)) {
              return;
            }
            speakWithBrowser(text, token, onEnd);
          })
          .catch(() => {
            if (token !== speechTokenRef.current) return;
            // Graceful fallback to browser speechSynthesis
            speakWithBrowser(text, token, onEnd);
          });
        return;
      }

      speakWithBrowser(text, token, onEnd);
    },
    [
      stopSpeaking,
      isMuted,
      sarvamAvailable,
      langPref,
      apiUrl,
      sarvamApiKey,
      playBase64Audio,
      speakWithBrowser,
    ]
  );

  /** Records student mic via MediaRecorder (audio/webm) for Sarvam Saaras v4 pipeline. */
  const startRecording = useCallback(
    async (onAudioReady: (blob: Blob) => void) => {
      // Immediate barge-in: pause HTMLAudioElement & cancel Web Speech before recording
      stopSpeaking();
      stopListening();
      stopMediaStream();
      setSpeechError(null);
      setTranscript('');

      if (!mediaRecorderSupported) {
        setSpeechError('Audio recording is not supported in this browser — type your question below.');
        return false;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;

        const mimeType = pickSupportedAudioMime();
        const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
        const chunks: BlobPart[] = [];

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) chunks.push(ev.data);
        };

        recorder.onstop = () => {
          stopMediaStream();
          mediaRecorderRef.current = null;
          setIsListening(false);
          if (chunks.length > 0) {
            const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
            onAudioReady(blob);
          } else {
            setVoiceStage('idle');
            setSpeechError('No audio captured — tap Interrupt & Ask again.');
          }
        };

        recorder.onerror = () => {
          stopMediaStream();
          mediaRecorderRef.current = null;
          setIsListening(false);
          setVoiceStage('idle');
          setSpeechError('Microphone recording error — try typing your question.');
        };

        mediaRecorderRef.current = recorder;
        setIsListening(true);
        setVoiceStage('listening');
        recorder.start();
        return true;
      } catch {
        setSpeechError('Mic permission blocked — you can type your question below.');
        setIsListening(false);
        setVoiceStage('idle');
        return false;
      }
    },
    [stopSpeaking, stopListening, stopMediaStream, mediaRecorderSupported]
  );

  /** Fallback browser Web Speech STT when Sarvam is unavailable or user selects Browser Fallback. */
  const startListening = useCallback(
    (onFinalTranscript: (text: string) => void) => {
      stopSpeaking();
      stopListening();
      setSpeechError(null);
      setTranscript('');

      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        setSpeechError('Voice mic not supported in this browser — type your question below.');
        return;
      }

      const rec = new Ctor();
      rec.lang = langPref === 'hi-IN' ? 'hi-IN' : 'en-IN';
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.continuous = false;

      let latestText = '';
      let finalized = false;

      rec.onresult = (event) => {
        let combined = '';
        for (let i = 0; i < event.results.length; i += 1) {
          combined += event.results[i][0].transcript;
        }
        latestText = combined.trim();
        setTranscript(latestText);
      };

      rec.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setSpeechError('Mic permission blocked — you can type your question instead.');
        } else if (event.error === 'no-speech') {
          setSpeechError('No speech heard — tap mic again or type below.');
        } else if (event.error !== 'aborted') {
          setSpeechError(`Mic error (${event.error}) — try typing below.`);
        }
        setIsListening(false);
        setVoiceStage('idle');
      };

      rec.onend = () => {
        setIsListening(false);
        setVoiceStage('idle');
        recognitionRef.current = null;
        if (!finalized && latestText) {
          finalized = true;
          onFinalTranscript(latestText);
        }
      };

      recognitionRef.current = rec;
      setIsListening(true);
      setVoiceStage('listening');
      try {
        rec.start();
      } catch {
        setIsListening(false);
        setVoiceStage('idle');
        setSpeechError('Could not start microphone — try typing your question.');
      }
    },
    [langPref, stopSpeaking, stopListening]
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      if (!prev) stopSpeaking();
      return !prev;
    });
  }, [stopSpeaking]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      stopListening();
      stopMediaStream();
    };
  }, [stopSpeaking, stopListening, stopMediaStream]);

  return {
    isSpeaking,
    isListening,
    isMuted,
    voiceStage,
    setVoiceStage,
    voiceLabel,
    activeTtsSource,
    sarvamAvailable,
    transcript,
    setTranscript,
    speechError,
    sttSupported,
    ttsSupported,
    mediaRecorderSupported,
    speak,
    playBase64Audio,
    stopSpeaking,
    startRecording,
    startListening,
    stopListening,
    toggleMute,
    clearSpeechError: () => setSpeechError(null),
  };
}
