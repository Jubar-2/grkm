"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/components/ui/toast";

type ResultFormProps = { resultId?: string };

interface ClassOption {
  id: number;
  name: string;
}

interface ExamOption {
  id: number;
  name: string;
  examNameBangla: string;
  mark: number;
  percentage: number;
}

const resultFormSchema = z.object({
  classId: z
    .number({ message: "Please select a class." })
    .int("Please select a valid class.")
    .positive("Please select a class."),
  roll: z
    .number({ message: "Enter a valid roll number." })
    .int("Roll number must be a whole number.")
    .min(1, "Roll number must be at least 1."),
  examId: z
    .number({ message: "Please select an exam." })
    .int("Please select a valid exam.")
    .positive("Please select an exam."),
  examYear: z
    .number({ message: "Enter a valid exam year." })
    .int("Exam year must be a whole number.")
    .min(2000, "Exam year must be 2000 or later.")
    .max(2100, "Exam year must be 2100 or earlier."),
  marks: z
    .number({ message: "Enter valid marks." })
    .min(0, "Marks cannot be negative."),
});

type ResultFormValues = z.infer<typeof resultFormSchema>;

const fieldClass =
  "mt-1.5 block w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 shadow-sm outline-none transition placeholder:text-zinc-400 focus:border-zinc-500 focus:ring-2 focus:ring-zinc-200 disabled:bg-zinc-100 disabled:text-zinc-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-zinc-500 dark:focus:ring-zinc-800 dark:disabled:bg-zinc-900 dark:disabled:text-zinc-400";
const labelClass = "block text-sm font-medium text-zinc-700 dark:text-zinc-300";
const errorTextClass = "mt-1.5 text-xs text-rose-600 dark:text-rose-400";

const parseNumberInput = (value: string) =>
  value === "" || value === null || value === undefined ? Number.NaN : Number(value);

