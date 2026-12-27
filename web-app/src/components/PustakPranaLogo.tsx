interface PustakPranaLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<NonNullable<PustakPranaLogoProps['size']>, { box: string; svg: string }> = {
  sm: { box: 'h-9 w-9 rounded-xl', svg: 'h-6 w-6' },
  md: { box: 'h-11 w-11 rounded-2xl', svg: 'h-7 w-7' },
  lg: { box: 'h-14 w-14 rounded-2xl', svg: 'h-9 w-9' },
};

/**
 * Custom PustakPrana mark:
 * An open textbook at the base with a radiant rising Prana spark
 * and subtle voice/breath-wave arcs radiating from the spine.
 */
export function PustakPranaLogo({ className = '', size = 'sm' }: PustakPranaLogoProps) {
  const s = SIZE_CLASSES[size];
  return (
    <div
      className={`flex shrink-0 items-center justify-center bg-gradient-to-br from-amber-400 via-amber-500 to-orange-500 text-slate-950 shadow-lg shadow-amber-500/25 ${s.box} ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={s.svg}
      >
        {/* Subtle voice / breath-wave orbit arcs radiating from the rising Prana */}
        <path
          d="M11.5 14.5C9.4 12.1 9.4 8.7 11.5 6.3"
          stroke="#0F172A"
          strokeWidth="2.1"
          strokeLinecap="round"
          opacity="0.72"
        />
        <path
          d="M28.5 14.5C30.6 12.1 30.6 8.7 28.5 6.3"
          stroke="#0F172A"
          strokeWidth="2.1"
          strokeLinecap="round"
          opacity="0.72"
        />

        {/* Radiant rising Prana spark (4-point breath star) */}
        <path
          d="M20 4.5C20.55 8.2 21.8 9.45 25.5 10C21.8 10.55 20.55 11.8 20 15.5C19.45 11.8 18.2 10.55 14.5 10C18.2 9.45 19.45 8.2 20 4.5Z"
          fill="#0F172A"
        />

        {/* Rising breath-stem from book spine toward the spark */}
        <path
          d="M20 24.5C19.4 22.3 20.6 20.2 20 18.1"
          stroke="#0F172A"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Open textbook pages (left & right wings meeting cleanly at spine) */}
        <path
          d="M20 24.8C16.8 22.2 12.2 21.4 6.8 22.3C5.8 22.46 5 23.3 5 24.3V32.4C5 33.55 6.02 34.45 7.16 34.28C12.1 33.56 16.5 34.22 20 36.2C23.5 34.22 27.9 33.56 32.84 34.28C33.98 34.45 35 33.55 35 32.4V24.3C35 23.3 34.2 22.46 33.2 22.3C27.8 21.4 23.2 22.2 20 24.8Z"
          stroke="#0F172A"
          strokeWidth="2.4"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Center spine fold */}
        <path
          d="M20 24.8V36"
          stroke="#0F172A"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
