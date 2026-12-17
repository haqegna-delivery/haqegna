import { getTranslations } from "next-intl/server";

import { Icon } from "@/components/portal/icons";
import type { RuleSetSummary } from "@/lib/shared/admin-types";

/**
 * DOC-16 §17.3: a persistent red banner on every pricing screen while the active set is a
 * placeholder. In production such a set cannot be active, but if no approved set exists the
 * banner says that quoting is refused.
 */
export async function PlaceholderBanner({ production, active }: { production: boolean; active?: RuleSetSummary }) {
  const t = await getTranslations("pricing");
  if (active && !active.is_placeholder) return null;
  return (
    <div role="alert" className="mb-6 flex items-center gap-3 rounded-xl border-2 border-error bg-red-50 px-4 py-3 font-semibold text-error">
      <Icon name="alert" className="h-5 w-5 shrink-0" />
      {production || !active ? t("bannerNoApproved") : t("banner")}
    </div>
  );
}
