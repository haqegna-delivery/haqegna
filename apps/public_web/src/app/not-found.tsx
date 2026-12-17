import Link from "next/link";

import { SiteHeader } from "@/components/site-chrome";
import { SearchIcon } from "@/components/icons";

/** Branded 404 for unknown routes (presentation only; the status stays 404). */
export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center bg-surface-variant px-4 py-16">
        <div className="flex max-w-md flex-col items-center gap-4 text-center">
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-container text-primary">
            <SearchIcon className="h-7 w-7" />
          </span>
          <h1 className="text-2xl font-bold">
            <span className="block">Page not found</span>
            <span className="block text-primary" lang="am">
              ገጹ አልተገኘም
            </span>
          </h1>
          <Link
            href="/"
            className="inline-flex min-h-12 items-center rounded-lg bg-primary px-6 font-semibold text-white hover:bg-primary-pressed"
          >
            Back to Haqegna <span lang="am">&nbsp;· ወደ ሀቀኛ ይመለሱ</span>
          </Link>
        </div>
      </main>
    </>
  );
}
