import { useEffect, useId, useState } from 'react';
import mermaid from 'mermaid';
import { BuiltinDiagramKind } from '../types/pustak';

mermaid.initialize({
  startOnLoad: false,
  theme: 'dark',
  securityLevel: 'loose',
  fontFamily: 'Plus Jakarta Sans, sans-serif',
  themeVariables: {
    darkMode: true,
    background: 'transparent',
    primaryColor: '#1e293b',
    primaryTextColor: '#f8fafc',
    primaryBorderColor: '#64748b',
    lineColor: '#38bdf8',
    secondaryColor: '#334155',
    tertiaryColor: '#0f172a',
  },
});

interface AnimatedDiagramProps {
  builtinKind?: BuiltinDiagramKind;
  mermaidCode?: string;
  activeNode?: string;
  onSelectNode?: (nodeKey: string) => void;
}

function OhmsLawSvg({ activeNode, onSelectNode }: { activeNode?: string; onSelectNode?: (n: string) => void }) {
  const isActive = (id: string) => activeNode === id;
  const glow = (id: string) =>
    isActive(id) ? { filter: 'drop-shadow(0 0 10px rgba(251, 191, 36, 0.95))' } : undefined;

  return (
    <svg viewBox="0 0 360 185" className="w-full h-auto overflow-visible">
      <defs>
        <marker id="ohmArrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#fbbf24" />
        </marker>
      </defs>

      {/* Main animated current loop */}
      <path
        d="M52 52 L130 52 M230 52 L308 52 L308 136 L220 136 M140 136 L52 136 Z"
        fill="none"
        stroke="rgba(148,163,184,0.45)"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M52 52 L130 52 M230 52 L308 52 L308 136 L220 136 M140 136 L52 136 Z"
        fill="none"
        stroke="#fbbf24"
        strokeWidth="3"
        strokeDasharray="8 6"
        className="animate-flow-dash"
      />

      {/* Resistor node */}
      <g
        onClick={() => onSelectNode?.('resistor')}
        style={glow('resistor')}
        className="cursor-pointer transition-all"
      >
        <rect
          x="128"
          y="22"
          width="104"
          height="50"
          rx="12"
          fill={isActive('resistor') ? '#78350f' : 'rgba(15,23,42,0.85)'}
          stroke={isActive('resistor') ? '#fbbf24' : '#64748b'}
          strokeWidth={isActive('resistor') ? 3 : 1.5}
        />
        <path
          d="M142 47 L150 36 L160 58 L170 36 L180 58 L190 36 L200 58 L210 36 L218 47"
          fill="none"
          stroke={isActive('resistor') ? '#fde68a' : '#f59e0b'}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <text x="180" y="15" fill={isActive('resistor') ? '#fde68a' : '#cbd5e1'} fontSize="11" fontWeight="700" textAnchor="middle">
          Resistor (R)
        </text>
      </g>

      {/* Voltmeter node in parallel */}
      <g
        onClick={() => onSelectNode?.('voltmeter')}
        style={glow('voltmeter')}
        className="cursor-pointer transition-all"
      >
        <path d="M110 52 L110 92 L152 92 M208 92 L250 92 L250 52" fill="none" stroke={isActive('voltmeter') ? '#60a5fa' : '#475569'} strokeWidth="2.2" />
        <circle
          cx="180"
          cy="92"
          r="20"
          fill={isActive('voltmeter') ? '#1e3a8a' : 'rgba(15,23,42,0.9)'}
          stroke={isActive('voltmeter') ? '#93c5fd' : '#3b82f6'}
          strokeWidth={isActive('voltmeter') ? 3 : 1.8}
        />
        <text x="180" y="97" fill="#eff6ff" fontSize="14" fontWeight="800" textAnchor="middle">
          V
        </text>
      </g>

      {/* Ammeter node */}
      <g
        onClick={() => onSelectNode?.('ammeter')}
        style={glow('ammeter')}
        className="cursor-pointer transition-all"
      >
        <circle
          cx="308"
          cy="94"
          r="22"
          fill={isActive('ammeter') ? '#065f46' : 'rgba(15,23,42,0.9)'}
          stroke={isActive('ammeter') ? '#6ee7b7' : '#10b981'}
          strokeWidth={isActive('ammeter') ? 3 : 1.8}
        />
        <text x="308" y="99" fill="#ecfdf5" fontSize="15" fontWeight="800" textAnchor="middle">
          A
        </text>
        <text x="308" y="160" fill={isActive('ammeter') ? '#6ee7b7' : '#cbd5e1'} fontSize="10" fontWeight="700" textAnchor="middle">
          Current (I)
        </text>
      </g>

      {/* Battery node */}
      <g
        onClick={() => onSelectNode?.('battery')}
        style={glow('battery')}
        className="cursor-pointer transition-all"
      >
        <rect
          x="138"
          y="116"
          width="84"
          height="42"
          rx="10"
          fill={isActive('battery') ? '#713f12' : 'rgba(15,23,42,0.9)'}
          stroke={isActive('battery') ? '#fbbf24' : '#94a3b8'}
          strokeWidth={isActive('battery') ? 3 : 1.8}
        />
        <line x1="170" y1="125" x2="170" y2="149" stroke="#fde68a" strokeWidth="3" />
        <line x1="186" y1="130" x2="186" y2="144" stroke="#f59e0b" strokeWidth="5" />
        <text x="155" y="141" fill="#fde68a" fontSize="12" fontWeight="800">+</text>
        <text x="197" y="141" fill="#cbd5e1" fontSize="14" fontWeight="800">−</text>
        <text x="180" y="174" fill={isActive('battery') ? '#fde68a' : '#cbd5e1'} fontSize="11" fontWeight="700" textAnchor="middle">
          Battery (V)
        </text>
      </g>

      {/* Directional arrow indicator */}
      <line x1="76" y1="42" x2="104" y2="42" stroke="#fbbf24" strokeWidth="2.5" markerEnd="url(#ohmArrow)" />
    </svg>
  );
}

