import { SamplePageItem } from '../types/pustak';

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const PHYSICS_PAGE_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 920" width="600" height="920">
  <defs>
    <linearGradient id="paper" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FBF6EA"/>
      <stop offset="100%" stop-color="#EFE6D2"/>
    </linearGradient>
    <pattern id="grain" width="40" height="40" patternUnits="userSpaceOnUse">
      <circle cx="8" cy="12" r="0.6" fill="#C9BD9F" opacity="0.45"/>
      <circle cx="29" cy="31" r="0.5" fill="#B8AA89" opacity="0.35"/>
    </pattern>
  </defs>
  <rect width="600" height="920" fill="url(#paper)"/>
  <rect width="600" height="920" fill="url(#grain)"/>
  <rect x="0" y="0" width="600" height="58" fill="#1E3A5F"/>
  <text x="36" y="36" fill="#FDE68A" font-family="Georgia, serif" font-size="16" font-weight="bold">CHAPTER 11 • ELECTRICITY</text>
  <text x="564" y="36" fill="#FFFFFF" font-family="Georgia, serif" font-size="15" text-anchor="end">Class X • NCERT</text>

  <text x="36" y="106" fill="#1E293B" font-family="Georgia, serif" font-size="28" font-weight="bold">11.4 Ohm’s Law</text>
  <line x1="36" y1="118" x2="564" y2="118" stroke="#D97706" stroke-width="2.5"/>

  <text x="36" y="152" fill="#334155" font-family="Georgia, serif" font-size="16">Is there a relationship between the potential difference (V)</text>
  <text x="36" y="176" fill="#334155" font-family="Georgia, serif" font-size="16">across a conductor and the current (I) flowing through it?</text>
  <text x="36" y="210" fill="#334155" font-family="Georgia, serif" font-size="16">At constant temperature, the current flowing through a</text>
  <text x="36" y="234" fill="#334155" font-family="Georgia, serif" font-size="16">metallic wire is directly proportional to the potential</text>
  <text x="36" y="258" fill="#334155" font-family="Georgia, serif" font-size="16">difference across its ends.</text>

  <!-- Formula Box -->
  <rect x="92" y="290" width="416" height="84" rx="10" fill="#FEF3C7" stroke="#D97706" stroke-width="2"/>
  <text x="300" y="330" fill="#92400E" font-family="Georgia, serif" font-size="30" font-weight="bold" text-anchor="middle">V = I × R</text>
  <text x="300" y="358" fill="#78350F" font-family="Arial, sans-serif" font-size="14" text-anchor="middle">Potential Difference (V) = Current (A) × Resistance (Ω)</text>

  <!-- Circuit Diagram printed on textbook page -->
  <rect x="52" y="408" width="496" height="270" rx="12" fill="#FFFDF7" stroke="#94A3B8" stroke-width="1.5"/>
  <text x="300" y="436" fill="#475569" font-family="Arial, sans-serif" font-size="13" font-weight="bold" text-anchor="middle">Fig. 11.2 — Simple Electric Circuit for Ohm’s Law</text>

  <!-- Wire loop -->
  <path d="M120 495 L235 495 M365 495 L480 495 L480 615 L350 615 M250 615 L120 615 Z" fill="none" stroke="#1E293B" stroke-width="3"/>
  <!-- Resistor zigzag -->
  <path d="M235 495 L248 477 L268 513 L288 477 L308 513 L328 477 L348 513 L365 495" fill="none" stroke="#B45309" stroke-width="3.5" stroke-linejoin="round"/>
  <text x="300" y="468" fill="#92400E" font-family="Arial, sans-serif" font-size="14" font-weight="bold" text-anchor="middle">Resistor (R)</text>
  <!-- Voltmeter in parallel -->
  <path d="M220 495 L220 555 L278 555 M322 555 L380 555 L380 495" fill="none" stroke="#1D4ED8" stroke-width="2"/>
  <circle cx="300" cy="555" r="21" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2.5"/>
  <text x="300" y="561" fill="#1E3A8A" font-family="Arial, sans-serif" font-size="18" font-weight="bold" text-anchor="middle">V</text>
  <!-- Ammeter -->
  <circle cx="480" cy="555" r="21" fill="#DCFCE7" stroke="#15803D" stroke-width="2.5"/>
  <text x="480" y="561" fill="#14532D" font-family="Arial, sans-serif" font-size="18" font-weight="bold" text-anchor="middle">A</text>
  <!-- Battery -->
  <line x1="250" y1="615" x2="288" y2="615" stroke="#1E293B" stroke-width="3"/>
  <line x1="288" y1="596" x2="288" y2="634" stroke="#1E293B" stroke-width="4"/>
  <line x1="302" y1="605" x2="302" y2="625" stroke="#1E293B" stroke-width="6"/>
  <line x1="312" y1="615" x2="350" y2="615" stroke="#1E293B" stroke-width="3"/>
  <text x="300" y="655" fill="#1E293B" font-family="Arial, sans-serif" font-size="14" font-weight="bold" text-anchor="middle">+ Battery (V) −</text>

  <!-- Bottom Notes -->
  <text x="36" y="726" fill="#334155" font-family="Georgia, serif" font-size="15" font-weight="bold">SI Units to Remember:</text>
  <text x="52" y="756" fill="#475569" font-family="Georgia, serif" font-size="15">• Potential difference (V) is measured in Volts (V).</text>
  <text x="52" y="782" fill="#475569" font-family="Georgia, serif" font-size="15">• Electric current (I) is measured in Amperes (A).</text>
  <text x="52" y="808" fill="#475569" font-family="Georgia, serif" font-size="15">• Resistance (R) is measured in Ohms (Ω). Here 1 Ω = 1 V / 1 A.</text>
  <text x="52" y="838" fill="#475569" font-family="Georgia, serif" font-size="14" font-style="italic">Note: Doubling R at constant V cuts current I in half.</text>
  <text x="300" y="892" fill="#64748B" font-family="Georgia, serif" font-size="14" text-anchor="middle">— 176 —</text>
