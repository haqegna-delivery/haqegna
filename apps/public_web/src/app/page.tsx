import type { Metadata } from "next";

import {
  AlertIcon,
  ArrowRightIcon,
  BoxIcon,
  CarIcon,
  DeviceIcon,
  DocIcon,
  KeyIcon,
  MotorcycleIcon,
  PickupIcon,
  PinIcon,
  RouteIcon,
  SearchIcon,
  ShieldCheckIcon,
  SuvIcon,
  TagIcon,
  ThreeWheelerIcon,
  WalletIcon,
} from "@/components/icons";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { fetchSiteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Haqegna — send goods with the right vehicle | ሀቀኛ",
  description:
    "Book a motorcycle, car, cargo three-wheeler or pickup for your goods, see the price before you book, and follow your delivery to the door.",
};

function Bi({ en, am, as: Tag = "p", className }: { en: string; am: string; as?: "p" | "h2" | "h3" | "li" | "span"; className?: string }) {
  return (
    <Tag className={className}>
      <span className="block">{en}</span>
      <span className="block" lang="am">
        {am}
      </span>
    </Tag>
  );
}

// DOC-01: the categories active at launch; trucks are built but activated later.
const VEHICLES: [string, string, string, (p: { className?: string }) => React.ReactNode][] = [
  ["Motorcycle courier", "የሞተር ሳይክል መልእክተኛ", "Documents and small parcels", MotorcycleIcon],
  ["Car (sedan/hatchback)", "መኪና (ሴዳን/ሃችባክ)", "Boxes and bags that fit in a boot", CarIcon],
  ["SUV / station wagon", "SUV / ስቴሽን ዋገን", "Larger boxes, small appliances", SuvIcon],
  ["Cargo three-wheeler", "የጭነት ባጃጅ", "Furniture pieces, market goods", ThreeWheelerIcon],
  ["Pickup", "ፒክአፕ", "Appliances, furniture, building materials", PickupIcon],
];
const USE_AM: Record<string, string> = {
  "Documents and small parcels": "ሰነዶች እና ትናንሽ እሽጎች",
  "Boxes and bags that fit in a boot": "በመኪና ኮፈን የሚገቡ ሳጥኖችና ቦርሳዎች",
  "Larger boxes, small appliances": "ትልልቅ ሳጥኖች፣ ትናንሽ የቤት እቃዎች",
  "Furniture pieces, market goods": "የቤት እቃ ቁርጥራጮች፣ የገበያ እቃዎች",
  "Appliances, furniture, building materials": "የቤት መገልገያዎች፣ የቤት እቃዎች፣ የግንባታ እቃዎች",
};

const STEPS: [string, string, (p: { className?: string }) => React.ReactNode][] = [
  ["Tell us what you are sending and where", "ምን እንደሚልኩ እና ወዴት እንደሆነ ይንገሩን", BoxIcon],
  [
    "See the suitable vehicles and the full price before you book",
    "ከማዘዝዎ በፊት ተስማሚ ተሽከርካሪዎችን እና ሙሉ ዋጋውን ይመልከቱ",
    TagIcon,
  ],
  [
    "A checked driver picks up; you and the receiver follow the goods live",
    "የተረጋገጠ ሾፌር ይጭናል፤ እርስዎ እና ተቀባዩ እቃውን በቀጥታ ይከታተላሉ",
    RouteIcon,
  ],
  [
    "The receiver confirms with a code, and you rate the delivery",
    "ተቀባዩ በኮድ ያረጋግጣል፤ እርስዎም አገልግሎቱን ይገመግማሉ",
    KeyIcon,
  ],
];

