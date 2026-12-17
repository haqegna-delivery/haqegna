import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import type { AdminMe } from "@/lib/server/session";
import { visibleSections } from "@/lib/shared/navigation";

import { Frame, type NavItem } from "./frame";
import type { IconName } from "./icons";
import { IdleWatcher } from "./idle-watcher";
import { LogoutButton } from "./logout-button";

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

/** Portal frame (DOC-13 §1): sidebar with only the sections the admin may open, top bar. */
export async function Shell({ admin, children }: { admin: AdminMe; children: ReactNode }) {
  const t = await getTranslations();
  const items: NavItem[] = [
    ...(admin.permissions.includes("dashboard.view") ? [{ href: "/", label: t("nav.dashboard"), icon: "dashboard" as IconName }] : []),
    ...visibleSections(admin.permissions).map((s) => ({ href: `/${s.slug}`, label: t(`nav.${s.key}`), icon: s.key as IconName })),
  ];
  return (
    <>
      <Frame
        appName={t("portal.appSubtitle")}
        navLabel={t("portal.mainNav")}
        menuLabel={t("portal.openMenu")}
        closeLabel={t("portal.closeMenu")}
        items={items}
        account={
          <>
            <span className="hidden items-center gap-2 sm:flex">
              <span
                aria-hidden
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-primary-container text-sm font-bold text-primary"
              >
                {initials(admin.full_name)}
              </span>
              <span className="text-sm text-text-secondary">{t("portal.signedInAs", { name: admin.full_name })}</span>
            </span>
            <LogoutButton />
          </>
        }
      >
        {children}
      </Frame>
      <IdleWatcher sessionExpiresAt={admin.session_expires_at} />
    </>
  );
}
