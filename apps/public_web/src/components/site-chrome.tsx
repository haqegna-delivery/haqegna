import { Brand } from "./brand";
import { PhoneIcon } from "./icons";

/** Sticky header used on every public page. `nav` shows the landing-page anchors. */
export function SiteHeader({ nav = false }: { nav?: boolean }) {
  return (
    <header className="sticky top-0 z-20 border-b border-border/70 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Brand />
        {nav ? (
          <nav aria-label="Sections" className="flex items-center gap-1 sm:gap-2">
            <ul className="hidden items-center gap-1 md:flex">
              {[
                ["#how", "How it works"],
                ["#vehicles", "Vehicles"],
                ["#drivers", "Drive with us"],
              ].map(([href, label]) => (
                <li key={href}>
                  <a
                    href={href}
                    className="inline-flex min-h-10 items-center rounded-md px-3 text-sm font-medium text-ink hover:bg-primary-container hover:text-primary"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
            <a
              href="#track"
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white shadow-sm hover:bg-primary-pressed"
            >
              Track <span lang="am">· ተከታተል</span>
            </a>
          </nav>
        ) : null}
      </div>
    </header>
  );
}

/** Footer; the support phone comes from the API and is omitted when unknown. */
export function SiteFooter({ supportPhone }: { supportPhone?: string | null }) {
  return (
    <footer className="on-dark mt-auto bg-primary-deep text-white/85">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr] lg:px-8">
        <div className="flex flex-col gap-3">
          <Brand tone="light" />
          <p className="max-w-sm text-sm">
            <span className="block">Goods delivery with the right vehicle.</span>
            <span className="block" lang="am">
              በትክክለኛው ተሽከርካሪ እቃ ማድረስ።
            </span>
          </p>
        </div>
        {supportPhone ? (
          <div className="flex flex-col gap-1 md:items-end">
            <p className="text-sm">
              Support <span lang="am">· ድጋፍ</span>
            </p>
            <a
              className="inline-flex min-h-10 items-center gap-2 text-lg font-semibold text-white underline decoration-accent decoration-2 underline-offset-4"
              href={`tel:${supportPhone}`}
            >
              <PhoneIcon className="h-5 w-5 text-accent" />
              {supportPhone}
            </a>
          </div>
        ) : null}
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto w-full max-w-6xl px-4 py-4 text-sm sm:px-6 lg:px-8">© Haqegna</p>
      </div>
    </footer>
  );
}
