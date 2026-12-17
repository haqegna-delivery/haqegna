import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";

import { Denied, EmptyState, PageHeader, Pagination, ProblemPanel, StatusChip, formatDateTime, offsetParam, param } from "@/components/admin/ui";
import { adminGet } from "@/lib/server/admin-api";
import { getAdmin } from "@/lib/server/session";
import type { CustomersOut } from "@/lib/shared/ops-types";

const LIMIT = 50;
const TABS = { all: undefined, active: "ACTIVE", suspended: "SUSPENDED" } as const;
type Tab = keyof typeof TABS;

/** AS-16 customers (API-220): search by phone or name, filter by status or unpaid balance. */
export default async function CustomersPage({ searchParams }: PageProps<"/customers">) {
  const admin = await getAdmin();
  if (!admin) redirect("/login?reason=expired");
  if (!admin.permissions.includes("customers.view")) return <Denied />;
  const t = await getTranslations("customers");
  const sp = await searchParams;
  const tabParam = param(sp.tab);
  const tab: Tab = tabParam && Object.hasOwn(TABS, tabParam) ? (tabParam as Tab) : "all";
  const rawQ = param(sp.q)?.trim();
  const q = rawQ && rawQ.length >= 2 ? rawQ.slice(0, 100) : undefined;
  const owing = param(sp.owing) === "1" ? "1" : undefined;
  const offset = offsetParam(sp.offset);
  const result = await adminGet<CustomersOut>("/customers", {
    status: TABS[tab],
    q,
    has_balance: owing ? "true" : undefined,
    limit: LIMIT,
    offset,
  });

  return (
    <div>
      <PageHeader title={t("title")}>
        <form action="/customers" className="flex flex-wrap items-center gap-2" role="search">
          <input type="hidden" name="tab" value={tab} />
          <label className="sr-only" htmlFor="customer-search">
            {t("search")}
          </label>
          <input
            id="customer-search"
            name="q"
            defaultValue={q ?? ""}
            minLength={2}
            maxLength={100}
            placeholder={t("searchPlaceholder")}
            className="field w-72"
          />
          <label className="text-sm">
            <input type="checkbox" name="owing" value="1" defaultChecked={owing === "1"} className="mr-1" />
            {t("owing")}
          </label>
          <button type="submit" className="btn btn-plain">
            {t("search")}
          </button>
        </form>
      </PageHeader>
      <nav aria-label={t("tabs")} className="tabs">
        {(Object.keys(TABS) as Tab[]).map((key) => (
          <Link
            key={key}
            href={`/customers?tab=${key}`}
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
                <th >{t("status")}</th>
                <th className="text-right">{t("trips")}</th>
                <th className="text-right">{t("rating")}</th>
                <th >{t("registered")}</th>
              </tr>
            </thead>
            <tbody>
              {result.data.items.map((c) => (
                <tr key={c.user_id}>
                  <td >
                    <Link href={`/customers/${c.user_id}`} className="link">
                      {c.full_name ?? t("noName")}
                    </Link>
                  </td>
                  <td className="font-mono">{c.phone_e164}</td>
                  <td >
                    <StatusChip status={c.status} />
                  </td>
                  <td className="text-right">{c.completed_trips}</td>
                  <td className="text-right">{c.rating_avg?.toFixed(2) ?? "—"}</td>
                  <td >{formatDateTime(c.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
          <Pagination basePath="/customers" query={{ tab, q, owing }} offset={offset} limit={LIMIT} total={result.data.total} />
        </>
      )}
    </div>
  );
}