/** Abstract route drawing for the hero: streets, a dashed route, pickup and drop-off pins. */
function RouteArt() {
  return (
    <svg viewBox="0 0 420 340" className="h-auto w-full" aria-hidden>
      <defs>
        <linearGradient id="card" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.14" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.04" />
        </linearGradient>
      </defs>
      <rect x="10" y="10" width="400" height="320" rx="24" fill="url(#card)" stroke="#ffffff" strokeOpacity="0.18" />
      {/* Street grid */}
      <g stroke="#ffffff" strokeOpacity="0.12" strokeWidth="10" strokeLinecap="round">
        <path d="M40 90h340M40 200h340M40 280h200M120 40v270M260 40v270M340 120v190" />
      </g>
      <g fill="#ffffff" fillOpacity="0.07">
        <rect x="140" y="105" width="105" height="80" rx="8" />
        <rect x="275" y="40" width="85" height="40" rx="8" />
        <rect x="40" y="215" width="65" height="55" rx="8" />
        <rect x="275" y="215" width="50" height="55" rx="8" />
      </g>
      {/* Route */}
      <path
        d="M88 254C88 210 120 200 160 200s100 0 100-55 40-55 80-55"
        fill="none"
        stroke="#f2a900"
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray="2 12"
      />
      {/* Pickup pin */}
      <g transform="translate(88 254)">
        <circle r="22" fill="#13a06f" fillOpacity="0.25" />
        <circle r="11" fill="#ffffff" />
        <circle r="6" fill="#0b6e4f" />
      </g>
      {/* Parcel on the way */}
      <g transform="translate(206 186)">
        <rect x="-20" y="-20" width="40" height="40" rx="10" fill="#ffffff" />
        <path d="M-10-4 0-9l10 5v11L0 12l-10-5Z" fill="#f2a900" />
        <path d="M-10-4 0 1l10-5M0 1v11" stroke="#073d2d" strokeWidth="1.6" fill="none" strokeLinejoin="round" />
      </g>
      {/* Drop-off pin */}
      <g transform="translate(340 90)">
        <path d="M0 18s16-13.5 16-26a16 16 0 1 0-32 0C-16 4.5 0 18 0 18Z" fill="#f2a900" />
        <circle cy="-8" r="6" fill="#073d2d" />
      </g>
    </svg>
  );
}

function SectionTitle({ id, en, am, light = false }: { id: string; en: string; am: string; light?: boolean }) {
  return (
    <h2 id={id} className={`text-2xl font-bold leading-tight sm:text-3xl ${light ? "text-white" : "text-ink"}`}>
      <span className="block">{en}</span>
      <span className={`block text-xl font-semibold sm:text-2xl ${light ? "text-accent" : "text-primary"}`} lang="am">
        {am}
      </span>
    </h2>
  );
}

