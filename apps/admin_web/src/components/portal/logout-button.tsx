"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { bff } from "@/lib/client/bff";

import { Icon } from "./icons";

export function LogoutButton() {
  const t = useTranslations("portal");
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      className="btn btn-plain"
      onClick={async () => {
        setBusy(true);
        await bff("logout");
        router.replace("/login");
        router.refresh();
      }}
    >
      <Icon name="logout" className="h-4 w-4" />
      <span className="hidden sm:inline">{t("logout")}</span>
      <span className="sr-only sm:hidden">{t("logout")}</span>
    </button>
  );
}
