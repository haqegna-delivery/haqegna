import { LOGO } from "./logo-geometry";

/** Line icons (24×24, 1.75 stroke). Decorative: aria-hidden; the text label names the item. */
type P = { className?: string };

const C = LOGO.colors;

function Svg({
  className = "h-5 w-5",
  children,
}: P & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {children}
    </svg>
  );
}

export const icons = {
  dashboard: (p: P) => (
    <Svg {...p}>
      <rect x="3.5" y="3.5" width="7" height="8" rx="1.5" />
      <rect x="13.5" y="3.5" width="7" height="5" rx="1.5" />
      <rect x="13.5" y="11.5" width="7" height="9" rx="1.5" />
      <rect x="3.5" y="14.5" width="7" height="6" rx="1.5" />
    </Svg>
  ),
  liveMap: (p: P) => (
    <Svg {...p}>
      <path d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0c0 5.4 6.5 11 6.5 11Z" />
      <circle cx="12" cy="10" r="2.3" />
    </Svg>
  ),
  trips: (p: P) => (
    <Svg {...p}>
      <circle cx="6" cy="18" r="2.3" />
      <circle cx="18" cy="6" r="2.3" />
      <path d="M8.3 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.7" />
    </Svg>
  ),
  customers: (p: P) => (
    <Svg {...p}>
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3.5 19.5a5.5 5.5 0 0 1 11 0M15.5 5.6a3.2 3.2 0 0 1 0 6M17.5 14.3a5.5 5.5 0 0 1 3 5.2" />
    </Svg>
  ),
  drivers: (p: P) => (
    <Svg {...p}>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="2" />
      <path d="M12 3.5V10M5 16l5.3-2.8M19 16l-5.3-2.8" />
    </Svg>
  ),
  vehicles: (p: P) => (
    <Svg {...p}>
      <path d="M3 16.5V13l2-1 2.5-4h8L19 12h1.5l.5 1v3.5h-2" />
      <path d="M7 16.5h9M6 12h13" />
      <circle cx="7.5" cy="17" r="2" />
      <circle cx="17" cy="17" r="2" />
    </Svg>
  ),
  support: (p: P) => (
    <Svg {...p}>
      <path d="M4.5 13.5v-2a7.5 7.5 0 0 1 15 0v2" />
      <rect x="3.5" y="13" width="4" height="6" rx="1.5" />
      <rect x="16.5" y="13" width="4" height="6" rx="1.5" />
      <path d="M18.5 19v.5a2 2 0 0 1-2 2H13" />
    </Svg>
  ),
  finance: (p: P) => (
    <Svg {...p}>
      <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3" />
      <path d="M4 7.5v10A2.5 2.5 0 0 0 6.5 20H20V8H6.5A2.5 2.5 0 0 1 4 5.5" />
      <circle cx="16" cy="14" r="1.2" />
    </Svg>
  ),
  pricing: (p: P) => (
    <Svg {...p}>
      <path d="M3.5 12.5V4.5a1 1 0 0 1 1-1h8l8 8-9 9Z" />
      <circle cx="8" cy="8" r="1.4" />
    </Svg>
  ),
  promotions: (p: P) => (
    <Svg {...p}>
      <path d="M4 10v4h3l7 4.5V5.5L7 10Z" />
      <path d="M17.5 9a4 4 0 0 1 0 6M7 14l1.5 5h2.5l-1-5" />
    </Svg>
  ),
  reports: (p: P) => (
    <Svg {...p}>
      <path d="M4 20h16" />
      <rect x="5.5" y="11" width="3" height="6" rx="0.8" />
      <rect x="10.5" y="7" width="3" height="10" rx="0.8" />
      <rect x="15.5" y="4" width="3" height="13" rx="0.8" />
    </Svg>
  ),
  catalog: (p: P) => (
    <Svg {...p}>
      <path d="M12 3.5 20.5 8 12 12.5 3.5 8Z" />
      <path d="m3.5 12 8.5 4.5 8.5-4.5M3.5 16l8.5 4.5 8.5-4.5" />
    </Svg>
  ),
  configuration: (p: P) => (
    <Svg {...p}>
      <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="10" cy="17" r="2" />
    </Svg>
  ),
  adminUsers: (p: P) => (
    <Svg {...p}>
      <path d="M12 3 5 6v5c0 4.4 3 8 7 9.5 4-1.5 7-5.1 7-9.5V6Z" />
      <circle cx="12" cy="10" r="2.3" />
      <path d="M8.5 16a3.8 3.8 0 0 1 7 0" />
    </Svg>
  ),
  audit: (p: P) => (
    <Svg {...p}>
      <path d="M6 3.5h8l4 4v13H6Z" />
      <path d="M14 3.5v4h4M9 12h6M9 15.5h6M9 8.5h2" />
    </Svg>
  ),
  menu: (p: P) => (
    <Svg {...p}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </Svg>
  ),
  close: (p: P) => (
    <Svg {...p}>
      <path d="m6.5 6.5 11 11M17.5 6.5l-11 11" />
    </Svg>
  ),
  logout: (p: P) => (
    <Svg {...p}>
      <path d="M14 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H14" />
      <path d="M10.5 12h10M17 8.5l3.5 3.5-3.5 3.5" />
    </Svg>
  ),
  alert: (p: P) => (
    <Svg {...p}>
      <path d="M12 4 2.8 19.5h18.4Z" />
      <path d="M12 10v4.5M12 17.2v.3" />
    </Svg>
  ),
  info: (p: P) => (
    <Svg {...p}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5.5M12 7.7v.2" />
    </Svg>
  ),
  check: (p: P) => (
    <Svg {...p}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m8.3 12.2 2.5 2.5 4.9-5" />
    </Svg>
  ),
  clock: (p: P) => (
    <Svg {...p}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </Svg>
  ),
  x: (p: P) => (
    <Svg {...p}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m9 9 6 6M15 9l-6 6" />
    </Svg>
  ),
  dot: (p: P) => (
    <Svg {...p}>
      <circle cx="12" cy="12" r="8.5" />
    </Svg>
  ),
  inbox: (p: P) => (
    <Svg {...p}>
      <path d="M3.5 13.5 6 5.5h12l2.5 8V18a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18Z" />
      <path d="M3.5 13.5H8l1.5 2.5h5l1.5-2.5h4.5" />
    </Svg>
  ),
  lock: (p: P) => (
    <Svg {...p}>
      <rect x="5" y="10.5" width="14" height="10" rx="2" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5v2" />
    </Svg>
  ),
  money: (p: P) => (
    <Svg {...p}>
      <rect x="3" y="6.5" width="18" height="11" rx="2" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M6.5 9.5v.01M17.5 14.5v.01" />
    </Svg>
  ),
  star: (p: P) => (
    <Svg {...p}>
      <path d="m12 4 2.4 5 5.4.7-4 3.7 1 5.4L12 16.2l-4.8 2.6 1-5.4-4-3.7 5.4-.7Z" />
    </Svg>
  ),
} as const;

