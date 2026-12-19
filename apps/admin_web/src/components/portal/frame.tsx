"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { Icon, Logo, type IconName } from "./icons";

export type NavItem = { href: string; label: string; icon: IconName };

function isActive(pathname: string, href: string): boolean {
  return href === "/"
    ? pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`);
}

function NavList({
  items,
  pathname,
  onNavigate,
}: {
  items: NavItem[];
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <ul className="flex flex-col gap-0.5">
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className="group flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-white/80 hover:bg-white/10 hover:text-white aria-[current=page]:bg-white aria-[current=page]:text-primary-deep aria-[current=page]:shadow-sm"
            >
              <Icon
                name={item.icon}
                className="h-5 w-5 shrink-0 text-white/60 group-hover:text-white group-aria-[current=page]:text-primary"
              />
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function Brand({ appName }: { appName: string }) {
  return (
    <Link
      href="/"
      className="flex flex-col gap-1.5 rounded-lg px-1 py-1"
      aria-label={`Haqegna — ${appName}`}
    >
      <Logo className="h-7 w-auto self-start" reverse />
      <span className="text-xs font-semibold text-accent">{appName}</span>
    </Link>
  );
}

/**
 * Portal frame (DOC-13 §1). The server decides which items the admin may see; this component
 * only lays them out: a fixed sidebar from 1024 px, a drawer below that.
 */
export function Frame({
  appName,
  navLabel,
  menuLabel,
  closeLabel,
  items,
  account,
  children,
}: {
  appName: string;
  navLabel: string;
  menuLabel: string;
  closeLabel: string;
  items: NavItem[];
  account: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const current = items.find((i) => isActive(pathname, i.href));

  return (
    <div className="flex min-h-screen">
      <aside className="on-dark sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-6 overflow-y-auto bg-primary-deep px-3 py-5 lg:flex">
        <Brand appName={appName} />
        <nav aria-label={navLabel}>
          <NavList items={items} pathname={pathname} />
        </nav>
      </aside>

      {open && (
        <div
          className="fixed inset-0 z-40 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={navLabel}
        >
          <button
            type="button"
            aria-label={closeLabel}
            className="absolute inset-0 bg-black/40"
            onClick={() => setOpen(false)}
          />
          <div className="on-dark relative flex h-full w-72 max-w-[85vw] flex-col gap-6 overflow-y-auto bg-primary-deep px-3 py-5 shadow-xl">
            <div className="flex items-center justify-between">
              <Brand appName={appName} />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={closeLabel}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-white hover:bg-white/10"
              >
                <Icon name="close" />
              </button>
            </div>
            <nav aria-label={navLabel}>
              <NavList
                items={items}
                pathname={pathname}
                onNavigate={() => setOpen(false)}
              />
            </nav>
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-white/95 px-4 backdrop-blur lg:px-8">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label={menuLabel}
            aria-expanded={open}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-field text-ink hover:bg-surface-variant lg:hidden"
          >
            <Icon name="menu" />
          </button>
          <p className="flex min-w-0 items-center gap-2 text-sm font-semibold text-text-secondary">
            {current && (
              <Icon
                name={current.icon}
                className="h-5 w-5 shrink-0 text-primary"
              />
            )}
            <span className="truncate">{current?.label}</span>
          </p>
          <div className="ml-auto flex items-center gap-3">{account}</div>
        </header>
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