</svg>
`;

const BIOLOGY_PAGE_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 920" width="600" height="920">
  <defs>
    <linearGradient id="paperBio" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FBF7EE"/>
      <stop offset="100%" stop-color="#EDE7DA"/>
    </linearGradient>
  </defs>
  <rect width="600" height="920" fill="url(#paperBio)"/>
  <rect x="0" y="0" width="600" height="58" fill="#14532D"/>
  <text x="36" y="36" fill="#BBF7D0" font-family="Georgia, serif" font-size="16" font-weight="bold">CHAPTER 5 • LIFE PROCESSES</text>
  <text x="564" y="36" fill="#FFFFFF" font-family="Georgia, serif" font-size="15" text-anchor="end">Class X • NCERT</text>

  <text x="36" y="106" fill="#1E293B" font-family="Georgia, serif" font-size="26" font-weight="bold">5.4.1 Double Circulation in Humans</text>
  <line x1="36" y1="118" x2="564" y2="118" stroke="#16A34A" stroke-width="2.5"/>

  <text x="36" y="152" fill="#334155" font-family="Georgia, serif" font-size="15.5">The human heart has four chambers to prevent oxygen-rich</text>
  <text x="36" y="176" fill="#334155" font-family="Georgia, serif" font-size="15.5">blood from mixing with blood containing carbon dioxide.</text>
  <text x="36" y="208" fill="#334155" font-family="Georgia, serif" font-size="15.5">Blood passes through the heart TWICE in each complete cycle:</text>
  <text x="52" y="234" fill="#14532D" font-family="Georgia, serif" font-size="15">1. Pulmonary circulation (Heart → Lungs → Heart)</text>
  <text x="52" y="258" fill="#991B1B" font-family="Georgia, serif" font-size="15">2. Systemic circulation (Heart → Body → Heart)</text>

  <!-- Schematic Double Circulation Diagram -->
  <rect x="52" y="286" width="496" height="332" rx="12" fill="#FFFDF9" stroke="#94A3B8" stroke-width="1.5"/>
  <text x="300" y="314" fill="#475569" font-family="Arial, sans-serif" font-size="13" font-weight="bold" text-anchor="middle">Fig. 5.11 — Schematic Representation of Double Circulation</text>

  <!-- Lungs box -->
  <rect x="210" y="334" width="180" height="46" rx="22" fill="#DBEAFE" stroke="#2563EB" stroke-width="2.5"/>
  <text x="300" y="362" fill="#1E40AF" font-family="Arial, sans-serif" font-size="15" font-weight="bold" text-anchor="middle">Lung Capillaries</text>

  <!-- Heart 4 chambers -->
  <rect x="195" y="422" width="102" height="58" rx="8" fill="#E0E7FF" stroke="#3730A3" stroke-width="2"/>
  <text x="246" y="447" fill="#312E81" font-family="Arial, sans-serif" font-size="12" font-weight="bold" text-anchor="middle">Right</text>
  <text x="246" y="465" fill="#312E81" font-family="Arial, sans-serif" font-size="12" font-weight="bold" text-anchor="middle">Atrium</text>

  <rect x="195" y="484" width="102" height="58" rx="8" fill="#C7D2FE" stroke="#3730A3" stroke-width="2"/>
  <text x="246" y="509" fill="#312E81" font-family="Arial, sans-serif" font-size="12" font-weight="bold" text-anchor="middle">Right</text>
  <text x="246" y="527" fill="#312E81" font-family="Arial, sans-serif" font-size="12" font-weight="bold" text-anchor="middle">Ventricle</text>

  <rect x="303" y="422" width="102" height="58" rx="8" fill="#FEE2E2" stroke="#B91C1C" stroke-width="2"/>
  <text x="354" y="447" fill="#991B1B" font-family="Arial, sans-serif" font-size="12" font-weight="bold" text-anchor="middle">Left</text>
  <text x="354" y="465" fill="#991B1B" font-family="Arial, sans-serif" font-size="12" font-weight="bold" text-anchor="middle">Atrium</text>

  <rect x="303" y="484" width="102" height="58" rx="8" fill="#FECACA" stroke="#B91C1C" stroke-width="2"/>
  <text x="354" y="509" fill="#991B1B" font-family="Arial, sans-serif" font-size="12" font-weight="bold" text-anchor="middle">Left</text>
  <text x="354" y="527" fill="#991B1B" font-family="Arial, sans-serif" font-size="12" font-weight="bold" text-anchor="middle">Ventricle</text>

  <!-- Body organs box -->
  <rect x="200" y="564" width="200" height="40" rx="20" fill="#FEF3C7" stroke="#D97706" stroke-width="2"/>
  <text x="300" y="589" fill="#92400E" font-family="Arial, sans-serif" font-size="14" font-weight="bold" text-anchor="middle">Body Organs</text>

  <!-- Flow lines -->
  <path d="M195 513 L128 513 L128 357 L210 357" fill="none" stroke="#2563EB" stroke-width="3"/>
  <path d="M390 357 L470 357 L470 451 L405 451" fill="none" stroke="#DC2626" stroke-width="3"/>
  <path d="M405 513 L470 513 L470 584 L400 584" fill="none" stroke="#DC2626" stroke-width="3"/>
  <path d="M200 584 L128 584 L128 451 L195 451" fill="none" stroke="#2563EB" stroke-width="3"/>

  <!-- Formula Box -->
  <rect x="76" y="652" width="448" height="84" rx="10" fill="#ECFDF5" stroke="#059669" stroke-width="2"/>
  <text x="300" y="692" fill="#065F46" font-family="Georgia, serif" font-size="25" font-weight="bold" text-anchor="middle">CO = HR × SV</text>
  <text x="300" y="719" fill="#047857" font-family="Arial, sans-serif" font-size="13.5" text-anchor="middle">Cardiac Output (mL/min) = Heart Rate (bpm) × Stroke Volume (mL)</text>

  <text x="36" y="780" fill="#334155" font-family="Georgia, serif" font-size="15">• Ventricles have thicker muscular walls than atria because</text>
  <text x="50" y="804" fill="#334155" font-family="Georgia, serif" font-size="15">they pump blood out to the lungs and entire body.</text>
  <text x="36" y="834" fill="#334155" font-family="Georgia, serif" font-size="15">• Resting human average: 72 bpm × 70 mL ≈ 5.04 L/min.</text>
  <text x="300" y="892" fill="#64748B" font-family="Georgia, serif" font-size="14" text-anchor="middle">— 92 —</text>
</svg>
`;

