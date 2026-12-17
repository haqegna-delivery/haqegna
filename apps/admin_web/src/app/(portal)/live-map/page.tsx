import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";

import { Denied, EmptyState, PageHeader, ProblemPanel, formatDateTime } from "@/components/admin/ui";
import { activeCities, adminGet } from "@/lib/server/admin-api";
import { getAdmin } from "@/lib/server/session";
import type { LiveDriversOut } from "@/lib/shared/ops-types";

/**
 * AS-12 live operations (API-212) as a list. The map view needs the Maps JavaScript API key
 * (DOC-17 §2), which is not configured; DOC-17's fallback is a list. Reload for fresh data.
 */
export default async function LivePage() {
  const admin = await getAdmin();
  if (!admin) redirect("/login?reason=expired");
  if (!admin.permissions.includes("trips.monitor")) return <Denied />;
  const t = await getTranslations("live");
  const [result, cities] = await Promise.all([adminGet<LiveDriversOut>("/live/drivers"), activeCities()]);
  const cityName = new Map(cities.map((c) => [c.id, c.name_en]));
  return (
    <div>
      <PageHeader title={t("title")}>
        <Link href="/live-map" className="btn btn-plain">
          {t("refresh")}
        </Link>
      </PageHeader>
      <p className="mb-4 text-sm text-text-secondary">{t("noMap")}</p>
      {!result.ok ? (
        <ProblemPanel problem={result.problem} />
      ) : result.data.items.length === 0 ? (
        <EmptyState>{t("empty")}</EmptyState>
      ) : (
        <>
          <p className="mb-2 text-sm">{t("asOf", { at: formatDateTime(result.data.at), count: result.data.items.length })}</p>
          <div className="table-wrap"><table className="data-table">
            <thead>
              <tr>
                <th >{t("driver")}</th>
                <th >{t("driverId")}</th>
                <th >{t("city")}</th>
                <th >{t("state")}</th>
                <th >{t("plate")}</th>
                <th >{t("position")}</th>
                <th >{t("lastFix")}</th>
              </tr>
            </thead>
            <tbody>
              {result.data.items.map((d) => (
                <tr key={d.driver_id} className={d.stale ? "text-text-secondary" : undefined}>
                  <td >
                    <Link href={`/drivers/${d.driver_id}`} className="link">
                      {d.full_name ?? d.phone}
                    </Link>
                  </td>
                  <td className="font-mono text-xs">{d.driver_id}</td>
                  <td >{cityName.get(d.city_id) ?? "—"}</td>
                  <td >
                    {t(`states.${d.state}`)}
                    {d.current_trip_id && (
                      <>
                        {" · "}
                        <Link href={`/trips/${d.current_trip_id}`} className="link">
                          {t("trip")}
                        </Link>
                      </>
                    )}
                  </td>
                  <td >{d.plate ?? "—"}</td>
                  <td className="font-mono text-xs">{d.lat !== null && d.lng !== null ? `${d.lat.toFixed(5)}, ${d.lng.toFixed(5)}` : "—"}</td>
                  <td >
                    {formatDateTime(d.recorded_at)}
                    {d.stale && ` · ${t("stale")}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </>
      )}
    </div>
  );
}
