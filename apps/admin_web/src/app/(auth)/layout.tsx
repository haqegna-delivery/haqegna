import { getTranslations } from "next-intl/server";

import { Logo } from "@/components/portal/icons";

/** Sign-in screens: brand panel beside the form from 1024 px; the form alone on phones. */
export default async function AuthLayout({ children }: LayoutProps<"/">) {
  const t = await getTranslations("portal");
  return (
    <div className="flex min-h-screen flex-1">
      <aside
        aria-hidden
        className="on-dark relative hidden w-[44%] max-w-xl flex-col justify-between overflow-hidden bg-primary-deep p-10 text-white lg:flex"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(40rem_24rem_at_100%_0%,rgba(19,160,111,0.45),transparent_60%),radial-gradient(30rem_20rem_at_0%_100%,rgba(242,169,0,0.16),transparent_60%)]" />
        <div className="relative">
          <Logo className="h-10 w-auto" reverse />
        </div>
        <svg
          viewBox="0 0 320 200"
          className="relative w-full max-w-sm opacity-90"
        >
          <g
            stroke="#ffffff"
            strokeOpacity="0.14"
            strokeWidth="8"
            strokeLinecap="round"
          >
            <path d="M20 60h280M20 150h280M90 20v170M220 20v170" />
          </g>
          <path
            d="M60 170C60 130 90 120 130 120s90 0 90-50 30-40 60-40"
            fill="none"
            stroke="#f2a900"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="2 10"
          />
          <circle cx="60" cy="170" r="9" fill="#ffffff" />
          <circle cx="60" cy="170" r="5" fill="#0b6e4f" />
          <path
            d="M280 42s12-10 12-19a12 12 0 1 0-24 0c0 9 12 19 12 19Z"
            fill="#f2a900"
          />
        </svg>
        <p className="relative text-2xl font-semibold leading-snug">
          {t("brandTitle")}
          <span className="mt-1 block text-base font-normal text-white/75">
            {t("brandBody")}
          </span>
        </p>
      </aside>
      <main className="flex flex-1 items-center justify-center bg-background p-6">
        {children}
      </main>
    </div>
  );
}
