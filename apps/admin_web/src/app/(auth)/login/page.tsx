import { getTranslations } from "next-intl/server";
import { Alert, Card } from "@/components/auth/form";
import { requestConfig } from "@/lib/server/config";
import { redirect } from "next/navigation";

import { LoginForm } from "@/components/auth/login-form";
import { getAdmin } from "@/lib/server/session";

const NOTICES = ["idle", "expired", "reset"] as const;

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (!requestConfig()) {
    const t = await getTranslations();
    return <Card title={t("login.title")}><Alert>{t("common.errors.unavailable")}</Alert></Card>;
  }
  if (await getAdmin()) redirect("/");
  const reason = (await searchParams).reason;
  const notice = NOTICES.find((n) => n === reason);
  return <LoginForm notice={notice} />;
}
