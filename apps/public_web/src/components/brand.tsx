import Link from "next/link";

import { LOGO } from "./logo-geometry";

const C = LOGO.colors;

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

/** The primary logo, linking home. */
export function Brand({ tone = "dark" }: { tone?: "dark" | "light" }) {
  return (
    <Link
      href="/"
      className="inline-flex items-center rounded-md py-1"
      aria-label="Haqegna ሀቀኛ — home"
    >
      <Logo className="h-8 w-auto sm:h-9" reverse={tone === "light"} />
    </Link>
  );
}
