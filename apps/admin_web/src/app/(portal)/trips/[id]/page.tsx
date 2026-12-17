import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { notFound, redirect } from "next/navigation";

import { AssignTrip, CancelTrip, PodOverride } from "@/components/admin/trip-actions";
import { Denied, Facts, PageHeader, Panel, ProblemPanel, StatusChip, formatDateTime, formatMoney } from "@/components/admin/ui";
import { activeCities, adminGet } from "@/lib/server/admin-api";
import { getAdmin } from "@/lib/server/session";
import type { AdminTripDetailOut, CancellationOptionsOut, MoneyOut } from "@/lib/shared/ops-types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ASSIGNABLE = new Set(["SEARCHING", "DRIVER_ASSIGNED", "ARRIVED_AT_PICKUP"]);
const POD_OVERRIDABLE = new Set(["ARRIVED_AT_DROPOFF", "DELIVERY_FAILED"]);

const money = (m: MoneyOut | null | undefined) => formatMoney(m?.amount);

/** AS-14 trip detail (API-251) with the operations actions (API-253…255). */
export default async function TripPage({ params }: PageProps<"/trips/[id]">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const admin = await getAdmin();
  if (!admin) redirect("/login?reason=expired");
  if (!admin.permissions.includes("trips.view")) return <Denied />;
  const t = await getTranslations("trip");
  const can = (p: string) => admin.permissions.includes(p);
  const [result, cities] = await Promise.all([adminGet<AdminTripDetailOut>(`/trips/${id}`), activeCities()]);
  if (!result.ok) {
    return (
      <div>
        <PageHeader title={t("title")} />
        <ProblemPanel problem={result.problem} />
      </div>
    );
  }
  const d = result.data;
  const trip = d.trip;
  const options = can("trips.cancel") ? await adminGet<CancellationOptionsOut>(`/trips/${id}/cancellation`) : null;
  const cityName = cities.find((c) => c.id === d.city_id)?.name_en ?? "—";
  const person = (p: { full_name: string | null; phone: string } | null) => (p ? `${p.full_name ?? "—"} · ${p.phone}` : "—");

  const canAssign = can("trips.dispatch") && ASSIGNABLE.has(trip.status);
  const canOverride = can("trips.pod_override") && POD_OVERRIDABLE.has(trip.status);
  const canCancel = Boolean(options?.ok && options.data.allowed);
  const actionsVisible = canAssign || canOverride || canCancel || Boolean(d.fit_override_by);
  return (
    <div className="max-w-7xl">
      <p className="mb-3 text-sm">
        <Link href="/trips" className="link">
          {t("back")}
        </Link>
      </p>
      <PageHeader title={trip.reference}>
        <StatusChip status={trip.status} />
      </PageHeader>
      <p className="-mt-4 mb-6 text-sm text-text-secondary">
        {[trip.vehicle_category.name_en, trip.service_type.name_en, cityName].join(" · ")}
      </p>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0">
          <section className="card mb-6 p-5" aria-label={`${t("pickup")} → ${t("dropoff")}`}>
            <ol className="relative flex flex-col gap-5">
              <span aria-hidden className="absolute top-3 bottom-3 left-[0.6875rem] w-0.5 border-l-2 border-dashed border-border" />
              {[
                [t("pickup"), trip.pickup, "bg-primary"],
                [t("dropoff"), trip.dropoff, "bg-accent"],
              ].map(([label, stop, dot]) => {
                const st = stop as typeof trip.pickup;
                return (
                  <li key={label as string} className="relative flex gap-4">
                    <span className={`relative z-10 mt-0.5 h-6 w-6 shrink-0 rounded-full border-4 border-white ${dot as string} shadow`} aria-hidden />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold tracking-wide text-text-secondary uppercase">{label as string}</p>
                      <p className="font-medium break-words text-ink">{st.address_text}</p>
                      {st.landmark_note && <p className="text-sm text-text-secondary">{st.landmark_note}</p>}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title={t("summary")}>
              <Facts
                rows={[
                  [t("city"), cityName],
                  [t("service"), trip.service_type.name_en],
                  [t("vehicle"), trip.vehicle_category.name_en],
                  [t("orderReference"), trip.customer_order_reference],
                  [t("helpers"), trip.helpers_count],
                  [t("payment"), `${trip.payment.method} · ${trip.payment.status}`],
                ]}
              />
            </Panel>
            <Panel title={t("parties")}>
              <Facts
                rows={[
                  [
                    t("customer"),
                    can("customers.view") ? (
                      <Link href={`/customers/${d.customer.id}`} className="link">
                        {person(d.customer)}
                      </Link>
                    ) : (
                      person(d.customer)
                    ),
                  ],
                  [
                    t("driver"),
                    d.driver ? (
                      <Link href={`/drivers/${d.driver.id}`} className="link">
                        {person(d.driver)}
                      </Link>
                    ) : (
                      "—"
                    ),
                  ],
                  [t("receiver"), `${trip.receiver.name} · ${trip.receiver.phone}`],
                  [t("cancelledBy"), d.cancelled_by ? `${d.cancelled_by} · ${d.cancel_reason_code ?? ""} ${d.cancel_reason_note ?? ""}` : null],
                ]}
              />
            </Panel>
          </div>

          <Panel title={t("timeline")}>
            <ol className="relative flex flex-col gap-4">
              <span aria-hidden className="absolute top-2 bottom-2 left-[0.4375rem] w-0.5 bg-border" />
              {d.timeline.map((e, i) => (
                <li key={`${e.at}-${i}`} className="relative flex gap-4">
                  <span
                    aria-hidden
                    className={`relative z-10 mt-1 h-4 w-4 shrink-0 rounded-full border-[3px] border-white shadow ${i === d.timeline.length - 1 ? "bg-primary" : "bg-field"}`}
                  />
                  <div className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 text-sm">
                    <p className="font-medium text-ink">
                      {e.from_status ?? "—"} → {e.to_status}
                    </p>
                    <p className="text-xs text-text-secondary">{formatDateTime(e.at)}</p>
                    <p className="basis-full text-text-secondary">
                      {e.actor_type}
                      {[e.reason_code, e.note].filter(Boolean).length > 0 && ` · ${[e.reason_code, e.note].filter(Boolean).join(" · ")}`}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </Panel>

          {d.proofs.length > 0 && (
            <Panel title={t("proofs")}>
              <ul className="flex flex-col gap-2 text-sm">
                {d.proofs.map((p) => (
                  <li key={`${p.proof_type}-${p.at}`} className="subcard p-3">
                    <span className="font-semibold">{p.proof_type}</span> · {p.method} · {p.receiver_name ?? "—"} · {formatDateTime(p.at)}
                    {p.distance_to_stop_m !== null && ` · ${p.distance_to_stop_m} m`}
                    {p.override_reason && <span className="block text-text-secondary">{t("override", { reason: p.override_reason })}</span>}
                  </li>
                ))}
              </ul>
            </Panel>
          )}

      <Panel title={t("offers")}>
        {d.offers.length === 0 ? (
          <p className="text-sm text-text-secondary">{t("none")}</p>
        ) : (
          <div className="-mx-5 overflow-x-auto border-y border-border"><table className="data-table">
            <thead>
              <tr>
                <th>{t("round")}</th>
                <th>{t("driver")}</th>
                <th className="text-right">{t("distance")}</th>
                <th>{t("status")}</th>
                <th>{t("sent")}</th>
              </tr>
            </thead>
            <tbody>
              {d.offers.map((o) => (
                <tr key={o.id}>
                  <td>
                    {o.round}.{o.rank_in_round}
                  </td>
                  <td>
                    <Link href={`/drivers/${o.driver_id}`} className="link font-mono">
                      {o.driver_id.slice(0, 8)}
                    </Link>
                  </td>
                  <td className="text-right">{(o.pickup_distance_m / 1000).toFixed(1)} km</td>
                  <td>
                    {o.status}
                    {o.decline_reason ? ` · ${o.decline_reason}` : ""}
                  </td>
                  <td>{formatDateTime(o.sent_at)}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </Panel>

      <div className="grid gap-6 md:grid-cols-2">
        <Panel title={t("payments")}>
          {d.payments.length === 0 ? (
            <p className="text-sm text-text-secondary">{t("none")}</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {d.payments.map((p) => (
                <li key={p.id}>
                  {p.purpose} · {p.method} · {formatMoney(p.amount_santim)} · {p.status} · {formatDateTime(p.created_at)}
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title={t("tickets")}>
          {d.tickets.length === 0 ? (
            <p className="text-sm text-text-secondary">{t("none")}</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {d.tickets.map((k) => (
                <li key={k.id}>
                  <span className="font-mono">{k.reference}</span> · {k.ticket_type} · {k.priority} · {k.status} · {k.subject}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {d.postings.length > 0 && (
        <Panel title={t("postings")}>
          <ul className="space-y-2 text-sm">
            {d.postings.map((p) => (
              <li key={p.transaction_id}>
                <span className="font-medium">{p.tx_type}</span> · {p.description}
                <ul className="ml-4 text-text-secondary">
                  {p.lines.map((l, i) => (
                    <li key={i}>
                      {l.account_type}: {formatMoney(l.amount)}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </Panel>
      )}
        </div>

        <aside className="flex min-w-0 flex-col xl:sticky xl:top-24">
          {actionsVisible && (
            <Panel title={t("actions")}>
              <div className="flex flex-col items-stretch gap-3 [&_button]:w-full">
                {canAssign && <AssignTrip tripId={id} reassign={trip.status !== "SEARCHING"} />}
                {canOverride && <PodOverride tripId={id} />}
                {canCancel && options?.ok && <CancelTrip tripId={id} options={options.data} />}
              </div>
              {d.fit_override_by && (
                <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm">{t("fitOverridden", { reason: d.fit_override_reason ?? "" })}</p>
              )}
            </Panel>
          )}
          <Panel title={t("money")}>
            <dl className="flex flex-col gap-2 text-sm tabular-nums">
              {(
                [
                  [t("quoted"), d.money.quoted_total],
                  [t("waitingFee"), d.money.waiting_fee],
                  [t("adjustment"), d.money.adjustment],
                  [t("discount"), d.money.discount],
                  [t("cancellationFee"), d.money.cancellation_fee],
                  [t("priorBalance"), d.money.prior_balance],
                ] as const
              ).map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4">
                  <dt className="text-text-secondary">{label}</dt>
                  <dd>{money(value)}</dd>
                </div>
              ))}
              <div className="mt-1 flex justify-between gap-4 border-t border-border pt-3 text-base font-bold">
                <dt>{t("finalTotal")}</dt>
                <dd>{money(d.money.final_total)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-text-secondary">{t("commission")}</dt>
                <dd>{money(d.money.commission)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-text-secondary">{t("driverEarning")}</dt>
                <dd>{money(d.money.driver_earning)}</dd>
              </div>
            </dl>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