export function ResultForm({ resultId }: ResultFormProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [exams, setExams] = useState<ExamOption[]>([]);
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [loadingExams, setLoadingExams] = useState(true);
  const [optionsError, setOptionsError] = useState("");
  const [apiError, setApiError] = useState("");

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting, dirtyFields },
  } = useForm<ResultFormValues>({
    resolver: zodResolver(resultFormSchema),
  });

  useEffect(() => {
    if (!dirtyFields.examYear) {
      setValue("examYear", new Date().getFullYear());
    }
  }, [dirtyFields.examYear, setValue]);

  useEffect(() => {
    let active = true;

    async function loadOptions() {
      setOptionsError("");
      setLoadingClasses(true);
      setLoadingExams(true);

      const [classesResult, examsResult] = await Promise.allSettled([
        fetch("/api/classes").then(async (res) => {
          const data = await res.json().catch(() => null);
          if (!res.ok) throw new Error(data?.error || "Failed to load classes.");
          return data as ClassOption[];
        }),
        fetch("/api/exams").then(async (res) => {
          const data = await res.json().catch(() => null);
          if (!res.ok) throw new Error(data?.error || "Failed to load exams.");
          return data as ExamOption[];
        }),
      ]);

      if (!active) return;

      const loadErrors: string[] = [];

      if (classesResult.status === "fulfilled" && Array.isArray(classesResult.value)) {
        setClasses(classesResult.value);
      } else {
        loadErrors.push("Could not load class options.");
      }
      setLoadingClasses(false);

      if (examsResult.status === "fulfilled" && Array.isArray(examsResult.value)) {
        setExams(examsResult.value);
      } else {
        loadErrors.push("Could not load exam options.");
      }
      setLoadingExams(false);

      if (loadErrors.length > 0) {
        setOptionsError(loadErrors.join(" "));
      }
    }

    loadOptions();
    return () => {
      active = false;
    };
  }, []);

  async function onSubmit(values: ResultFormValues) {
    setApiError("");
    try {
      const endpoint = resultId ? `/api/results/${resultId}` : "/api/results";
      const method = resultId ? "PATCH" : "POST";

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          classId: values.classId,
          roll: values.roll,
          examId: values.examId,
          examYear: values.examYear,
          marks: values.marks,
        }),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          Array.isArray(data?.details) && data.details.length > 0
            ? data.details.join(" ")
            : data?.error || "Could not save the result.";
        throw new Error(message);
      }

      showToast(resultId ? "Result updated successfully." : "Result saved successfully.");
      router.push("/class-6/result");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not save the result.";
      setApiError(message);
      showToast(message, "error");
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <div>
        <nav aria-label="Breadcrumb" className="mb-3 text-sm text-zinc-500 dark:text-zinc-400">
          <Link href="/class-6/result" className="hover:text-zinc-900 dark:hover:text-zinc-100">Class 6</Link>
          <span className="mx-2">/</span>
          <Link href="/class-6/result" className="hover:text-zinc-900 dark:hover:text-zinc-100">Result</Link>
          <span className="mx-2">/</span>
          <span className="text-zinc-700 dark:text-zinc-300">{resultId ? "Edit" : "Add"}</span>
        </nav>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          {resultId ? "Edit Result" : "Add Result"}
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Enter the examination details and marks below.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
      >
        <section className="border-b border-zinc-200 p-5 sm:p-6 dark:border-zinc-800">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Basic Information</h2>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Class, roll, and examination details</p>
          </div>

          {optionsError && (
            <div
              role="alert"
              className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200"
            >
              {optionsError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="classId" className={labelClass}>Class</label>
              <select
                id="classId"
                className={fieldClass}
                disabled={loadingClasses || classes.length === 0}
                defaultValue=""
                aria-invalid={Boolean(errors.classId)}
                {...register("classId", { setValueAs: parseNumberInput })}
              >
                <option value="">
                  {loadingClasses ? "Loading classes…" : classes.length === 0 ? "No classes available" : "Select class"}
                </option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name}
                  </option>
                ))}
              </select>
              {errors.classId && <p className={errorTextClass}>{errors.classId.message}</p>}
            </div>

            <div>
              <label htmlFor="roll" className={labelClass}>Roll</label>
              <input
                id="roll"
                className={fieldClass}
                type="number"
                min="1"
                step="1"
                placeholder="e.g. 12"
                aria-invalid={Boolean(errors.roll)}
                {...register("roll", { setValueAs: parseNumberInput })}
              />
              {errors.roll && <p className={errorTextClass}>{errors.roll.message}</p>}
            </div>

            <div>
              <label htmlFor="examId" className={labelClass}>Exam Name</label>
              <select
                id="examId"
                className={fieldClass}
                disabled={loadingExams || exams.length === 0}
                defaultValue=""
                aria-invalid={Boolean(errors.examId)}
                {...register("examId", { setValueAs: parseNumberInput })}
              >
                <option value="">
                  {loadingExams ? "Loading exams…" : exams.length === 0 ? "No exams available" : "Select exam"}
                </option>
                {exams.map((exam) => (
                  <option key={exam.id} value={exam.id}>
                    {exam.examNameBangla}
                  </option>
                ))}
              </select>
              {errors.examId && <p className={errorTextClass}>{errors.examId.message}</p>}
            </div>

            <div>
              <label htmlFor="examYear" className={labelClass}>Exam Year</label>
              <input
                id="examYear"
                className={fieldClass}
                type="number"
                min="2000"
                max="2100"
                step="1"
                aria-invalid={Boolean(errors.examYear)}
                {...register("examYear", { setValueAs: parseNumberInput })}
              />
              {errors.examYear && <p className={errorTextClass}>{errors.examYear.message}</p>}
            </div>
          </div>
        </section>

        <section className="p-5 sm:p-6">
          <div>
            <label htmlFor="marks" className={labelClass}>Marks Name</label>
            <input
              id="marks"
              className={fieldClass}
              type="number"
              min="0"
              step="any"
              placeholder="Enter marks"
              aria-invalid={Boolean(errors.marks)}
              {...register("marks", { setValueAs: parseNumberInput })}
            />
            {errors.marks && <p className={errorTextClass}>{errors.marks.message}</p>}
          </div>
        </section>

        {apiError && (
          <div
            role="alert"
            className="mx-5 mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 sm:mx-6 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200"
          >
            {apiError}
          </div>
        )}

        <footer className="flex flex-col-reverse gap-3 border-t border-zinc-200 bg-zinc-50 px-5 py-4 sm:flex-row sm:justify-end sm:px-6 dark:border-zinc-800 dark:bg-zinc-950/40">
          <Link
            href="/class-6/result"
            className="inline-flex h-10 items-center justify-center rounded-lg border border-zinc-300 bg-white px-4 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isSubmitting || loadingClasses || loadingExams}
            className="inline-flex h-10 items-center justify-center rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white shadow-sm hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
          >
            {isSubmitting ? "Saving…" : resultId ? "Save Changes" : "Save Result"}
          </button>
        </footer>
      </form>
    </div>
  );
}