export type IconName = keyof typeof icons;

export function Icon({
  name,
  className,
}: {
  name: IconName;
  className?: string;
}) {
  const C = icons[name];
  return <C className={className} />;
}

/** The Haqegna mark (same drawing as the public site). */
/**
 * The Haqegna symbol, "The Keeper" (brand book v1.0, p. 8–10): the fidel ሀ as a cradle holding the
 * goods. Drawn inline so it needs no image request (CSP img-src stays 'self'). `reverse` is the
 * version for dark backgrounds (Cotton cradle, Adey goods).
 */
export function Mark({
  className = "h-9 w-9",
  title,
  reverse = false,
}: {
  className?: string;
  title?: string;
  reverse?: boolean;
}) {
  const [x, y, w, h] = LOGO.symbolBox;
  const g = LOGO.goods;
  return (
    <svg
      viewBox={`${x} ${y} ${w} ${h}`}
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title ? <title>{title}</title> : null}
      <path d={LOGO.cradle} fill={reverse ? C.cotton : C.ink} />
      <rect
        x={g.x}
        y={g.y}
        width={g.size}
        height={g.size}
        rx={g.r}
        fill={C.adey}
      />
    </svg>
  );
}

/** Primary horizontal logo: symbol + Sora Bold wordmark as outlines (brand book p. 10, form 1 / 8–9). */
export function Logo({
  className = "h-8 w-auto",
  reverse = false,
}: {
  className?: string;
  reverse?: boolean;
}) {
  const [x, y, w, h] = LOGO.horizontalBox;
  const g = LOGO.goods;
  const ink = reverse ? C.cotton : C.ink;
  return (
    <svg viewBox={`${x} ${y} ${w} ${h}`} className={className} aria-hidden>
      <path d={LOGO.cradle} fill={ink} />
      <rect
        x={g.x}
        y={g.y}
        width={g.size}
        height={g.size}
        rx={g.r}
        fill={C.adey}
      />
      <path
        d={LOGO.wordmark}
        transform={`translate(${LOGO.wordmarkX} ${LOGO.baseline})`}
        fill={ink}
      />
    </svg>
  );
}
