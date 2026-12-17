import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";

import { Denied, EmptyState, PageHeader, ProblemPanel, StatusChip, formatDateTime, param } from "@/components/admin/ui";
import { adminGet } from "@/lib/server/admin-api";
import { getAdmin } from "@/lib/server/session";
import type { AdminTicketsOut } from "@/lib/shared/finance-types";

const VIEWS = { open: undefined, mine: "mine", unassigned: "unassigned", breaching: "breaching", resolved: undefined, closed: undefined } as const;
type View = keyof typeof VIEWS;
const PRIORITIES = ["LOW", "NORMAL", "HIGH", "URGENT"] as const;
const CURSOR = /^[A-Za-z0-9_=-]{1,200}$/;

/** AS-25 support queue (API-300): open tickets first by SLA; cursor pages. */
export default async function SupportPage({ searchParams }: PageProps<"/support">) {
  const admin = await getAdmin();
  if (!admin) redirect("/login?reason=expired");
  if (!admin.permissions.includes("support.view")) return <Denied />;
  const t = await getTranslations("support");
  const sp = await searchParams;
  const viewParam = param(sp.view);
  const view: View = viewParam && Object.hasOwn(VIEWS, viewParam) ? (viewParam as View) : "open";
  const priority = PRIORITIES.find((p) => p === param(sp.priority));
  const cursorParam = param(sp.cursor);
  const cursor = cursorParam && CURSOR.test(cursorParam) ? cursorParam : undefined;
  const status = view === "resolved" ? "RESOLVED" : view === "closed" ? "CLOSED" : "open";
  const result = await adminGet<AdminTicketsOut>("/support/tickets", { status, view: VIEWS[view], priority, cursor, limit: 50 });

  return (
    <div>
      <PageHeader title={t("title")}>
        <form action="/support" className="flex gap-2 text-sm">
          <input type="hidden" name="view" value={view} />
          <select name="priority" defaultValue={priority ?? ""} className="field" aria-label={t("priority")}>
            <option value="">{t("anyPriority")}</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <button type="submit" className="btn btn-plain">
            {t("filter")}
          </button>
        </form>
      </PageHeader>
      <nav aria-label={t("views")} className="tabs">
        {(Object.keys(VIEWS) as View[]).map((key) => (
          <Link
            key={key}
            href={`/support?view=${key}`}
            aria-current={key === view ? "page" : undefined}
            className="tab"
          >
            {t(`view.${key}`)}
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
                <th >{t("reference")}</th>
                <th >{t("subject")}</th>
                <th >{t("requester")}</th>
                <th >{t("type")}</th>
                <th >{t("priority")}</th>
                <th >{t("status")}</th>
                <th >{t("sla")}</th>
              </tr>
            </thead>
            <tbody>
              {result.data.items.map((k) => (
                <tr key={k.id}>
                  <td >
                    <Link href={`/support/${k.id}`} className="link font-mono">
                      {k.reference}
                    </Link>
                  </td>
                  <td >{k.subject}</td>
                  <td >
                    {k.requester_name ?? k.requester_phone} · {k.requester_role}
                  </td>
                  <td >{k.ticket_type}</td>
                  <td >{k.priority}</td>
                  <td >
                    <StatusChip status={k.status} />
                  </td>
                  <td className={`${k.sla_breached ? "font-medium text-error" : ""}`}>
                    {formatDateTime(k.sla_due_at)}
                    {k.sla_breached && ` · ${t("breached")}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
          {result.data.next_cursor && (
            <p className="mt-4 text-sm">
              <Link
                className="link"
                href={`/support?${new URLSearchParams({ view, ...(priority ? { priority } : {}), cursor: result.data.next_cursor })}`}
              >
                {t("more")}
              </Link>
            </p>
          )}
        </>
      )}
    </div>
  );
}
