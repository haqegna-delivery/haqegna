"use client";

import { useTranslations } from "next-intl";
import type { ComponentProps, ReactNode } from "react";

import { Icon, Logo } from "@/components/portal/icons";
import { formatWait } from "@/lib/client/bff";
import type { Problem } from "@/lib/shared/problem";

export function Card({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="card w-full max-w-md p-6 sm:p-8">
      <div className="mb-6 lg:hidden">
        <Logo className="h-8 w-auto" />
      </div>
      <h1 className="mb-6 text-2xl font-bold tracking-tight">{title}</h1>
      {children}
    </section>
  );
}

type FieldProps = ComponentProps<"input"> & {
  label: string;
  error?: string | null;
  hint?: string;
};

export function Field({ label, error, hint, id, ...input }: FieldProps) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(" ");
  return (
    <div className="mb-4 flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-semibold text-ink">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className="field min-h-11 w-full text-base"
        {...input}
      />
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-text-secondary">
          {hint}
        </p>
      )}
      {error && (
        <p
          id={`${id}-error`}
          className="flex items-center gap-1.5 text-sm font-medium text-error"
        >
          <Icon name="alert" className="h-4 w-4 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}

export function SubmitButton({
  busy,
  children,
  disabled,
}: {
  busy: boolean;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="submit"
      disabled={busy || disabled}
      aria-busy={busy}
      className="btn btn-primary min-h-11 w-full text-base"
    >
      {children}
    </button>
  );
}

export function Alert({
  children,
  tone = "error",
}: {
  children: ReactNode;
  tone?: "error" | "info";
}) {
  if (!children) return null;
  const style =
    tone === "error"
      ? "border-error/30 bg-red-50"
      : "border-info/30 bg-blue-50";
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`mb-4 flex gap-2 rounded-lg border px-3 py-2.5 text-sm text-ink ${style}`}
    >
      <Icon
        name={tone === "error" ? "alert" : "info"}
        className={`mt-0.5 h-4 w-4 shrink-0 ${tone === "error" ? "text-error" : "text-info"}`}
      />
      <div>{children}</div>
    </div>
  );
}

/** Message for problems every auth screen handles the same way. */
export function useProblemText() {
  const t = useTranslations("common");
  const tp = useTranslations("password");
  return (problem: Problem): string => {
    switch (problem.code) {
      case "NETWORK_ERROR":
        return t("errors.offline");
      case "SERVICE_UNAVAILABLE":
        return t("errors.unavailable");
      case "RATE_LIMITED":
        return t("errors.rateLimited", {
          time: formatWait(problem.retry_after ?? 60),
        });
      case "VALIDATION_ERROR": {
        const messages = (problem.errors ?? [])
          .map((e) => e.message)
          .filter(Boolean);
        return problem.errors?.some((e) => e.field === "password" && e.message)
          ? tp("problems", { problems: messages.join("; ") })
          : t("errors.validation");
      }
      default:
        return problem.request_id
          ? `${t("errors.generic")} ${t("requestId", { id: problem.request_id })}`
          : t("errors.generic");
    }
  };
}