const BLURRY_PAGE_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 920" width="600" height="920">
  <defs>
    <filter id="heavyBlur" x="-10%" y="-10%" width="120%" height="120%">
      <feGaussianBlur stdDeviation="7.5"/>
    </filter>
    <linearGradient id="shadow" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0F172A" stop-opacity="0.72"/>
      <stop offset="55%" stop-color="#334155" stop-opacity="0.3"/>
      <stop offset="100%" stop-color="#0F172A" stop-opacity="0.65"/>
    </linearGradient>
  </defs>
  <rect width="600" height="920" fill="#CFC8B8"/>
  <g filter="url(#heavyBlur)">
    <rect x="40" y="80" width="520" height="44" fill="#334155"/>
    <rect x="40" y="160" width="460" height="22" fill="#475569"/>
    <rect x="40" y="200" width="490" height="22" fill="#475569"/>
    <rect x="40" y="240" width="380" height="22" fill="#475569"/>
    <rect x="80" y="310" width="440" height="190" fill="#94A3B8"/>
    <text x="300" y="420" fill="#0F172A" font-family="Georgia, serif" font-size="40" text-anchor="middle">F = m ? a</text>
    <rect x="40" y="550" width="470" height="24" fill="#475569"/>
    <rect x="40" y="590" width="420" height="24" fill="#475569"/>
    <rect x="40" y="630" width="500" height="24" fill="#475569"/>
  </g>
  <!-- Hand shadow / glare overlay -->
  <rect width="600" height="920" fill="url(#shadow)"/>
  <ellipse cx="420" cy="340" rx="145" ry="95" fill="#FFFFFF" opacity="0.28" filter="url(#heavyBlur)"/>
