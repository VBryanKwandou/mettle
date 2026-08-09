import { cn } from "@/lib/utils";

/**
 * The assay punch. Rendered inline rather than as an <img> so the strike
 * gradient and bevel stay crisp at any size and can inherit motion.
 */
export function Mark({
  size = 28,
  className,
  animated = false,
}: {
  size?: number;
  className?: string;
  animated?: boolean;
}) {
  const uid = animated ? "a" : "s";
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={cn("shrink-0", className)}
      role="img"
      aria-label="Mettle"
    >
      <defs>
        <linearGradient id={`die-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#23282F" />
          <stop offset="1" stopColor="#0C0E11" />
        </linearGradient>
        <linearGradient id={`steel-${uid}`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#F2F6FA" />
          <stop offset="0.45" stopColor="#C3CEDA" />
          <stop offset="1" stopColor="#7E8D9E" />
        </linearGradient>
        <linearGradient id={`molten-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFC24A" />
          <stop offset="1" stopColor="#FF5F1F" />
        </linearGradient>
        <linearGradient id={`strike-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.14" />
          <stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.25" />
        </linearGradient>
        <clipPath id={`clip-${uid}`}>
          <path d="M14 3h36a11 11 0 0 1 11 11v29a8 8 0 0 1-2.34 5.66l-8 8A8 8 0 0 1 45 59H14A11 11 0 0 1 3 48V14A11 11 0 0 1 14 3Z" />
        </clipPath>
      </defs>

      <path
        d="M14 3h36a11 11 0 0 1 11 11v29a8 8 0 0 1-2.34 5.66l-8 8A8 8 0 0 1 45 59H14A11 11 0 0 1 3 48V14A11 11 0 0 1 14 3Z"
        fill={`url(#die-${uid})`}
      />
      <path
        d="M61 43a8 8 0 0 1-2.34 5.66l-8 8A8 8 0 0 1 45 59h-1l17-17Z"
        fill={`url(#molten-${uid})`}
        opacity="0.9"
      />

      <g clipPath={`url(#clip-${uid})`}>
        <path
          d="M15 47V21l17 16 17-16v26"
          fill="none"
          stroke="#000000"
          strokeOpacity="0.55"
          strokeWidth="7.5"
          strokeLinejoin="miter"
          transform="translate(1.4,1.6)"
        />
        <path
          d="M15 47V21l17 16 17-16v26"
          fill="none"
          stroke={`url(#steel-${uid})`}
          strokeWidth="7.5"
          strokeLinejoin="miter"
        />
        <path
          d="M15 21l17 16 17-16"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.5"
          strokeWidth="1.4"
          strokeLinejoin="miter"
          transform="translate(0,-2.6)"
        />
        <rect width="64" height="64" fill={`url(#strike-${uid})`} />
      </g>

      <path
        d="M14 3h36a11 11 0 0 1 11 11v29a8 8 0 0 1-2.34 5.66l-8 8A8 8 0 0 1 45 59H14A11 11 0 0 1 3 48V14A11 11 0 0 1 14 3Z"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.13"
        strokeWidth="1.25"
      />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "text-[15px] font-semibold uppercase leading-none tracking-[-0.04em] text-chrome",
        className,
      )}
    >
      Mettle
    </span>
  );
}

export function Lockup({ size = 26 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <Mark size={size} />
      <Wordmark />
    </span>
  );
}
