import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { Icon, type IconName } from "@/components/portal/icons";
import type { Problem } from "@/lib/shared/problem";

const TZ = "Africa/Addis_Ababa";

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: TZ }).format(
    new Date(value),
  );
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  // Plain dates (YYYY-MM-DD) are calendar dates: format them without a time-zone shift.
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00Z`) : new Date(value);
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: TZ }).format(date);
}

type Tone = "success" | "warning" | "error" | "info" | "neutral" | "progress";

const TONE_OF: Record<string, Tone> = {
  ACTIVE: "success", APPROVED: "success", PROVIDED: "success", COMPLETED: "success", DELIVERED: "success",
  SUCCEEDED: "success", RESOLVED: "success",
  PENDING: "warning", PENDING_REVIEW: "warning", CHANGES_REQUESTED: "warning", WAITING_ON_USER: "warning",
  PARTIALLY_FAILED: "warning", ESCALATED: "warning", NO_DRIVER_FOUND: "warning", RETURNING: "warning",
  REJECTED: "error", SUSPENDED: "error", EXPIRED: "error", CANCELLED: "error", FAILED: "error",
  DELIVERY_FAILED: "error", DEACTIVATED: "error",
  SEARCHING: "progress", DRIVER_ASSIGNED: "progress", ARRIVED_AT_PICKUP: "progress", LOADING: "progress",
  IN_TRANSIT: "progress", ARRIVED_AT_DROPOFF: "progress", PROCESSING: "progress", IN_PROGRESS: "progress",
  OPEN: "info", REOPENED: "info", SCHEDULED: "info", REGISTERED: "info",
};

const TONE_STYLE: Record<Tone, { chip: string; icon: IconName }> = {
  success: { chip: "bg-green-50 text-success ring-success/30", icon: "check" },
  warning: { chip: "bg-amber-50 text-warning ring-warning/30", icon: "alert" },
  error: { chip: "bg-red-50 text-error ring-error/30", icon: "x" },
  info: { chip: "bg-blue-50 text-info ring-info/30", icon: "info" },
  progress: { chip: "bg-primary-container text-primary ring-primary/30", icon: "clock" },
  neutral: { chip: "bg-surface-variant text-text-secondary ring-border", icon: "dot" },
};

/** Status as icon + word + tone: never colour alone (WCAG 1.4.1). */
export async function StatusChip({ status }: { status: string }) {
  const t = await getTranslations("status");
  const label = t.has(status) ? t(status) : status;
  const tone = TONE_STYLE[TONE_OF[status] ?? "neutral"];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset ${tone.chip}`}
    >
      <Icon name={tone.icon} className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}

export async function Denied() {
  const t = await getTranslations("portal");
  return (
    <div role="alert" className="card mx-auto mt-8 flex max-w-lg flex-col items-center gap-3 p-8 text-center">
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-surface-variant text-text-secondary">
        <Icon name="lock" className="h-6 w-6" />
      </span>
      <h1 className="text-xl font-semibold">{t("denied")}</h1>
      <p className="text-text-secondary">{t("deniedBody")}</p>
    </div>
  );
}

/** Error panel with the request ID (DOC-13 §3). */
export async function ProblemPanel({ problem }: { problem: Problem }) {
  const t = await getTranslations("common");
  const message =
    problem.status === 404
      ? t("errors.notFound")
      : problem.status === 403
        ? t("errors.forbidden")
        : problem.status === 503
          ? t("errors.offline")
          : t("errors.generic");
  return (
    <div role="alert" className="flex max-w-xl gap-3 rounded-xl border border-error/30 bg-red-50 px-4 py-3">
      <Icon name="alert" className="mt-0.5 h-5 w-5 shrink-0 text-error" />
      <div>
        <p className="font-medium text-ink">{message}</p>
        {problem.request_id && <p className="text-sm text-text-secondary">{t("requestId", { id: problem.request_id })}</p>}
      </div>
    </div>
  );
}

/** A list with nothing in it: says so plainly instead of a blank area. */
export function EmptyState({ children, icon = "inbox" }: { children: ReactNode; icon?: IconName }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-12 text-center">
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary-container text-primary">
        <Icon name={icon} className="h-6 w-6" />
      </span>
      <p className="max-w-md text-text-secondary">{children}</p>
    </div>
  );
}

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-2xl font-bold tracking-tight text-ink">{title}</h1>
      {children}
    </div>
  );
}

export function Panel({ title, children, id }: { title: string; children: ReactNode; id?: string }) {
  return (
    <section id={id} aria-labelledby={id ? `${id}-title` : undefined} className="card mb-6 p-5">
      <h2 id={id ? `${id}-title` : undefined} className="mb-4 text-base font-semibold text-ink">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-1 text-sm sm:grid-cols-[max-content_1fr] sm:gap-y-2">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-text-secondary">{label}</dt>
          <dd className="mb-2 min-w-0 break-words font-medium text-ink sm:mb-0">{value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Server-side pagination links keeping the other query parameters. */
export async function Pagination({
  basePath,
  query,
  offset,
  limit,
  total,
}: {
  basePath: string;
  query: Record<string, string | undefined>;
  offset: number;
  limit: number;
  total: number;
}) {
  const t = await getTranslations("table");
  const href = (nextOffset: number) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) if (v) params.set(k, v);
    if (nextOffset > 0) params.set("offset", String(nextOffset));
    const s = params.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  const from = total === 0 ? 0 : offset + 1;
  const to = Math.min(offset + limit, total);
  return (
    <nav aria-label={t("pages")} className="mt-4 flex flex-wrap items-center gap-3 text-sm">
      <span className="mr-auto text-text-secondary">{t("range", { from, to, total })}</span>
      {offset > 0 && (
        <Link className="btn btn-plain" href={href(Math.max(0, offset - limit))}>
          {t("previous")}
        </Link>
      )}
      {to < total && (
        <Link className="btn btn-plain" href={href(offset + limit)}>
          {t("next")}
        </Link>
      )}
    </nav>
  );
}

/** First value of a search parameter. */
export function param(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Non-negative integer offset from the query, defaulting to 0. */
export function offsetParam(value: string | string[] | undefined): number {
  const n = Number(param(value));
  return Number.isInteger(n) && n >= 0 && n <= 1_000_000 ? n : 0;
}

/** Santim as birr, e.g. "1,234.50 ETB" (all amounts are integer santim, DOC-16). */
export function formatMoney(santim: number | null | undefined): string {
  if (santim === null || santim === undefined) return "—";
  const birr = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(santim / 100);
  return `${birr} ETB`;
}

/** A labelled figure on the dashboard. */
export function Tile({ label, value, hint, icon }: { label: string; value: ReactNode; hint?: ReactNode; icon?: IconName }) {
  return (
    <div className="card flex flex-col gap-1 p-4">
      <p className="flex items-center gap-2 text-sm font-medium text-text-secondary">
        {icon && (
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-primary-container text-primary">
            <Icon name={icon} className="h-4 w-4" />
          </span>
        )}
        {label}
      </p>
      <p className="mt-1 text-2xl font-bold tabular-nums text-ink">{value}</p>
      {hint && <p className="text-xs text-text-secondary">{hint}</p>}
    </div>
  );
}
