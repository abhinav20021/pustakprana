export interface LessonStep {
  id: string;
  label: string;
  narration: string;
  highlight_node: string;
  card_text: string;
  anchor_y?: number;
}

export interface FormulaVariable {
  symbol: string;
  label: string;
  unit: string;
  default: number;
  min: number;
  max: number;
  step: number;
}

export interface FormulaOutput {
  symbol: string;
  label: string;
  unit: string;
  expression: string;
  max_bar: number;
}

export interface FormulaSpec {
  name: string;
  expression_latex: string;
  variables: FormulaVariable[];
  output: FormulaOutput;
  tip?: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correct_index: number;
  explanation: string;
}

export type BuiltinDiagramKind = 'ohms-law' | 'double-circulation';

export interface PageLesson {
  abstained: boolean;
  abstention_reason: string | null;
  title?: string;
  subject?: string;
  diagram_type?: 'svg-builtin' | 'mermaid';
  builtin_diagram?: BuiltinDiagramKind;
  detected_text?: string;
  steps?: LessonStep[];
  mermaid_diagram?: string;
  formula?: FormulaSpec | null;
  quiz?: QuizQuestion[];
  model_id?: string;
  inference_ms?: number;
  sharpness?: number;
  is_demo?: boolean;
}

export interface AskTutorResponse {
  abstained: boolean;
  abstention_reason: string | null;
  answer: string;
  grounded_quote?: string | null;
  model_id?: string;
  inference_ms?: number;
  is_demo?: boolean;
  voice_source?: 'sarvam' | 'browser';
}

export interface VoiceAskLiveResponse extends AskTutorResponse {
  transcript: string;
  language_code?: string;
  audio_base64?: string;
  format?: string;
  speaker?: string;
}

export interface HealthStatus {
  online: boolean;
  url: string;
  model_id?: string;
  device?: string;
  vram_gb?: number;
  latency_ms?: number;
  sarvam_configured?: boolean;
  error?: string;
}

export type VoiceLangPref = 'auto' | 'en-IN' | 'hi-IN';
export type VoiceEngine = 'sarvam' | 'browser';
export type VoiceStage = 'idle' | 'listening' | 'transcribing' | 'thinking' | 'speaking';

export interface AppSettings {
  apiUrl: string;
  voiceLang: VoiceLangPref;
  voiceEngine: VoiceEngine;
  sarvamApiKey: string;
}

export interface SamplePageItem {
  id: 'physics' | 'biology' | 'blurry';
  shortLabel: string;
  title: string;
  subject: string;
  badge: string;
  dataUrl: string;
  lesson: PageLesson;
}
