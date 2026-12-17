import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";

import { Denied, EmptyState, PageHeader, ProblemPanel, formatDateTime, param } from "@/components/admin/ui";
import { adminGet } from "@/lib/server/admin-api";
import { getAdmin } from "@/lib/server/session";
import type { AuditLogsOut } from "@/lib/shared/ops-types";

const LIMIT = 50;
const ACTORS = ["ADMIN", "CUSTOMER", "DRIVER", "SYSTEM"] as const;
const ACTION = /^[a-z_]{2,40}(\.[a-z_]{2,40})?\.?$/;
const ENTITY = /^[a-z_]{2,40}$/;

/** AS-30 audit log (API-320): read-only, newest first, keyset pages. */
export default async function AuditPage({ searchParams }: PageProps<"/audit">) {
  const admin = await getAdmin();
  if (!admin) redirect("/login?reason=expired");
  if (!admin.permissions.includes("audit.view")) return <Denied />;
  const t = await getTranslations("audit");
  const sp = await searchParams;
  const actorParam = param(sp.actor_type);
  const actorType = ACTORS.find((a) => a === actorParam);
  const actionParam = param(sp.action)?.trim();
  const action = actionParam && ACTION.test(actionParam) ? actionParam : undefined;
  const entityParam = param(sp.entity_type)?.trim();
  const entityType = entityParam && ENTITY.test(entityParam) ? entityParam : undefined;
  const entityId = param(sp.entity_id)?.trim().slice(0, 64) || undefined;
  const before = Number(param(sp.before_id));
  const beforeId = Number.isInteger(before) && before > 0 ? before : undefined;
  const result = await adminGet<AuditLogsOut>("/audit-logs", {
    actor_type: actorType,
    action,
    entity_type: entityType,
    entity_id: entityId,
    before_id: beforeId,
    limit: LIMIT,
  });
  const keep = new URLSearchParams();
  for (const [k, v] of Object.entries({ actor_type: actorType, action, entity_type: entityType, entity_id: entityId })) if (v) keep.set(k, v);

  return (
    <div>
      <PageHeader title={t("title")} />
      <form action="/audit" className="mb-4 flex flex-wrap gap-2 text-sm" role="search">
        <select name="actor_type" defaultValue={actorType ?? ""} className="field" aria-label={t("actor")}>
          <option value="">{t("anyActor")}</option>
          {ACTORS.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
        <input name="action" defaultValue={action ?? ""} placeholder={t("actionPlaceholder")} className="field w-48" aria-label={t("action")} />
        <input name="entity_type" defaultValue={entityType ?? ""} placeholder={t("entityPlaceholder")} className="field w-36" aria-label={t("entity")} />
        <input name="entity_id" defaultValue={entityId ?? ""} placeholder={t("entityIdPlaceholder")} className="field w-80 font-mono" aria-label={t("entityId")} />
        <button type="submit" className="btn btn-plain">
          {t("filter")}
        </button>
      </form>
      {!result.ok ? (
        <ProblemPanel problem={result.problem} />
      ) : result.data.items.length === 0 ? (
        <EmptyState>{t("empty")}</EmptyState>
      ) : (
        <>
          <div className="table-wrap"><table className="data-table">
            <thead>
              <tr>
                <th >{t("at")}</th>
                <th >{t("actor")}</th>
                <th >{t("action")}</th>
                <th >{t("entity")}</th>
                <th >{t("reason")}</th>
                <th >{t("change")}</th>
              </tr>
            </thead>
            <tbody>
              {result.data.items.map((row) => (
                <tr key={row.id} className="align-top">
                  <td className="whitespace-nowrap">{formatDateTime(row.occurred_at)}</td>
                  <td >
                    {row.actor_type}
                    {row.actor_id && <span className="block font-mono text-xs text-text-secondary">{row.actor_id}</span>}
                  </td>
                  <td className="font-mono">{row.action}</td>
                  <td >
                    {row.entity_type}
                    <span className="block font-mono text-xs text-text-secondary">{row.entity_id}</span>
                  </td>
                  <td >{row.reason ?? "—"}</td>
                  <td >
                    <details>
                      <summary className="cursor-pointer text-primary">{t("show")}</summary>
                      <pre className="mt-1 max-w-md overflow-x-auto whitespace-pre-wrap text-xs">
                        {JSON.stringify({ before: row.before_state, after: row.after_state, ip: row.ip_address, request_id: row.request_id }, null, 2)}
                      </pre>
                    </details>
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
          {result.data.next_before_id !== null && (
            <p className="mt-4 text-sm">
              <Link className="link" href={`/audit?${new URLSearchParams([...keep, ["before_id", String(result.data.next_before_id)]])}`}>
                {t("older")}
              </Link>
            </p>
          )}
        </>
      )}
    </div>
  );
}
