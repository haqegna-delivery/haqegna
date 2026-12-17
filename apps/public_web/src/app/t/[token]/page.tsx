import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";

import {
  AlertIcon,
  BoxIcon,
  CheckIcon,
  ClockIcon,
  KeyIcon,
  ReturnIcon,
  RouteIcon,
  CarIcon,
  XIcon,
} from "@/components/icons";
import { SiteHeader } from "@/components/site-chrome";
import { FINAL, etaMinutes, fetchTrack, statusText } from "@/lib/track";
import { STAGES, stageOf, toneOf, type Tone } from "@/lib/track-stages";

import { Refresher } from "./refresher";

export const metadata: Metadata = {
  title: "Track your delivery — Haqegna",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

function Bilingual({ en, am, className }: { en: string; am: string; className?: string }) {
  return (
    <p className={className}>
      <span className="block">{en}</span>
      <span className="block" lang="am">
        {am}
      </span>
    </p>
  );
}

const TONE: Record<Tone, { ring: string; badge: string; Icon: (p: { className?: string }) => React.ReactNode }> = {
  progress: { ring: "bg-primary-container text-primary", badge: "text-primary", Icon: RouteIcon },
  done: { ring: "bg-primary text-white", badge: "text-primary", Icon: CheckIcon },
  stopped: { ring: "bg-red-50 text-error", badge: "text-error", Icon: XIcon },
  returning: { ring: "bg-accent-container text-accent-text", badge: "text-accent-text", Icon: ReturnIcon },
};

/** Five-stage progress line; the current stage is named for screen readers. */
function Progress({ stage, done }: { stage: number; done: boolean }) {
  const [currentEn, currentAm] = STAGES[stage];
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-semibold text-ink sm:hidden" aria-hidden>
        Stage {stage + 1} of {STAGES.length} · {currentEn} <span lang="am">· {currentAm}</span>
      </p>
      <ol className="grid grid-cols-5 gap-1.5" aria-label="Delivery progress / የማድረስ ሂደት">
        {STAGES.map(([en, am], i) => {
          const state = done || i < stage ? "done" : i === stage ? "current" : "todo";
          return (
            <li key={en} className="flex flex-col gap-2" aria-current={i === stage ? "step" : undefined}>
              <span className={`h-1.5 rounded-full ${state === "todo" ? "bg-border" : state === "current" ? "bg-accent" : "bg-primary"}`} />
              <span className={`sr-only text-xs leading-tight sm:not-sr-only ${state === "todo" ? "text-text-secondary" : "font-semibold text-ink"}`}>
                <span className="block">{en}</span>
                <span className="block" lang="am">
                  {am}
                </span>
                <span className="sr-only">{state === "done" ? " (done)" : state === "current" ? " (now)" : ""}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-[var(--radius-card)] border border-border bg-white p-5 ${className}`}>{children}</div>;
}

function Notice({ tone, en, am }: { tone: "warning" | "neutral"; en: string; am: string }) {
  return (
    <Card className={tone === "warning" ? "border-l-4 border-l-warning" : ""}>
      <div className="flex gap-3" role="status">
        <span
          className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
            tone === "warning" ? "bg-amber-50 text-warning" : "bg-surface-variant text-text-secondary"
          }`}
        >
          {tone === "warning" ? <ClockIcon className="h-6 w-6" /> : <AlertIcon className="h-6 w-6" />}
        </span>
        <Bilingual className="self-center text-lg font-medium" en={en} am={am} />
      </div>
    </Card>
  );
}

async function Track({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const forwardedFor = (await headers()).get("x-forwarded-for");
  const result = await fetchTrack(token, forwardedFor);

  if (result.kind === "gone") {
    return (
      <>
        <Notice tone="neutral" en="This tracking link is not valid or has expired." am="ይህ የመከታተያ ሊንክ ትክክል አይደለም ወይም ጊዜው አልፏል።" />
        <Link href="/#track" className="inline-flex min-h-12 w-fit items-center rounded-lg border border-field px-5 font-semibold text-primary hover:bg-primary-container">
          Track another delivery <span lang="am">&nbsp;· ሌላ ይከታተሉ</span>
        </Link>
      </>
    );
  }
  if (result.kind !== "ok") {
    return (
      <>
        <Notice
          tone="warning"
          en={result.kind === "busy" ? "Too many requests. Try again in a minute." : "Tracking is not available right now. Try again shortly."}
          am={result.kind === "busy" ? "በጣም ብዙ ጥያቄዎች። ከአንድ ደቂቃ በኋላ ይሞክሩ።" : "መከታተል አሁን አይቻልም። ትንሽ ቆይተው ይሞክሩ።"}
        />
        <Refresher />
      </>
    );
  }

  const t = result.data;
  const [en, am] = statusText(t.status);
  const eta = FINAL.has(t.status) ? null : etaMinutes(t.eta_s);
  const seen = t.location ? new Date(t.location.recorded_at) : null;
  const stage = stageOf(t.status);
  const tone = TONE[toneOf(t.status)];
  return (
    <>
      <Card className="flex flex-col gap-5 p-6">
        <div className="flex items-start gap-4">
          <span className={`inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${tone.ring}`}>
            <tone.Icon className="h-7 w-7" />
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <p className="font-mono text-sm text-text-secondary">{t.reference}</p>
            <h1 className="text-2xl font-bold leading-tight" data-testid="status">
              <span className="block">{en}</span>
              <span className={`block ${tone.badge}`} lang="am">
                {am}
              </span>
            </h1>
          </div>
        </div>
        {stage != null && <Progress stage={stage} done={toneOf(t.status) === "done"} />}
      </Card>

      {(eta != null || t.vehicle) && (
        <div className="grid gap-3 sm:grid-cols-2">
          {eta != null && (
            <Card className="flex items-center gap-3">
              <ClockIcon className="h-6 w-6 shrink-0 text-primary" />
              <Bilingual className="text-lg font-semibold" en={`About ${eta} min away`} am={`በግምት ${eta} ደቂቃ ይቀራል`} />
            </Card>
          )}
          {t.vehicle && (
            <Card className="flex items-center gap-3">
              <CarIcon className="h-8 w-11 shrink-0 text-primary" />
              <div>
                <p className="font-semibold">{t.vehicle.category}</p>
                <p className="text-sm text-text-secondary">
                  Plate <span lang="am">· ታርጋ</span>{" "}
                  <span className="rounded bg-surface-variant px-1.5 py-0.5 font-mono font-semibold text-ink">{t.vehicle.plate}</span>
                </p>
              </div>
            </Card>
          )}
        </div>
      )}

      {seen && !FINAL.has(t.status) && (
        <p className="flex items-center gap-2 text-sm text-text-secondary">
          <span className="relative inline-flex h-2.5 w-2.5" aria-hidden>
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary/50" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-primary" />
          </span>
          Driver location updated at{" "}
          {seen.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Addis_Ababa" })}
        </p>
      )}

      <div className="flex gap-3 rounded-[var(--radius-card)] border-l-4 border-primary bg-primary-container p-4">
        <KeyIcon className="mt-0.5 h-6 w-6 shrink-0 text-primary" />
        <Bilingual
          className="text-sm text-ink"
          en="Give the driver your delivery code only when you have received the goods."
          am="የማድረሻ ኮድዎን ለሾፌሩ የሚሰጡት እቃውን ሲቀበሉ ብቻ ነው።"
        />
      </div>
      {!FINAL.has(t.status) && <Refresher />}
    </>
  );
}

function Loading() {
  return (
    <div className="flex flex-col gap-4" role="status" aria-live="polite">
      <span className="sr-only">Loading… / በመጫን ላይ…</span>
      <div className="rounded-[var(--radius-card)] border border-border bg-white p-6">
        <div className="flex animate-pulse gap-4">
          <div className="h-14 w-14 rounded-2xl bg-surface-variant" />
          <div className="flex flex-1 flex-col gap-2">
            <div className="h-3 w-24 rounded bg-surface-variant" />
            <div className="h-6 w-2/3 rounded bg-surface-variant" />
            <div className="h-6 w-1/2 rounded bg-surface-variant" />
          </div>
        </div>
        <div className="mt-6 grid animate-pulse grid-cols-5 gap-1.5">
          {STAGES.map(([e]) => (
            <div key={e} className="h-1.5 rounded-full bg-surface-variant" />
          ))}
        </div>
      </div>
      <p aria-hidden className="text-sm text-text-secondary">
        Loading… / በመጫን ላይ…
      </p>
    </div>
  );
}

/** The receiver's tracking page (API-055, FR-CUS-29/30): no login and no customer data. */
export default function TrackPage({ params }: PageProps<"/t/[token]">) {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-surface-variant">
        <div className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-4 py-8 sm:py-12">
          <p className="flex items-center gap-2 text-sm font-semibold text-primary">
            <BoxIcon className="h-5 w-5" />
            Your delivery <span lang="am">· የእርስዎ እቃ</span>
          </p>
          <Suspense fallback={<Loading />}>
            <Track params={params} />
          </Suspense>
        </div>
      </main>
    </>
  );
}
