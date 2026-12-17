import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";

import { EmptyState, PageHeader, Panel, ProblemPanel, Tile, formatDateTime, formatMoney, param } from "@/components/admin/ui";
import { Icon, type IconName } from "@/components/portal/icons";
import { adminGet } from "@/lib/server/admin-api";
import { getAdmin } from "@/lib/server/session";
import type { AlertOut, AlertsOut, DashboardOut } from "@/lib/shared/ops-types";

const PERIODS = ["today", "7d", "30d", "12m"] as const;
type Period = (typeof PERIODS)[number];

const SEVERITY: Record<AlertOut["severity"], { row: string; badge: string; icon: IconName }> = {
  CRITICAL: { row: "border-error/40 bg-red-50", badge: "bg-error text-white", icon: "alert" },
  HIGH: { row: "border-warning/40 bg-amber-50", badge: "bg-warning text-white", icon: "alert" },
  MEDIUM: { row: "border-border bg-white", badge: "bg-surface-variant text-ink ring-1 ring-inset ring-border", icon: "info" },
  LOW: { row: "border-border bg-white", badge: "bg-surface-variant text-text-secondary ring-1 ring-inset ring-border", icon: "info" },
};

function percent(value: number | null): string {
  return value === null ? "—" : `${Math.round(value * 1000) / 10} %`;
}

function minutes(seconds: number | null): string {
  return seconds === null ? "—" : `${Math.round(seconds / 6) / 10} min`;
}

function alertHref(a: AlertOut): string | null {
  if (a.trip_id) return `/trips/${a.trip_id}`;
  if (a.driver_id) return `/drivers/${a.driver_id}`;
  return null;
}

