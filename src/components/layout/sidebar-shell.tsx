"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  getClassResultHref,
  getClassSlug,
  type ClassItem,
} from "@/lib/class-slug";

export function SidebarShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [classesError, setClassesError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [openClasses, setOpenClasses] = useState<Record<number, boolean>>({});

  useEffect(() => {
    let active = true;

    fetch("/api/classes")
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(data?.error || "Failed to load classes.");
        }
        return Array.isArray(data) ? (data as ClassItem[]) : [];
      })
      .then((data) => {
        if (!active) return;
        setClasses(data);
        setClassesError("");
      })
      .catch((error) => {
        if (!active) return;
        setClassesError(
          error instanceof Error ? error.message : "Failed to load classes.",
        );
      })
      .finally(() => {
        if (active) setLoadingClasses(false);
      });

    return () => {
      active = false;
    };
  }, [retryCount]);

  function isClassResultActive(cls: ClassItem): boolean {
    const href = getClassResultHref(cls);
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  function isClassExpanded(cls: ClassItem): boolean {
    if (cls.id in openClasses) return openClasses[cls.id];
    return isClassResultActive(cls);
  }

  function toggleClass(cls: ClassItem) {
    setOpenClasses((prev) => {
      const current = cls.id in prev ? prev[cls.id] : isClassResultActive(cls);
      return { ...prev, [cls.id]: !current };
    });
  }

  return (
    <div className="flex min-h-screen bg-zinc-50 font-sans text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-zinc-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 dark:border-zinc-800 dark:bg-zinc-900 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-zinc-200 px-5 dark:border-zinc-800">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-50"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 text-xs font-bold text-white dark:bg-zinc-100 dark:text-zinc-900">
              G
            </span>
            <span>GRKM</span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
            className="rounded-md p-1 text-zinc-500 hover:bg-zinc-100 lg:hidden dark:hover:bg-zinc-800"
          >
            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
            </svg>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <p className="mb-2 px-3 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase dark:text-zinc-500">
            Navigation
          </p>
          <ul className="space-y-1">
            <li>
              <Link
                href="/"
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  pathname === "/"
                    ? "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-50"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-50"
                }`}
              >
                <svg
                  className="h-4 w-4 shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M3 9.5L12 3l9 6.5V20a1 1 0 01-1 1h-5v-7H9v7H4a1 1 0 01-1-1V9.5z" />
                </svg>
                <span>Dashboard</span>
              </Link>
            </li>

            {loadingClasses && (
              <li className="space-y-2 px-3 py-2" aria-live="polite">
                <span className="sr-only">Loading classes…</span>
                <div className="h-8 animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-800" />
                <div className="h-8 animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-800" />
                <div className="h-8 animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-800" />
              </li>
            )}

            {!loadingClasses && classesError && (
              <li className="mx-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-300">
                <p>{classesError}</p>
                <button
                  type="button"
                  onClick={() => {
                    setLoadingClasses(true);
                    setClassesError("");
                    setRetryCount((prev) => prev + 1);
                  }}
                  className="mt-1.5 font-medium underline underline-offset-2 hover:text-rose-900 dark:hover:text-rose-100"
                >
                  Retry
                </button>
              </li>
            )}

            {!loadingClasses && !classesError && classes.length === 0 && (
              <li className="px-3 py-2 text-xs text-zinc-500 dark:text-zinc-400">
                No classes found.
              </li>
            )}

            {!loadingClasses &&
              !classesError &&
              classes.map((cls) => {
                const isActive = isClassResultActive(cls);
                const isExpanded = isClassExpanded(cls);
                const resultHref = getClassResultHref(cls);
                const slug = getClassSlug(cls);

                return (
                  <li key={`${cls.id}-${slug}`}>
                    <button
                      type="button"
                      onClick={() => toggleClass(cls)}
                      aria-expanded={isExpanded}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-50"
                          : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-50"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <svg
                          className="h-4 w-4 shrink-0"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                          <path d="M6 12v5c3 3 9 3 12 0v-5" />
                        </svg>
                        <span>{cls.name}</span>
                      </span>
                      <svg
                        className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform ${
                          isExpanded ? "rotate-180" : ""
                        }`}
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </button>

                    {isExpanded && (
                      <ul className="mt-1 ml-5 space-y-1 border-l border-zinc-200 pl-3 dark:border-zinc-800">
                        <li>
                          <Link
                            href={resultHref}
                            onClick={() => setMobileOpen(false)}
                            className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                              isActive
                                ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                                : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-50"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                isActive
                                  ? "bg-white dark:bg-zinc-900"
                                  : "bg-zinc-400 dark:bg-zinc-500"
                              }`}
                            />
                            <span>Result</span>
                          </Link>
                        </li>
                      </ul>
                    )}
                  </li>
                );
              })}
          </ul>
        </nav>

        <div className="border-t border-zinc-200 p-4 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
          Result Management Portal
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-zinc-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8 dark:border-zinc-800 dark:bg-zinc-900/95">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open sidebar"
              className="rounded-md p-2 text-zinc-600 hover:bg-zinc-100 lg:hidden dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <span className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
              Academic Management
            </span>
          </div>
          <div className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-300">
            <span className="hidden sm:inline">Administrator</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-200 text-xs font-semibold text-zinc-700 dark:bg-zinc-700 dark:text-zinc-200">
              AD
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
