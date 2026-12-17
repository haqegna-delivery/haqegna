import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";

import { Denied, EmptyState, PageHeader, Pagination, ProblemPanel, StatusChip, formatDateTime, offsetParam, param } from "@/components/admin/ui";
import { activeCities, adminGet } from "@/lib/server/admin-api";
import { getAdmin } from "@/lib/server/session";
import type { DriverRow, Page } from "@/lib/shared/admin-types";

const LIMIT = 50;
const TABS = {
  applications: "PENDING_REVIEW",
  changes: "CHANGES_REQUESTED",
  active: "ACTIVE",
  suspended: "SUSPENDED",
  all: undefined,
} as const;
type Tab = keyof typeof TABS;

/** Applications past their 48-hour review deadline (OBJ-7), as of this request. */
function overdueIds(items: DriverRow[]): Set<string> {
  const now = Date.now();
  return new Set(items.filter((d) => d.sla_due_at !== null && new Date(d.sla_due_at).getTime() < now).map((d) => d.id));
}

/** AS-08 drivers list with the application queue first (oldest first, 48-hour SLA). */
export default async function DriversPage({ searchParams }: PageProps<"/drivers">) {
  const admin = await getAdmin();
  if (!admin) redirect("/login?reason=expired");
  if (!admin.permissions.includes("drivers.view")) return <Denied />;
  const t = await getTranslations("drivers");
  const sp = await searchParams;
  const tabParam = param(sp.tab);
  const tab: Tab = tabParam && Object.hasOwn(TABS, tabParam) ? (tabParam as Tab) : "applications";
  const rawQ = param(sp.q)?.trim();
  const q = rawQ && rawQ.length >= 2 ? rawQ.slice(0, 100) : undefined;
  const offset = offsetParam(sp.offset);
  const [result, cities] = await Promise.all([
    adminGet<Page<DriverRow>>("/drivers", { status: TABS[tab], q, limit: LIMIT, offset }),
    activeCities(),
  ]);
  const cityName = new Map(cities.map((c) => [c.id, c.name_en]));
  const overdue = overdueIds(result.ok ? result.data.items : []);

  return (
    <div>
      <PageHeader title={t("title")}>
        <form action="/drivers" className="flex gap-2" role="search">
          <input type="hidden" name="tab" value={tab} />
          <label htmlFor="driver-search" className="sr-only">
            {t("search")}
          </label>
          <input
            id="driver-search"
            name="q"
            defaultValue={q ?? ""}
            minLength={2}
            maxLength={100}
            placeholder={t("searchPlaceholder")}
            className="field w-72"
          />
          <button type="submit" className="btn btn-plain">
            {t("search")}
          </button>
        </form>
      </PageHeader>
      <nav aria-label={t("tabs")} className="tabs">
        {(Object.keys(TABS) as Tab[]).map((key) => (
          <Link
            key={key}
            href={`/drivers?tab=${key}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
            aria-current={key === tab ? "page" : undefined}
            className="tab"
          >
            {t(`tab.${key}`)}
          </Link>
        ))}
      </nav>
      {!result.ok ? (
        <ProblemPanel problem={result.problem} />
      ) : result.data.items.length === 0 ? (
        <EmptyState>{t("empty")}</EmptyState>
      ) : (
        <>
          <div className="table-wrap"><table className="data-table">
            <thead>
              <tr>
                <th >{t("name")}</th>
                <th >{t("phone")}</th>
                <th >{t("city")}</th>
                <th >{t("status")}</th>
                <th >{t("submitted")}</th>
                <th >{t("slaDue")}</th>
              </tr>
            </thead>
            <tbody>
              {result.data.items.map((d) => {
                return (
                  <tr key={d.id}>
                    <td >
                      <Link href={`/drivers/${d.id}`} className="link">
                        {d.full_name ?? t("noName")}
                      </Link>
                    </td>
                    <td className="font-mono">{d.phone_masked}</td>
                    <td >{cityName.get(d.city_id) ?? "—"}</td>
                    <td >
                      <StatusChip status={d.status} />
                    </td>
                    <td >{formatDateTime(d.submitted_at)}</td>
                    <td className={`${overdue.has(d.id) ? "font-medium text-error" : ""}`}>
                      {formatDateTime(d.sla_due_at)}
                      {overdue.has(d.id) && ` · ${t("overdue")}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table></div>
          <Pagination basePath="/drivers" query={{ tab, q }} offset={offset} limit={LIMIT} total={result.data.total} />
        </>
      )}
    </div>
  );
}
