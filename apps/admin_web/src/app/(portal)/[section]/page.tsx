import { getTranslations } from "next-intl/server";
import { notFound, redirect } from "next/navigation";

import { Denied, EmptyState, PageHeader } from "@/components/admin/ui";
import type { IconName } from "@/components/portal/icons";
import { getAdmin } from "@/lib/server/session";
import { sectionBySlug } from "@/lib/shared/navigation";

/**
 * Placeholder for screens of later milestones. The permission check is real: an admin who
 * opens a section by URL without the permission sees "access denied" (TC-ADM-005); the data
 * endpoints behind each screen check permissions again in the backend.
 */
export default async function SectionPage({ params }: PageProps<"/[section]">) {
  const section = sectionBySlug((await params).section);
  if (!section) notFound();
  const admin = await getAdmin();
  if (!admin) redirect("/login?reason=expired");
  const t = await getTranslations();
  if (!admin.permissions.includes(section.permission)) {
    return <Denied />;
  }
  return (
    <div>
      <PageHeader title={t(`nav.${section.key}`)} />
      <EmptyState icon={section.key as IconName}>{t("portal.notBuilt")}</EmptyState>
    </div>
  );
}
