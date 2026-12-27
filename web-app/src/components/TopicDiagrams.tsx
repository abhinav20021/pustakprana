import { BuiltinDiagramKind, LessonStep } from '../types/pustak';

export type VisualSceneKind =
  | BuiltinDiagramKind
  | 'water-cycle'
  | 'photosynthesis'
  | 'newton-force'
  | 'ph-scale';

/**
 * Picks a rich animated SVG illustration when a live Patram scan matches a core
 * textbook concept. Every step highlight & click still binds strictly to the
 * live steps returned by Patram 1.5.
 */
export function detectVisualScene(
  builtinKind: BuiltinDiagramKind | undefined,
  title = '',
  detectedText = '',
  steps: LessonStep[] = []
): VisualSceneKind | undefined {
  if (builtinKind) return builtinKind;

  const haystack = [
    title,
    detectedText,
    ...steps.map((s) => `${s.label} ${s.card_text}`),
  ]
    .join(' ')
    .toLowerCase();

  if (/\b(water cycle|hydrologic|evaporation.*condensation|condensation.*precipitation)\b/.test(haystack)) {
    return 'water-cycle';
  }
  if (/\b(photosynthesis|chlorophyll|stomata.*sunlight|glucose.*oxygen)\b/.test(haystack)) {
    return 'photosynthesis';
  }
  if (/\b(ohm'?s law|v\s*=\s*i\s*[*×]?\s*r|resistor.*voltmeter|electric circuit.*ammeter)\b/.test(haystack)) {
    return 'ohms-law';
  }
  if (/\b(double circulation|human heart|atrium|ventricle|pulmonary.*systemic)\b/.test(haystack)) {
    return 'double-circulation';
  }
  if (/\b(newton'?s second law|f\s*=\s*m\s*[*×]?\s*a|force.*acceleration.*mass)\b/.test(haystack)) {
    return 'newton-force';
  }
  if (/\b(ph scale|acid.*base.*neutral|litmus.*ph)\b/.test(haystack)) {
    return 'ph-scale';
  }
  return undefined;
}

/** Matches a live Patram step index/key against keywords for a visual scene zone. */
function findMatchingStep(steps: LessonStep[], keywords: RegExp, fallbackIdx: number): LessonStep | undefined {
  const matched = steps.find((s) => keywords.test(`${s.label} ${s.card_text} ${s.narration}`));
  return matched || steps[fallbackIdx];
}

function isZoneActive(
  activeNode: string | undefined,
  matchedStep: LessonStep | undefined,
  directKeys: string[]
): boolean {
  if (!activeNode) return false;
  if (matchedStep && matchedStep.highlight_node === activeNode) return true;
  return directKeys.includes(activeNode);
}

const activeGlow = (active: boolean, color = 'rgba(251,191,36,0.95)') =>
  active ? { filter: `drop-shadow(0 0 10px ${color})` } : undefined;

export function WaterCycleSvg({
  steps,
  activeNode,
  onSelectNode,
}: {
  steps: LessonStep[];
  activeNode?: string;
  onSelectNode?: (n: string) => void;
}) {
  const sunEvapStep = findMatchingStep(steps, /sun|solar|evap|transpir|vapor|ocean/i, 0);
  const condStep = findMatchingStep(steps, /condens|cloud|cool/i, 1);
  const precipStep = findMatchingStep(steps, /precip|rain|snow|runoff|river|infiltrat|ground/i, 2);

  const evapOn = isZoneActive(activeNode, sunEvapStep, ['A', 'sun', 'evaporation']);
  const condOn = isZoneActive(activeNode, condStep, ['B', 'cloud', 'condensation']);
  const precipOn = isZoneActive(activeNode, precipStep, ['C', 'rain', 'precipitation', 'runoff']);

  const pick = (step: LessonStep | undefined, fallback: string) =>
    onSelectNode?.(step?.highlight_node || fallback);

  return (
    <svg viewBox="0 0 360 198" className="w-full h-auto overflow-visible" role="img" aria-label="Animated Water Cycle diagram">
      <defs>
        <linearGradient id="wcSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0f172a" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#1e3a5f" stopOpacity="0.35" />
        </linearGradient>
        <linearGradient id="wcSea" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#0284c7" />
          <stop offset="100%" stopColor="#0369a1" />
        </linearGradient>
        <linearGradient id="wcLand" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#15803d" />
          <stop offset="100%" stopColor="#14532d" />
        </linearGradient>
        <radialGradient id="wcSun" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="70%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Sky backdrop */}
      <rect x="0" y="0" width="360" height="198" rx="14" fill="url(#wcSky)" />

      {/* Ground / mountain / ocean silhouette */}
      <path d="M168 156 Q210 132 252 108 L296 58 L334 94 L360 76 L360 198 L168 198 Z" fill="url(#wcLand)" opacity="0.92" />
      <path d="M276 81 L296 58 L314 78 L302 74 L294 82 L286 76 Z" fill="#e2e8f0" opacity="0.92" />
      <path d="M0 148 Q45 142 90 148 T180 148 L180 198 L0 198 Z" fill="url(#wcSea)" />
      {/* Soil & groundwater flow layer */}
      <path d="M170 166 Q260 158 360 164 L360 198 L170 198 Z" fill="#78350f" opacity="0.88" />
      <path d="M150 182 Q245 184 352 178" fill="none" stroke="#38bdf8" strokeWidth="3.5" strokeDasharray="7 5" className="animate-flow-dash" opacity="0.85" />
      <path d="M148 182 L156 177 M148 182 L156 187" stroke="#38bdf8" strokeWidth="2.4" strokeLinecap="round" />

      {/* Surface runoff river */}
      <path
        d="M286 92 Q256 118 232 132 T174 152"
        fill="none"
        stroke={precipOn ? '#7dd3fc' : '#38bdf8'}
        strokeWidth={precipOn ? 5 : 4}
        strokeLinecap="round"
        strokeDasharray="8 5"
        className="animate-flow-dash"
      />

      {/* Zone 1: Sun + Evaporation */}
      <g onClick={() => pick(sunEvapStep, 'A')} style={activeGlow(evapOn)} className="cursor-pointer">
        <circle cx="54" cy="44" r="32" fill="url(#wcSun)" opacity={evapOn ? 0.55 : 0.3} className="animate-soft-pulse" />
        <circle cx="54" cy="44" r="18" fill="#fbbf24" stroke={evapOn ? '#fef08a' : '#f59e0b'} strokeWidth={evapOn ? 2.5 : 1.5} />
        {/* Sun rays */}
        <path d="M74 56 L100 76 M68 64 L82 90 M80 46 L112 52" stroke="#fde047" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="4 4" className="animate-flow-dash" />
        {/* Rising evaporation waves */}
        <path d="M36 140 Q30 128 36 116 T36 92" fill="none" stroke={evapOn ? '#fde68a' : '#7dd3fc'} strokeWidth={evapOn ? 3.2 : 2.5} strokeLinecap="round" strokeDasharray="6 5" className="animate-flow-dash-up" />
        <path d="M64 140 Q58 128 64 116 T64 92" fill="none" stroke={evapOn ? '#fde68a' : '#7dd3fc'} strokeWidth={evapOn ? 3.2 : 2.5} strokeLinecap="round" strokeDasharray="6 5" className="animate-flow-dash-up" />
        <path d="M92 140 Q86 128 92 116 T92 92" fill="none" stroke={evapOn ? '#fde68a' : '#7dd3fc'} strokeWidth={evapOn ? 3.2 : 2.5} strokeLinecap="round" strokeDasharray="6 5" className="animate-flow-dash-up" />
        <rect x="14" y="156" width="114" height="20" rx="10" fill={evapOn ? '#78350f' : 'rgba(15,23,42,0.82)'} stroke={evapOn ? '#fbbf24' : 'rgba(125,211,252,0.5)'} strokeWidth={evapOn ? 2 : 1} />
        <text x="71" y="169" fill={evapOn ? '#fef3c7' : '#e0f2fe'} fontSize="10" fontWeight="800" textAnchor="middle">
          1. Evaporation
        </text>
      </g>

      {/* Vapor arc to Cloud */}
      <path d="M100 84 Q124 62 150 54" fill="none" stroke="#bae6fd" strokeWidth="2.2" strokeDasharray="5 4" className="animate-flow-dash" opacity="0.85" />

      {/* Zone 2: Condensation Cloud */}
      <g onClick={() => pick(condStep, 'B')} style={activeGlow(condOn, 'rgba(251,191,36,0.95)')} className="cursor-pointer">
        <g className="animate-cloud-drift">
          <ellipse cx="176" cy="52" rx="36" ry="18" fill={condOn ? '#fef3c7' : '#e2e8f0'} stroke={condOn ? '#fbbf24' : '#94a3b8'} strokeWidth={condOn ? 2.5 : 1.2} />
          <circle cx="158" cy="44" r="16" fill={condOn ? '#fef3c7' : '#f1f5f9'} />
          <circle cx="182" cy="36" r="19" fill={condOn ? '#fef9c3' : '#f8fafc'} />
          <circle cx="201" cy="46" r="14" fill={condOn ? '#fef3c7' : '#e2e8f0'} />
        </g>
        <rect x="128" y="76" width="102" height="20" rx="10" fill={condOn ? '#78350f' : 'rgba(15,23,42,0.82)'} stroke={condOn ? '#fbbf24' : 'rgba(226,232,240,0.45)'} strokeWidth={condOn ? 2 : 1} />
        <text x="179" y="89" fill={condOn ? '#fef3c7' : '#f8fafc'} fontSize="10" fontWeight="800" textAnchor="middle">
          2. Condensation
        </text>
      </g>

      {/* Wind drift arrow to rain cloud */}
      <path d="M214 44 L244 44" fill="none" stroke="#93c5fd" strokeWidth="2.4" strokeDasharray="5 4" className="animate-flow-dash" />

      {/* Zone 3: Precipitation (rain & runoff) */}
      <g onClick={() => pick(precipStep, 'C')} style={activeGlow(precipOn, 'rgba(251,191,36,0.95)')} className="cursor-pointer">
        <g>
          <ellipse cx="288" cy="40" rx="40" ry="17" fill={precipOn ? '#cbd5e1' : '#94a3b8'} stroke={precipOn ? '#fbbf24' : '#64748b'} strokeWidth={precipOn ? 2.5 : 1.2} />
          <circle cx="268" cy="34" r="14" fill={precipOn ? '#cbd5e1' : '#94a3b8'} />
          <circle cx="292" cy="28" r="16" fill={precipOn ? '#e2e8f0' : '#cbd5e1'} />
          <circle cx="312" cy="36" r="13" fill={precipOn ? '#cbd5e1' : '#94a3b8'} />
        </g>
        {/* Falling animated raindrops */}
        {[262, 276, 290, 304, 318].map((rx, i) => (
          <line
            key={rx}
            x1={rx}
            y1={56 + (i % 2) * 5}
            x2={rx - 4}
            y2={74 + (i % 2) * 5}
            stroke={precipOn ? '#fde047' : '#38bdf8'}
            strokeWidth="2.6"
            strokeLinecap="round"
            className={i % 2 === 0 ? 'animate-rain-1' : 'animate-rain-2'}
          />
        ))}
        <rect x="236" y="132" width="114" height="20" rx="10" fill={precipOn ? '#78350f' : 'rgba(15,23,42,0.82)'} stroke={precipOn ? '#fbbf24' : 'rgba(56,189,248,0.5)'} strokeWidth={precipOn ? 2 : 1} />
        <text x="293" y="145" fill={precipOn ? '#fef3c7' : '#e0f2fe'} fontSize="10" fontWeight="800" textAnchor="middle">
          3. Rain &amp; Runoff
        </text>
      </g>

      <text x="255" y="191" fill="#bae6fd" fontSize="9" fontWeight="700" textAnchor="middle">
        Groundwater flow → Ocean
      </text>
    </svg>
  );
}

export function PhotosynthesisSvg({
  steps,
  activeNode,
  onSelectNode,
}: {
  steps: LessonStep[];
  activeNode?: string;
  onSelectNode?: (n: string) => void;
}) {
  const lightStep = findMatchingStep(steps, /sun|light|energy|chlorophyll/i, 0);
  const inputStep = findMatchingStep(steps, /water|co2|carbon|root|stomata/i, 1);
  const outStep = findMatchingStep(steps, /glucose|sugar|oxygen|o2|food/i, 2);

  const lOn = isZoneActive(activeNode, lightStep, ['A']);
  const iOn = isZoneActive(activeNode, inputStep, ['B']);
  const oOn = isZoneActive(activeNode, outStep, ['C']);

  return (
    <svg viewBox="0 0 360 190" className="w-full h-auto overflow-visible" role="img" aria-label="Animated Photosynthesis diagram">
      <rect x="0" y="0" width="360" height="190" rx="14" fill="rgba(15,23,42,0.55)" />
      {/* Soil */}
      <rect x="0" y="152" width="360" height="38" rx="0" fill="#78350f" opacity="0.72" />

      {/* Plant stem + leaf */}
      <path d="M180 156 L180 96" stroke="#22c55e" strokeWidth="7" strokeLinecap="round" />
      <path d="M180 112 Q128 112 104 78 Q144 68 180 98 Z" fill="#16a34a" stroke={iOn ? '#fbbf24' : '#4ade80'} strokeWidth={iOn ? 3 : 1.5} />
      <path d="M180 104 Q236 106 258 72 Q216 62 180 92 Z" fill="#15803d" stroke={oOn ? '#fbbf24' : '#4ade80'} strokeWidth={oOn ? 3 : 1.5} />

      {/* Zone 1: Sunlight */}
      <g onClick={() => onSelectNode?.(lightStep?.highlight_node || 'A')} style={activeGlow(lOn)} className="cursor-pointer">
        <circle cx="52" cy="40" r="20" fill="#fbbf24" className="animate-soft-pulse" />
        <path d="M74 48 L128 74 M68 58 L112 88" stroke="#fde047" strokeWidth="3" strokeDasharray="6 5" className="animate-flow-dash" strokeLinecap="round" />
        <text x="52" y="80" fill="#fde68a" fontSize="10" fontWeight="800" textAnchor="middle">Sunlight</text>
      </g>

      {/* Zone 2: Water + CO2 */}
      <g onClick={() => onSelectNode?.(inputStep?.highlight_node || 'B')} style={activeGlow(iOn)} className="cursor-pointer">
        <path d="M180 176 L180 114" stroke="#38bdf8" strokeWidth="3.5" strokeDasharray="6 5" className="animate-flow-dash-up" />
        <text x="180" y="181" fill="#bae6fd" fontSize="10" fontWeight="800" textAnchor="middle">H₂O (roots) + CO₂ (stomata)</text>
      </g>

      {/* Zone 3: Oxygen + Glucose */}
      <g onClick={() => onSelectNode?.(outStep?.highlight_node || 'C')} style={activeGlow(oOn)} className="cursor-pointer">
        <path d="M242 66 Q272 48 304 38" fill="none" stroke="#86efac" strokeWidth="3" strokeDasharray="6 5" className="animate-flow-dash" />
        <circle cx="312" cy="36" r="14" fill="#065f46" stroke="#6ee7b7" strokeWidth="2" />
        <text x="312" y="40" fill="#ecfdf5" fontSize="10" fontWeight="800" textAnchor="middle">O₂</text>
        <rect x="242" y="114" width="102" height="24" rx="12" fill={oOn ? '#78350f' : '#14532d'} stroke={oOn ? '#fbbf24' : '#4ade80'} strokeWidth="2" />
        <text x="293" y="129" fill="#fef3c7" fontSize="10" fontWeight="800" textAnchor="middle">Glucose (Food)</text>
      </g>
    </svg>
  );
}

export function NewtonForceSvg({
  steps,
  activeNode,
  onSelectNode,
}: {
  steps: LessonStep[];
  activeNode?: string;
  onSelectNode?: (n: string) => void;
}) {
  const fStep = findMatchingStep(steps, /force|push|pull|f\b/i, 0);
  const mStep = findMatchingStep(steps, /mass|weight|block|m\b/i, 1);
  const aStep = findMatchingStep(steps, /accel|speed|move|a\b/i, 2);

  return (
    <svg viewBox="0 0 360 165" className="w-full h-auto overflow-visible" role="img" aria-label="Animated Newton Force diagram">
      <rect x="0" y="0" width="360" height="165" rx="14" fill="rgba(15,23,42,0.55)" />
      <line x1="20" y1="126" x2="340" y2="126" stroke="#64748b" strokeWidth="3" strokeDasharray="10 6" className="animate-flow-dash" />

      {/* Force arrow */}
      <g onClick={() => onSelectNode?.(fStep?.highlight_node || 'A')} style={activeGlow(isZoneActive(activeNode, fStep, ['A']))} className="cursor-pointer">
        <path d="M28 92 L126 92" stroke="#f59e0b" strokeWidth="6" strokeDasharray="10 6" className="animate-flow-dash" strokeLinecap="round" />
        <path d="M116 78 L138 92 L116 106 Z" fill="#fbbf24" />
        <text x="76" y="74" fill="#fde68a" fontSize="12" fontWeight="800" textAnchor="middle">Force (F)</text>
      </g>

      {/* Mass block */}
      <g onClick={() => onSelectNode?.(mStep?.highlight_node || 'B')} style={activeGlow(isZoneActive(activeNode, mStep, ['B']))} className="cursor-pointer">
        <rect x="142" y="58" width="84" height="66" rx="12" fill="#1e293b" stroke="#38bdf8" strokeWidth="3" />
        <text x="184" y="96" fill="#e0f2fe" fontSize="15" fontWeight="800" textAnchor="middle">Mass (m)</text>
      </g>

      {/* Acceleration vector */}
      <g onClick={() => onSelectNode?.(aStep?.highlight_node || 'C')} style={activeGlow(isZoneActive(activeNode, aStep, ['C']))} className="cursor-pointer">
        <path d="M238 92 L322 92" stroke="#34d399" strokeWidth="5" strokeDasharray="8 5" className="animate-flow-dash" strokeLinecap="round" />
        <path d="M312 80 L332 92 L312 104 Z" fill="#34d399" />
        <text x="284" y="74" fill="#a7f3d0" fontSize="11.5" fontWeight="800" textAnchor="middle">Accel (a)</text>
      </g>
    </svg>
  );
}

export function PhScaleSvg({
  steps,
  activeNode,
  onSelectNode,
}: {
  steps: LessonStep[];
  activeNode?: string;
  onSelectNode?: (n: string) => void;
}) {
  const acidStep = findMatchingStep(steps, /acid|0|1|2|lemon|sour/i, 0);
  const neutStep = findMatchingStep(steps, /neutral|7|water/i, 1);
  const baseStep = findMatchingStep(steps, /base|alkal|14|soap/i, 2);

  return (
    <svg viewBox="0 0 360 140" className="w-full h-auto overflow-visible" role="img" aria-label="Animated pH Scale diagram">
      <defs>
        <linearGradient id="phGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="35%" stopColor="#f59e0b" />
          <stop offset="50%" stopColor="#22c55e" />
          <stop offset="75%" stopColor="#3b82f6" />
          <stop offset="100%" stopColor="#7c3aed" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="360" height="140" rx="14" fill="rgba(15,23,42,0.55)" />
      <rect x="24" y="54" width="312" height="28" rx="14" fill="url(#phGrad)" stroke="rgba(255,255,255,0.25)" strokeWidth="2" />

      <g onClick={() => onSelectNode?.(acidStep?.highlight_node || 'A')} style={activeGlow(isZoneActive(activeNode, acidStep, ['A']))} className="cursor-pointer">
        <circle cx="52" cy="68" r="10" fill="#fff" className={isZoneActive(activeNode, acidStep, ['A']) ? 'animate-soft-pulse' : ''} opacity="0.9" />
        <text x="64" y="42" fill="#fca5a5" fontSize="11" fontWeight="800" textAnchor="middle">Acidic (0–6)</text>
        <text x="34" y="102" fill="#fca5a5" fontSize="11" fontWeight="700">pH 0</text>
      </g>

      <g onClick={() => onSelectNode?.(neutStep?.highlight_node || 'B')} style={activeGlow(isZoneActive(activeNode, neutStep, ['B']))} className="cursor-pointer">
        <circle cx="180" cy="68" r="11" fill="#fff" stroke="#14532d" strokeWidth="3" />
        <text x="180" y="42" fill="#86efac" fontSize="11" fontWeight="800" textAnchor="middle">Neutral (7)</text>
        <text x="180" y="102" fill="#86efac" fontSize="11" fontWeight="700" textAnchor="middle">pH 7</text>
      </g>

      <g onClick={() => onSelectNode?.(baseStep?.highlight_node || 'C')} style={activeGlow(isZoneActive(activeNode, baseStep, ['C']))} className="cursor-pointer">
        <circle cx="308" cy="68" r="10" fill="#fff" opacity="0.9" />
        <text x="296" y="42" fill="#c4b5fd" fontSize="11" fontWeight="800" textAnchor="middle">Basic (8–14)</text>
        <text x="330" y="102" fill="#c4b5fd" fontSize="11" fontWeight="700" textAnchor="end">pH 14</text>
      </g>
    </svg>
  );
}