/** AS-04 dashboard (API-210/211): figures for a period and live alerts, most urgent first. */
export default async function HomePage({ searchParams }: PageProps<"/">) {
  const admin = await getAdmin();
  if (!admin) redirect("/login?reason=expired");
  const t = await getTranslations("dashboard");
  if (!admin.permissions.includes("dashboard.view")) {
    const tp = await getTranslations("portal");
    return (
      <div className="max-w-2xl">
        <h1 className="mb-2 text-2xl font-semibold">{tp("welcome", { name: admin.full_name })}</h1>
      </div>
    );
  }
  const p = param((await searchParams).period);
  const period: Period = PERIODS.includes(p as Period) ? (p as Period) : "today";
  const [summary, alerts] = await Promise.all([
    adminGet<DashboardOut>("/dashboard/summary", { period }),
    adminGet<AlertsOut>("/dashboard/alerts"),
  ]);

  return (
    <div className="max-w-6xl">
      <PageHeader title={t("title")}>
        <nav aria-label={t("period")} className="tabs mb-0">
          {PERIODS.map((key) => (
            <Link
              key={key}
              href={key === "today" ? "/" : `/?period=${key}`}
              aria-current={key === period ? "page" : undefined}
              className="tab"
            >
              {t(`periods.${key}`)}
            </Link>
          ))}
        </nav>
      </PageHeader>

      <Panel title={t("alerts")} id="alerts">
        {!alerts.ok ? (
          <ProblemPanel problem={alerts.problem} />
        ) : alerts.data.items.length === 0 ? (
          <EmptyState>{t("noAlerts")}</EmptyState>
        ) : (
          <ul className="flex flex-col gap-2">
            {alerts.data.items.map((a, i) => {
              const href = alertHref(a);
              const sev = SEVERITY[a.severity];
              return (
                <li
                  key={`${a.kind}-${a.trip_id ?? a.driver_id ?? a.payment_id ?? i}`}
                  className={`flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-3 py-2.5 text-sm ${sev.row}`}
                >
                  <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${sev.badge}`}>
                    <Icon name={sev.icon} className="h-3.5 w-3.5" />
                    {t(`severity.${a.severity}`)}
                  </span>
                  <span className="font-semibold">{t(`alertKinds.${a.kind}`)}</span>
                  {href ? (
                    <Link href={href} className="link min-w-0">
                      {a.message}
                    </Link>
                  ) : (
                    <span className="min-w-0">{a.message}</span>
                  )}
                  <span className="ml-auto text-xs text-text-secondary">{formatDateTime(a.at)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      {!summary.ok ? (
        <ProblemPanel problem={summary.problem} />
      ) : (
        <>
          <p className="mb-3 text-sm text-text-secondary">
            {t("range", { from: formatDateTime(summary.data.period.start), to: formatDateTime(summary.data.period.end) })}
          </p>
          <TileGroup title={t("groupTrips")}>
            <Tile icon="trips" label={t("activeTrips")} value={summary.data.trips.active} />
            <Tile icon="check" label={t("completed")} value={summary.data.trips.completed} />
            <Tile icon="alert" label={t("noDriverFound")} value={summary.data.trips.no_driver_found} />
            <Tile icon="dashboard" label={t("matchRate")} value={percent(summary.data.trips.match_rate)} />
            <Tile icon="clock" label={t("timeToMatch")} value={minutes(summary.data.trips.median_time_to_match_s)} hint={t("median")} />
          </TileGroup>
          <TileGroup title={t("groupPeople")}>
            <Tile icon="liveMap" label={t("onlineDrivers")} value={summary.data.online_drivers} />
            <Tile icon="star" label={t("driverRating")} value={summary.data.average_driver_rating?.toFixed(2) ?? "—"} />
            <Tile icon="customers" label={t("customers")} value={summary.data.customers.total} />
            <Tile icon="drivers" label={t("drivers")} value={summary.data.drivers.total} />
          </TileGroup>
          <TileGroup title={t("groupMoney")}>
            <Tile icon="money" label={t("gmv")} value={formatMoney(summary.data.gmv.amount)} />
            <Tile icon="finance" label={t("commission")} value={formatMoney(summary.data.commission.amount)} hint={t("commissionHint")} />
            <Tile icon="pricing" label={t("digitalShare")} value={percent(summary.data.trips.digital_share)} />
          </TileGroup>
          <div className="grid gap-6 md:grid-cols-2">
            <Panel title={t("cancelledBy")}>
              <ByKey data={summary.data.trips.cancelled_by} empty={t("none")} />
            </Panel>
            <Panel title={t("openTickets")}>
              <ByKey data={summary.data.open_tickets_by_priority} empty={t("none")} />
            </Panel>
          </div>
          <Panel title={t("daily")}>
            <div className="-mx-5 overflow-x-auto border-y border-border"><table className="data-table">
              <thead>
                <tr>
                  <th>{t("day")}</th>
                  <th className="text-right">{t("completed")}</th>
                  <th className="text-right">{t("cancelled")}</th>
                  <th className="text-right">{t("noDriverFound")}</th>
                  <th className="text-right">{t("gmv")}</th>
                </tr>
              </thead>
              <tbody>
                {summary.data.days.map((d) => (
                  <tr key={d.date}>
                    <td className="whitespace-nowrap">{d.date}</td>
                    <td className="text-right">
                      <span className="inline-flex items-center gap-2">
                        <Bar value={d.completed} max={Math.max(1, ...summary.data.days.map((x) => x.completed))} />
                        <span className="w-8 text-right">{d.completed}</span>
                      </span>
                    </td>
                    <td className="text-right">{d.cancelled}</td>
                    <td className="text-right">{d.no_driver_found}</td>
                    <td className="text-right">{formatMoney(d.gmv.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          </Panel>
        </>
      )}
    </div>
  );
}

function ByKey({ data, empty }: { data: Record<string, number>; empty: string }) {
  const entries = Object.entries(data).filter(([, n]) => n > 0);
  if (entries.length === 0) return <p className="text-sm text-text-secondary">{empty}</p>;
  const max = Math.max(...entries.map(([, n]) => n));
  return (
    <dl className="grid grid-cols-[1fr_max-content_max-content] items-center gap-x-4 gap-y-2 text-sm">
      {entries.map(([k, n]) => (
        <div key={k} className="contents">
          <dt className="font-medium">{k}</dt>
          <dd>
            <Bar value={n} max={max} />
          </dd>
          <dd className="text-right font-semibold tabular-nums">{n}</dd>
        </div>
      ))}
    </dl>
  );
}

function TileGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-6" aria-label={title}>
      <h2 className="mb-2 text-xs font-semibold tracking-wide text-text-secondary uppercase">{title}</h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">{children}</div>
    </section>
  );
}

/** Completed trips per day as a bar length (position and length read faster than numbers). */
function Bar({ value, max }: { value: number; max: number }) {
  const w = Math.round((value / max) * 96);
  return (
    <svg width="100" height="8" viewBox="0 0 100 8" aria-hidden className="hidden sm:block">
      <rect x="0" y="0" width="100" height="8" rx="4" fill="#e8f5ee" />
      {w > 0 && <rect x="0" y="0" width={Math.max(4, w)} height="8" rx="4" fill="#0b6e4f" />}
    </svg>
  );
}