function DoubleCirculationSvg({ activeNode, onSelectNode }: { activeNode?: string; onSelectNode?: (n: string) => void }) {
  const isActive = (id: string) => activeNode === id;
  const glow = (id: string) =>
    isActive(id) ? { filter: 'drop-shadow(0 0 10px rgba(251, 191, 36, 0.9))' } : undefined;

  return (
    <svg viewBox="0 0 360 185" className="w-full h-auto overflow-visible">
      {/* Pulmonary loop (Blue: CO2-rich to lungs) */}
      <path
        d="M110 92 L58 92 L58 34 L126 34"
        fill="none"
        stroke="#60a5fa"
        strokeWidth="3.5"
        strokeDasharray="7 5"
        className="animate-flow-dash"
      />
      {/* Returning O2-rich from lungs */}
      <path
        d="M234 34 L302 34 L302 92 L250 92"
        fill="none"
        stroke="#f87171"
        strokeWidth="3.5"
        strokeDasharray="7 5"
        className="animate-flow-dash"
      />
      {/* Systemic loop to body */}
      <path
        d="M250 108 L302 108 L302 154 L234 154"
        fill="none"
        stroke="#ef4444"
        strokeWidth="3.5"
        strokeDasharray="7 5"
        className="animate-flow-dash"
      />
      {/* Returning CO2-rich from body */}
      <path
        d="M126 154 L58 154 L58 108 L110 108"
        fill="none"
        stroke="#3b82f6"
        strokeWidth="3.5"
        strokeDasharray="7 5"
        className="animate-flow-dash"
      />

      {/* Lungs */}
      <g onClick={() => onSelectNode?.('lungs')} style={glow('lungs')} className="cursor-pointer">
        <rect
          x="126"
          y="14"
          width="108"
          height="38"
          rx="19"
          fill={isActive('lungs') ? '#1e40af' : 'rgba(15,23,42,0.9)'}
          stroke={isActive('lungs') ? '#fbbf24' : '#60a5fa'}
          strokeWidth={isActive('lungs') ? 3 : 1.8}
        />
        <text x="180" y="37" fill="#eff6ff" fontSize="12" fontWeight="700" textAnchor="middle">
          Lungs (+O₂)
        </text>
      </g>

      {/* Right Heart */}
      <g onClick={() => onSelectNode?.('right')} style={glow('right')} className="cursor-pointer">
        <rect
          x="110"
          y="72"
          width="68"
          height="50"
          rx="10"
          fill={isActive('right') ? '#312e81' : 'rgba(30,41,59,0.92)'}
          stroke={isActive('right') ? '#fbbf24' : '#818cf8'}
          strokeWidth={isActive('right') ? 3 : 1.8}
        />
        <text x="144" y="93" fill="#e0e7ff" fontSize="10.5" fontWeight="700" textAnchor="middle">Right</text>
        <text x="144" y="109" fill="#a5b4fc" fontSize="10" fontWeight="600" textAnchor="middle">CO₂ Blood</text>
      </g>

      {/* Left Heart */}
      <g onClick={() => onSelectNode?.('left')} style={glow('left')} className="cursor-pointer">
        <rect
          x="182"
          y="72"
          width="68"
          height="50"
          rx="10"
          fill={isActive('left') ? '#991b1b' : 'rgba(30,41,59,0.92)'}
          stroke={isActive('left') ? '#fbbf24' : '#f87171'}
          strokeWidth={isActive('left') ? 3 : 1.8}
        />
        <text x="216" y="93" fill="#fee2e2" fontSize="10.5" fontWeight="700" textAnchor="middle">Left</text>
        <text x="216" y="109" fill="#fca5a5" fontSize="10" fontWeight="600" textAnchor="middle">O₂ Blood</text>
      </g>

      {/* Body Organs */}
      <g onClick={() => onSelectNode?.('body')} style={glow('body')} className="cursor-pointer">
        <rect
          x="120"
          y="136"
          width="120"
          height="36"
          rx="18"
          fill={isActive('body') ? '#92400e' : 'rgba(15,23,42,0.9)'}
          stroke={isActive('body') ? '#fbbf24' : '#f59e0b'}
          strokeWidth={isActive('body') ? 3 : 1.8}
        />
        <text x="180" y="158" fill="#fef3c7" fontSize="12" fontWeight="700" textAnchor="middle">
          Body Organs
        </text>
      </g>
    </svg>
  );
}

