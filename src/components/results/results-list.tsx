"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { type ClassResultDTO } from "@/lib/result-api";
import { findClassBySlug, type ClassItem } from "@/lib/class-slug";
import { useToast } from "@/components/ui/toast";

interface ExamFilterOption {
  id: number;
  name: string;
  examNameBangla: string;
}

interface ResultsListProps {
  classSlug?: string;
}

export function ResultsList({ classSlug }: ResultsListProps) {
  const [results, setResults] = useState<ClassResultDTO[]>([]);
  const [examOptions, setExamOptions] = useState<ExamFilterOption[]>([]);
  const [activeClass, setActiveClass] = useState<ClassItem | null>(null);
  const [classResolved, setClassResolved] = useState(!classSlug);
  const [classNotFound, setClassNotFound] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [exam, setExam] = useState("all");
  const { showToast } = useToast();

  useEffect(() => {
    let active = true;
    fetch("/api/exams")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (active && Array.isArray(data)) setExamOptions(data);
      })
      .catch(() => {
        if (active) setExamOptions([]);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!classSlug) return;
    let active = true;

    fetch("/api/classes")
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!res.ok) throw new Error(data?.error || "Failed to load classes.");
        return Array.isArray(data) ? (data as ClassItem[]) : [];
      })
      .then((classes) => {
        if (!active) return;
        const matched = findClassBySlug(classes, classSlug);
        if (matched) {
          setActiveClass(matched);
          setClassNotFound(false);
        } else {
          setActiveClass(null);
          setClassNotFound(true);
          setLoading(false);
        }
        setClassResolved(true);
      })
      .catch((error) => {
        if (!active) return;
        showToast(
          error instanceof Error ? error.message : "Failed to load classes.",
          "error",
        );
        setClassNotFound(true);
        setClassResolved(true);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [classSlug, showToast]);

  useEffect(() => {
    if (!classResolved || classNotFound) return;
    let active = true;
    const params = new URLSearchParams();
    if (activeClass?.name) params.set("class", activeClass.name);
    if (exam !== "all") params.set("exam", exam);
    const query = params.toString();

    fetch(`/api/results${query ? `?${query}` : ""}`)
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(data?.error || "Failed to load results.");
        }
        return Array.isArray(data) ? data : [];
      })
      .then((data) => {
        if (active) setResults(data);
      })
      .catch((error) => {
        if (active) {
          showToast(
            error instanceof Error ? error.message : "Failed to load results.",
            "error",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeClass, classNotFound, classResolved, exam, showToast]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return results.filter((item) => {
      if (!query) return true;
      return (
        item.studentName.toLowerCase().includes(query) ||
        String(item.roll).includes(query)
      );
    });
  }, [results, search]);

  const displayClassName = activeClass?.name ?? (classSlug ? classSlug.replace("-", " ") : "All Classes");

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <nav
            aria-label="Breadcrumb"
            className="mb-3 text-sm text-zinc-500 dark:text-zinc-400"
          >
            <span>{displayClassName}</span>
            <span className="mx-2">/</span>
            <span className="text-zinc-700 dark:text-zinc-300">Result</span>
          </nav>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            {displayClassName} Results
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            View examination results for {displayClassName} students.
          </p>
        </div>
        <Link
          href="/class-6/result/new"
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M10.75 4.75a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z" />
          </svg>
          Add Result
        </Link>
      </div>

      <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-col gap-3 border-b border-zinc-200 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:border-zinc-800">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Result Records
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              {loading
                ? "Loading…"
                : classNotFound
                  ? "Class not found"
                  : `${filtered.length} ${filtered.length === 1 ? "record" : "records"}`}
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(220px,300px)_200px]">
            <label className="relative block">
              <span className="sr-only">Search by student name or roll</span>
              <svg
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M8.5 3a5.5 5.5 0 104.301 8.93l3.634 3.635a.75.75 0 101.06-1.06l-3.634-3.635A5.5 5.5 0 008.5 3zM4.5 8.5a4 4 0 118 0 4 4 0 01-8 0z"
                  clipRule="evenodd"
                />
              </svg>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name or roll…"
                className="h-10 w-full rounded-lg border border-zinc-300 bg-white pl-9 pr-3 text-sm text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-zinc-500 focus:ring-2 focus:ring-zinc-200 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:ring-zinc-800"
              />
            </label>
            <label>
              <span className="sr-only">Filter by exam</span>
              <select
                value={exam}
                onChange={(e) => {
                  setLoading(true);
                  setExam(e.target.value);
                }}
                className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-700 outline-none focus:border-zinc-500 focus:ring-2 focus:ring-zinc-200 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:focus:ring-zinc-800"
              >
                <option value="all">All exams</option>
                {examOptions.map((item) => (
                  <option
                    key={item.id}
                    value={item.examNameBangla || item.name}
                  >
                    {item.examNameBangla || item.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-225 border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold tracking-wide text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400">
                <th className="px-4 py-3.5 whitespace-nowrap">রোল</th>
                <th className="px-4 py-3.5 whitespace-nowrap">নাম</th>
                <th className="px-4 py-3.5 whitespace-nowrap">শ্রেণি</th>
                <th className="px-4 py-3.5 text-right whitespace-nowrap">
                  অভীক্ষা ২৫
                </th>
                <th className="px-4 py-3.5 text-right whitespace-nowrap">
                  বহুনির্বাচনি ২৫/৩০
                </th>
                <th className="px-4 py-3.5 text-right whitespace-nowrap">
                  রচনামূলক 70
                </th>
                <th className="px-4 py-3.5 text-right whitespace-nowrap">মোট</th>
                <th className="px-4 py-3.5 text-right whitespace-nowrap">
                  কনভার্ট
                </th>
                <th className="px-4 py-3.5 text-right whitespace-nowrap">
                  সর্বমোট
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-5 py-16 text-center">
                    <p className="font-medium text-zinc-800 dark:text-zinc-200">
                      {loading
                        ? "Loading results…"
                        : classNotFound
                          ? "Class not found"
                          : results.length
                            ? "No results match your search"
                            : "No results recorded yet"}
                    </p>
                    <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                      {loading
                        ? "Please wait while records are fetched."
                        : classNotFound
                          ? "Select a valid class from the sidebar."
                          : results.length
                            ? "Try another name, roll number, or exam filter."
                            : "Student result rows will appear here."}
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/40"
                  >
                    <td className="px-4 py-3.5 font-mono font-medium text-zinc-800 tabular-nums dark:text-zinc-200">
                      {item.roll}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-zinc-900 dark:text-zinc-100">
                      {item.studentName}
                    </td>
                    <td className="px-4 py-3.5 text-zinc-700 dark:text-zinc-300">
                      {item.class}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-zinc-800 tabular-nums dark:text-zinc-200">
                      {item.abhikkhaMarks}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-zinc-800 tabular-nums dark:text-zinc-200">
                      {item.mcqMarks}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-zinc-800 tabular-nums dark:text-zinc-200">
                      {item.creativeMarks}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-medium text-zinc-900 tabular-nums dark:text-zinc-100">
                      {item.totalMarks}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-medium text-zinc-900 tabular-nums dark:text-zinc-100">
                      {item.convertedMarks}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-semibold text-zinc-950 tabular-nums dark:text-zinc-50">
                      {item.finalMarks}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