</svg>
`;

export const SAMPLE_PAGES: SamplePageItem[] = [
  {
    id: 'physics',
    shortLabel: 'Ohm’s Law',
    title: 'Ohm’s Law & Electric Circuit',
    subject: 'Class 10 Physics • NCERT Ch. 11',
    badge: 'V = I × R',
    dataUrl: svgToDataUrl(PHYSICS_PAGE_SVG),
    lesson: {
      abstained: false,
      abstention_reason: null,
      title: 'Ohm’s Law & Electric Circuit',
      subject: 'Class 10 Physics • NCERT Ch. 11',
      diagram_type: 'svg-builtin',
      builtin_diagram: 'ohms-law',
      detected_text:
        'At constant temperature, electric current (I) through a metallic wire is directly proportional to potential difference (V) across its ends. Formula: V = I × R. SI Units: Volt (V), Ampere (A), Ohm (Ω). 1 Ω = 1 V / 1 A. Voltmeter connects in parallel; Ammeter connects in series.',
      steps: [
        {
          id: 'step-1',
          label: 'Battery Creates Push',
          narration:
            'First, the battery creates a potential difference, called voltage V. Think of it like water pressure pushing electric charge around the circuit.',
          highlight_node: 'battery',
          card_text: 'Battery supplies Voltage (V) to push charge through the wire.',
          anchor_y: 26,
        },
        {
          id: 'step-2',
          label: 'Current Flows (Ammeter)',
          narration:
            'Next, electric current I flows through the loop. The ammeter, connected in series, measures how many amperes pass every second.',
          highlight_node: 'ammeter',
          card_text: 'Ammeter (A) sits in series to measure current I in amperes.',
          anchor_y: 44,
        },
        {
          id: 'step-3',
          label: 'Resistor Slows Flow',
          narration:
            'The resistor opposes the current with resistance R, measured in ohms. If you double resistance at the same voltage, the current cuts in half.',
          highlight_node: 'resistor',
          card_text: 'Resistance R (Ω) opposes flow. Higher R means lower current I.',
          anchor_y: 58,
        },
        {
          id: 'step-4',
          label: 'Voltmeter Checks Drop',
          narration:
            'Finally, the voltmeter connects in parallel across the resistor and confirms Ohm’s Law: V equals I multiplied by R.',
          highlight_node: 'voltmeter',
          card_text: 'Voltmeter (V) sits in parallel across R and verifies V = I × R.',
          anchor_y: 72,
        },
      ],
      mermaid_diagram:
        'flowchart LR\n  battery[Battery V] --> ammeter[Ammeter I]\n  ammeter --> resistor[Resistor R]\n  resistor --> voltmeter[Voltmeter V = I×R]',
      formula: {
        name: 'Ohm’s Law',
        expression_latex: 'V = I × R',
        variables: [
          {
            symbol: 'I',
            label: 'Current',
            unit: 'A',
            default: 2,
            min: 0.5,
            max: 10,
            step: 0.5,
          },
          {
            symbol: 'R',
            label: 'Resistance',
            unit: 'Ω',
            default: 6,
            min: 1,
            max: 20,
            step: 1,
          },
        ],
        output: {
          symbol: 'V',
          label: 'Voltage',
          unit: 'V',
          expression: 'I * R',
          max_bar: 200,
        },
        tip: 'Keep R fixed and double I — watch Voltage double proportionally!',
      },
      quiz: [
        {
          question: 'According to Ohm’s Law, what condition must remain constant?',
          options: ['Temperature', 'Length of wire', 'Battery color', 'Room brightness'],
          correct_index: 0,
          explanation: 'The page states: "At constant temperature, current I is directly proportional to potential difference V."',
        },
        {
          question: 'If current I = 2 A flows through a resistor R = 6 Ω, what is voltage V?',
          options: ['3 V', '8 V', '12 V', '0.33 V'],
          correct_index: 2,
          explanation: 'Using V = I × R from the highlighted formula box: 2 A × 6 Ω = 12 V.',
        },
        {
          question: 'If resistance R doubles while voltage V stays constant, what happens to current I?',
          options: ['It doubles', 'It cuts in half', 'It becomes zero', 'It stays the same'],
          correct_index: 1,
          explanation: 'As noted at the bottom of the page, doubling R at constant V cuts current I in half.',
        },
      ],
      model_id: 'bharatgenai/Patram1.5-7B (Demo)',
      inference_ms: 820,
      is_demo: true,
    },
  },
  {
    id: 'biology',
    shortLabel: 'Human Heart',
    title: 'Double Circulation in Humans',
    subject: 'Class 10 Biology • NCERT Ch. 5',
    badge: 'CO = HR × SV',
    dataUrl: svgToDataUrl(BIOLOGY_PAGE_SVG),
    lesson: {
      abstained: false,
      abstention_reason: null,
      title: 'Double Circulation in Humans',
      subject: 'Class 10 Biology • NCERT Ch. 5',
      diagram_type: 'svg-builtin',
      builtin_diagram: 'double-circulation',
      detected_text:
        'The human heart has four chambers to prevent oxygen-rich blood from mixing with carbon dioxide-rich blood. Blood passes through the heart twice in one complete cycle: pulmonary circulation (heart to lungs to heart) and systemic circulation (heart to body to heart). Ventricles have thicker walls than atria. CO = HR × SV. Average: 72 bpm × 70 mL ≈ 5.04 L/min.',
      steps: [
        {
          id: 'step-1',
          label: 'Deoxygenated Blood Arrives',
          narration:
            'Carbon dioxide rich blood returns from your body organs into the right atrium, then drops into the right ventricle.',
          highlight_node: 'right',
          card_text: 'Right chambers collect CO₂-rich blood returning from body organs.',
          anchor_y: 26,
        },
        {
          id: 'step-2',
          label: 'Pulmonary Trip to Lungs',
          narration:
            'The right ventricle pumps blood to the lung capillaries. Here carbon dioxide leaves and fresh oxygen enters the blood.',
          highlight_node: 'lungs',
          card_text: 'Pulmonary loop: Heart → Lungs to pick up fresh O₂.',
          anchor_y: 44,
        },
        {
          id: 'step-3',
          label: 'Oxygen-Rich Left Side',
          narration:
            'Fresh oxygen-rich blood enters the left atrium and moves to the thick-walled left ventricle, completely separated from the right side.',
          highlight_node: 'left',
          card_text: '4 chambers keep O₂-rich blood separate from CO₂-rich blood.',
          anchor_y: 58,
        },
        {
          id: 'step-4',
          label: 'Systemic Pump to Body',
          narration:
            'The left ventricle squeezes strongly to push oxygen-rich blood to all body organs, delivering about five litres every minute.',
          highlight_node: 'body',
          card_text: 'Systemic loop: Heart → Body organs (CO = HR × SV ≈ 5 L/min).',
          anchor_y: 72,
        },
      ],
      mermaid_diagram:
        'flowchart LR\n  right[Right Heart CO₂] --> lungs[Lungs +O₂]\n  lungs --> left[Left Heart O₂]\n  left --> body[Body Organs]',
      formula: {
        name: 'Cardiac Output',
        expression_latex: 'CO = HR × SV',
        variables: [
          {
            symbol: 'HR',
            label: 'Heart Rate',
            unit: 'bpm',
            default: 72,
            min: 45,
            max: 180,
            step: 1,
          },
          {
            symbol: 'SV',
            label: 'Stroke Volume',
            unit: 'mL',
            default: 70,
            min: 40,
            max: 120,
            step: 5,
          },
        ],
        output: {
          symbol: 'CO',
          label: 'Output',
          unit: 'mL/min',
          expression: 'HR * SV',
          max_bar: 18000,
        },
        tip: 'Try dragging Heart Rate to 140 bpm to see how hard your heart pumps during a sprint!',
      },
      quiz: [
        {
          question: 'Why does the human heart have four separate chambers?',
          options: [
            'To make the heart heavier',
            'To stop O₂-rich and CO₂-rich blood from mixing',
            'To digest food inside the heart',
            'To store extra water',
          ],
          correct_index: 1,
          explanation: 'The page explains that four chambers prevent oxygen-rich blood from mixing with carbon dioxide-rich blood.',
        },
        {
          question: 'Why do ventricles have thicker muscular walls than atria?',
          options: [
            'They receive blood slowly',
            'They pump blood out to the lungs and entire body',
            'They carry no oxygen',
            'They sit closer to the neck',
          ],
          correct_index: 1,
          explanation: 'The textbook notes that ventricles pump blood out to the lungs and entire body, requiring stronger walls.',
        },
        {
          question: 'At resting average (72 bpm × 70 mL), about how much blood is pumped per minute?',
          options: ['1.2 L/min', '5.04 L/min', '12.5 L/min', '0.5 L/min'],
          correct_index: 1,
          explanation: '72 × 70 mL = 5,040 mL/min, which is approximately 5.04 L/min.',
        },
      ],
      model_id: 'bharatgenai/Patram1.5-7B (Demo)',
      inference_ms: 890,
      is_demo: true,
    },
  },
  {
    id: 'blurry',
    shortLabel: 'Blurry Scan',
    title: 'Abstention Safety Test',
    subject: 'Low-clarity Photo Demo',
    badge: 'Guardrail',
    dataUrl: svgToDataUrl(BLURRY_PAGE_SVG),
    lesson: {
      abstained: true,
      abstention_reason:
        'Patram 1.5 detected heavy motion blur, dark hand shadow, and glare across the central equation ("F = m ? a"). Rather than guessing the missing operator or text, it safely abstained.',
      model_id: 'bharatgenai/Patram1.5-7B (Demo)',
      inference_ms: 410,
      sharpness: 18.4,
      is_demo: true,
    },
  },
];

export async function dataUrlToFile(dataUrl: string, filename = 'textbook-page.png'): Promise<File> {
  // Convert SVG data URL to a crisp raster PNG blob so backend PIL/Patram can always read it cleanly
  if (dataUrl.startsWith('data:image/svg+xml')) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 600;
        canvas.height = 920;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          if (!blob) {
            reject(new Error('Failed to encode sample image'));
            return;
          }
          resolve(new File([blob], filename, { type: 'image/png' }));
        }, 'image/png');
      };
      img.onerror = () => reject(new Error('Could not rasterize sample SVG'));
      img.src = dataUrl;
    });
  }

  const res = await fetch(dataUrl);
  const blob = await res.blob();
  return new File([blob], filename, { type: blob.type || 'image/jpeg' });
}