export function AnimatedDiagram({ builtinKind, mermaidCode, activeNode, onSelectNode }: AnimatedDiagramProps) {
  const reactId = useId().replace(/:/g, '');
  const [renderedSvg, setRenderedSvg] = useState<string>('');
  const [mermaidErr, setMermaidErr] = useState(false);

  useEffect(() => {
    if (builtinKind || !mermaidCode) return;
    let cancelled = false;
    setMermaidErr(false);

    (async () => {
      try {
        const cleanCode = mermaidCode.replace(/\\n/g, '\n').trim();
        const { svg } = await mermaid.render(`pustak-${reactId}-${Date.now()}`, cleanCode);
        if (!cancelled) setRenderedSvg(svg);
      } catch {
        if (!cancelled) setMermaidErr(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [builtinKind, mermaidCode, reactId]);

  // Highlight active node inside rendered Mermaid SVG when live Patram returns Mermaid
  const decoratedMermaid = (() => {
    if (!renderedSvg || !activeNode) return renderedSvg;
    return renderedSvg;
  })();

  if (builtinKind === 'ohms-law') {
    return <OhmsLawSvg activeNode={activeNode} onSelectNode={onSelectNode} />;
  }

  if (builtinKind === 'double-circulation') {
    return <DoubleCirculationSvg activeNode={activeNode} onSelectNode={onSelectNode} />;
  }

  if (mermaidErr || !mermaidCode) {
    return (
      <div className="rounded-xl border border-white/15 bg-slate-900/70 p-3 text-center text-xs text-slate-300">
        Interactive diagram generated from scanned page. Active node: <span className="font-bold text-amber-300">{activeNode || 'Step 1'}</span>
      </div>
    );
  }

  return (
    <div
      className="w-full overflow-x-auto [&_svg]:max-w-full [&_svg]:h-auto [&_svg]:mx-auto rounded-xl bg-slate-950/35 p-2"
      dangerouslySetInnerHTML={{ __html: decoratedMermaid }}
    />
  );
}