export default async function Home({ searchParams }: PageProps<"/">) {
  const invalid = (await searchParams).track === "invalid";
  const config = await fetchSiteConfig();
  const cities = config?.cities ?? [];

  return (
    <>
      <SiteHeader nav />
      <main className="flex flex-1 flex-col">
        {/* Hero */}
        <section aria-labelledby="hero-title" className="on-dark relative overflow-hidden bg-primary-deep text-white">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_30rem_at_85%_-10%,rgba(19,160,111,0.45),transparent_60%),radial-gradient(40rem_24rem_at_-10%_110%,rgba(242,169,0,0.14),transparent_60%)]"
          />
          <div className="relative mx-auto grid w-full max-w-6xl items-center gap-10 px-4 pb-28 pt-12 sm:px-6 sm:pt-16 lg:grid-cols-[1.15fr_1fr] lg:px-8 lg:pb-32">
            <div className="flex flex-col gap-5">
              <p className="inline-flex w-fit items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-medium text-white ring-1 ring-white/15">
                <BoxIcon className="h-4 w-4 text-accent" />
                Goods only <span lang="am">· ለእቃ ብቻ</span>
              </p>
              <h1 id="hero-title" className="text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl">
                <span className="block">Send goods with the right vehicle.</span>
                <span className="mt-2 block text-3xl leading-snug text-accent sm:text-4xl" lang="am">
                  እቃዎን በትክክለኛው ተሽከርካሪ ይላኩ።
                </span>
              </h1>
              <Bi
                className="max-w-xl text-lg leading-relaxed text-white/85"
                en="From a document to a sofa: book a driver whose vehicle can carry your goods safely, know the price first, and follow the delivery to the door."
                am="ከሰነድ እስከ ሶፋ፦ እቃዎን በደህና መሸከም የሚችል ተሽከርካሪ ያለው ሾፌር ይዘዙ፣ ዋጋውን አስቀድመው ይወቁ፣ እስከ በሩ ድረስ ይከታተሉ።"
              />
              {cities.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-white/75">
                    Now serving <span lang="am">· አሁን የምንሰራበት</span>
                  </span>
                  <ul className="flex flex-wrap gap-2" aria-label="Cities served">
                    {cities.map((c) => (
                      <li key={c.en} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 font-semibold text-primary-deep">
                        <PinIcon className="h-4 w-4 text-primary" />
                        {c.en} · <span lang="am">{c.am}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="mt-1 flex flex-wrap gap-3">
                <a
                  href="#how"
                  className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-accent px-5 font-semibold text-ink shadow-sm hover:brightness-95"
                >
                  How it works <span lang="am">· እንዴት ይሰራል</span>
                  <ArrowRightIcon className="h-5 w-5" />
                </a>
                <a
                  href="#drivers"
                  className="inline-flex min-h-12 items-center rounded-lg px-5 font-semibold text-white ring-1 ring-white/40 hover:bg-white/10"
                >
                  Drive with Haqegna
                </a>
              </div>
            </div>
            <div className="mx-auto hidden w-full max-w-md lg:block">
              <RouteArt />
            </div>
          </div>
        </section>

        {/* Tracking card, overlapping the hero */}
        <div className="relative z-10 mx-auto -mt-20 w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          <section
            aria-labelledby="track-title"
            id="track"
            className="rounded-[var(--radius-hero)] border border-border bg-white p-5 shadow-[var(--shadow-raised)] sm:p-7"
          >
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:gap-8">
              <div className="flex items-start gap-3 lg:w-64 lg:shrink-0">
                <span className="mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-container text-primary">
                  <SearchIcon className="h-5 w-5" />
                </span>
                <Bi as="h2" className="text-xl font-bold leading-snug" en="Track a delivery" am="እቃ ይከታተሉ" />
              </div>
              <form action="/track" method="get" className="flex flex-1 flex-col gap-2">
                <label htmlFor="link" className="text-sm font-semibold text-ink">
                  Tracking link from the SMS <span className="font-normal text-text-secondary">/ ከኤስኤምኤስ የመጣ የመከታተያ ሊንክ</span>
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    id="link"
                    name="link"
                    required
                    maxLength={500}
                    autoComplete="off"
                    inputMode="url"
                    placeholder="https://… /t/…"
                    className={`min-h-12 flex-1 rounded-lg border bg-white px-3.5 text-base outline-none placeholder:text-text-secondary/80 ${
                      invalid ? "border-2 border-error" : "border-field focus:border-primary"
                    }`}
                    aria-invalid={invalid || undefined}
                    aria-describedby={invalid ? "track-error track-help" : "track-help"}
                    autoFocus={invalid}
                  />
                  <button
                    type="submit"
                    className="inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-primary px-6 font-semibold text-white hover:bg-primary-pressed"
                  >
                    Track / ተከታተል
                    <ArrowRightIcon className="h-5 w-5" />
                  </button>
                </div>
                {invalid ? (
                  <p id="track-error" role="alert" className="flex gap-2 text-sm font-medium text-error">
                    <AlertIcon className="mt-0.5 h-5 w-5 shrink-0" />
                    <span>
                      <span className="block">That is not a Haqegna tracking link. Check the SMS and try again.</span>
                      <span className="block" lang="am">
                        ይህ የሀቀኛ የመከታተያ ሊንክ አይደለም። ኤስኤምኤሱን አረጋግጠው እንደገና ይሞክሩ።
                      </span>
                    </span>
                  </p>
                ) : null}
                <p id="track-help" className="text-sm text-text-secondary">
                  Paste the link from the SMS / ሊንኩን ይለጥፉ
                </p>
              </form>
            </div>
          </section>
        </div>

        {/* How it works */}
        <section aria-labelledby="how" className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <SectionTitle id="how" en="How it works" am="እንዴት ይሰራል" />
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([en, am, Icon], i) => (
              <li key={en} className="relative flex gap-4 rounded-[var(--radius-card)] border border-border bg-white p-4 sm:flex-col sm:p-5">
                <div className="flex shrink-0 flex-col items-center gap-1 sm:flex-row sm:justify-between">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary-container text-primary">
                    <Icon className="h-6 w-6" />
                  </span>
                  <span className="text-sm font-bold text-text-secondary sm:text-3xl sm:text-border" aria-hidden>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <Bi as="span" className="text-base font-medium leading-snug text-ink" en={en} am={am} />
              </li>
            ))}
          </ol>
        </section>

        {/* Vehicles */}
        <section aria-labelledby="vehicles" className="bg-surface-variant">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionTitle id="vehicles" en="Vehicles" am="ተሽከርካሪዎች" />
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {VEHICLES.map(([en, am, use, Icon]) => (
                <li key={en} className="flex items-start gap-4 rounded-[var(--radius-card)] border border-border bg-white p-4 sm:flex-col sm:gap-3 sm:p-5">
                  <span className="inline-flex h-14 w-16 shrink-0 items-center justify-center rounded-xl bg-primary-container text-primary sm:h-16 sm:w-auto sm:justify-start sm:bg-transparent">
                    <Icon className="h-9 w-12 sm:h-12 sm:w-[4.5rem]" />
                  </span>
                  <div className="flex flex-col gap-1.5">
                  <p className="font-semibold leading-snug">
                    <span className="block">{en}</span>
                    <span className="block text-primary" lang="am">
                      {am}
                    </span>
                  </p>
                  <p className="text-sm leading-snug text-text-secondary">
                    <span className="block">{use}</span>
                    <span className="block" lang="am">
                      {USE_AM[use]}
                    </span>
                  </p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex gap-3 rounded-[var(--radius-card)] border-l-4 border-primary bg-primary-container p-4">
              <ShieldCheckIcon className="mt-0.5 h-6 w-6 shrink-0 text-primary" />
              <Bi
                className="text-sm text-ink"
                en="The app only offers vehicles that can carry your goods. Goods only: Haqegna never carries passengers, and dangerous or illegal goods are refused."
                am="መተግበሪያው እቃዎን መሸከም የሚችሉ ተሽከርካሪዎችን ብቻ ያቀርባል። ለእቃ ብቻ፦ ሀቀኛ ሰዎችን አያጓጉዝም፤ አደገኛ ወይም ሕገ-ወጥ እቃዎች አይቀበሉም።"
              />
            </div>
          </div>
        </section>

        {/* Drivers */}
        <section aria-labelledby="drivers" className="on-dark bg-primary text-white">
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1.2fr_1fr] lg:px-8">
            <div className="flex flex-col gap-5">
              <SectionTitle id="drivers" en="Drive with Haqegna" am="ከሀቀኛ ጋር ይስሩ" light />
              <Bi
                className="max-w-2xl text-white/90"
                en="Own a motorcycle, car, three-wheeler or pickup? Register in the Haqegna Driver app with your licence and vehicle documents. After a review you choose when you are online, see each job's earnings before accepting, and request payouts to your bank or mobile wallet."
                am="ሞተር ሳይክል፣ መኪና፣ ባጃጅ ወይም ፒክአፕ አለዎት? በሀቀኛ ሾፌር መተግበሪያ በመንጃ ፈቃድዎ እና በተሽከርካሪ ሰነዶችዎ ይመዝገቡ። ከግምገማ በኋላ መቼ መስመር ላይ እንደሚሆኑ ይመርጣሉ፣ ከመቀበልዎ በፊት የእያንዳንዱን ስራ ገቢ ያያሉ፣ ክፍያዎን ወደ ባንክ ወይም የሞባይል ቦርሳ ይጠይቃሉ።"
              />
            </div>
            <ul className="grid gap-3 self-center" aria-label="Driver journey">
              {[
                [DocIcon, "Register with your licence and vehicle documents", "በመንጃ ፈቃድና በተሽከርካሪ ሰነዶች ይመዝገቡ"],
                [ShieldCheckIcon, "Haqegna reviews your documents", "ሀቀኛ ሰነዶችዎን ይገመግማል"],
                [TagIcon, "See each job's earnings before you accept", "ከመቀበልዎ በፊት የስራውን ገቢ ይመልከቱ"],
                [WalletIcon, "Request payouts to your bank or mobile wallet", "ክፍያዎን ወደ ባንክ ወይም የሞባይል ቦርሳ ይጠይቁ"],
              ].map(([Icon, en, am]) => {
                const I = Icon as (p: { className?: string }) => React.ReactNode;
                return (
                  <li key={en as string} className="flex items-start gap-3 rounded-[var(--radius-card)] bg-white/10 p-4 ring-1 ring-white/15">
                    <I className="mt-0.5 h-6 w-6 shrink-0 text-accent" />
                    <Bi as="span" className="text-sm font-medium" en={en as string} am={am as string} />
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* Apps */}
        <section aria-labelledby="apps" className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="flex flex-col gap-6 rounded-[var(--radius-hero)] border border-border bg-white p-6 sm:flex-row sm:items-center sm:p-8">
            <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-accent-container text-accent-text">
              <DeviceIcon className="h-7 w-7" />
            </span>
            <div className="flex flex-col gap-2">
              <SectionTitle id="apps" en="Get the apps" am="መተግበሪያዎቹን ያግኙ" />
              <Bi
                className="text-text-secondary"
                en="The Haqegna and Haqegna Driver apps for Android and iPhone are being prepared for release. Download links will appear here."
                am="የሀቀኛ እና የሀቀኛ ሾፌር መተግበሪያዎች ለአንድሮይድ እና ለአይፎን በመዘጋጀት ላይ ናቸው። የማውረጃ ሊንኮች እዚህ ይታያሉ።"
              />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter supportPhone={config?.supportPhone} />
    </>
  );
}
