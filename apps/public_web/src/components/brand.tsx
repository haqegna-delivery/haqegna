import Link from "next/link";

/**
 * The Haqegna mark: a hexagonal box (three green faces) around an amber core. Drawn as SVG so it
 * needs no image request (CSP img-src stays 'self') and scales cleanly. Decorative next to the
 * wordmark, so it is hidden from assistive technology there.
 */
export function Mark({ className = "h-9 w-9", title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title ? <title>{title}</title> : null}
      {/* Top face */}
      <path d="M32 3 57 17.5 32 32 7 17.5Z" fill="#13a06f" />
      {/* Left face */}
      <path d="M7 17.5 32 32v29L7 46.5Z" fill="#0b6e4f" />
      {/* Right face */}
      <path d="M57 17.5 32 32v29l25-14.5Z" fill="#073d2d" />
      {/* Amber core */}
      <path d="M32 21.5 41.5 27v11L32 43.5 22.5 38V27Z" fill="#f2a900" />
      <path d="M32 21.5 41.5 27 32 32.5 22.5 27Z" fill="#ffd25c" />
    </svg>
  );
}

/** Mark + bilingual wordmark, linking home. */
export function Brand({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const name = tone === "light" ? "text-white" : "text-primary-deep";
  const am = tone === "light" ? "text-accent" : "text-primary";
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 rounded-md" aria-label="Haqegna ሀቀኛ — home">
      <Mark />
      <span className="flex flex-col leading-none">
        <span className={`text-lg font-bold tracking-wide ${name}`}>HAQEGNA</span>
        <span lang="am" className={`text-sm font-semibold ${am}`}>
          ሀቀኛ
        </span>
      </span>
    </Link>
  );
}
