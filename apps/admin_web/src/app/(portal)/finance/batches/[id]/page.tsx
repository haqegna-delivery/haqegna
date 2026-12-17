import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { notFound, redirect } from "next/navigation";

import { BatchActions, PayoutResult } from "@/components/admin/finance-actions";
import { Denied, Facts, PageHeader, Panel, ProblemPanel, StatusChip, formatDate, formatDateTime, formatMoney } from "@/components/admin/ui";
import { adminGet } from "@/lib/server/admin-api";
import { getAdmin } from "@/lib/server/session";
import type { BatchDetailOut } from "@/lib/shared/finance-types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** AS-23 payout batch (API-281…284): masked accounts; full numbers only in the transfer file. */
export default async function BatchPage({ params }: PageProps<"/finance/batches/[id]">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const admin = await getAdmin();
  if (!admin) redirect("/login?reason=expired");
  if (!admin.permissions.includes("finance.view")) return <Denied />;
  const t = await getTranslations("finance");
  const result = await adminGet<BatchDetailOut>(`/finance/payout-batches/${id}`);
  if (!result.ok) {
    return (
      <div>
        <PageHeader title={t("batch")} />
        <ProblemPanel problem={result.problem} />
      </div>
    );
  }
  const b = result.data;
  const can = (p: string) => admin.permissions.includes(p);
  // Maker-checker: the admin who generated a batch cannot approve it (the backend refuses too).
  const canApprove = can("finance.approve") && b.created_by !== admin.id;
  const canPay = can("finance.payouts");
  return (
    <div className="max-w-6xl">
      <p className="mb-2 text-sm">
        <Link href="/finance?tab=payouts" className="link">
          {t("back")}
        </Link>
      </p>
      <PageHeader title={t("batchTitle", { from: formatDate(b.period_start), to: formatDate(b.period_end) })}>
        <StatusChip status={b.status} />
      </PageHeader>
      <div className="grid gap-6 md:grid-cols-2">
        <Panel title={t("summary")}>
          <Facts
            rows={[
              [t("total"), formatMoney(b.total.amount)],
              [t("payouts"), b.payout_count],
              [t("created"), formatDateTime(b.created_at)],
              [t("approvedAt"), formatDateTime(b.approved_at)],
              [t("executedAt"), formatDateTime(b.executed_at)],
              [t("executionMethod"), b.execution_method],
            ]}
          />
        </Panel>
        <Panel title={t("actions")}>
          {b.status === "DRAFT" && b.created_by === admin.id && <p className="mb-2 text-sm text-text-secondary">{t("ownBatch")}</p>}
          {b.status === "PROCESSING" && <p className="mb-2 text-sm text-text-secondary">{t("processingHelp")}</p>}
          <BatchActions batchId={b.id} status={b.status} canApprove={canApprove} canPay={canPay} />
        </Panel>
      </div>
      <Panel title={t("payouts")}>
        {b.payouts.length === 0 ? (
          <p className="text-sm text-text-secondary">{t("none")}</p>
        ) : (
          <div className="-mx-5 overflow-x-auto border-y border-border"><table className="data-table">
            <thead>
              <tr>
                <th >{t("driver")}</th>
                <th >{t("account")}</th>
                <th className="text-right">{t("amount")}</th>
                <th >{t("status")}</th>
                <th >{t("result")}</th>
              </tr>
            </thead>
            <tbody>
              {b.payouts.map((p) => (
                <tr key={p.id} className="align-top">
                  <td >
                    <Link href={`/drivers/${p.driver_id}`} className="link">
                      {p.driver_name ?? p.driver_id.slice(0, 8)}
                    </Link>
                  </td>
                  <td >
                    {p.method.method_type} {p.method.bank_code ?? ""} · {p.method.account_name} · ••••{p.method.account_last4}
                  </td>
                  <td className="text-right">{formatMoney(p.amount.amount)}</td>
                  <td >
                    <StatusChip status={p.status} />
                  </td>
                  <td >
                    {p.status === "PROCESSING" && canPay ? (
                      <PayoutResult payoutId={p.id} />
                    ) : (
                      <span className="text-text-secondary">{p.provider_reference ?? p.failure_reason ?? "—"}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </Panel>
    </div>
  );
}
