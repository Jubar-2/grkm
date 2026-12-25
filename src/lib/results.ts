export interface ResultRecord {
  id: string;
  className: string;
  roll: number;
  studentName: string;
  examName: string;
  examYear: number;
  writtenMarks: number;
  mcqMarks: number;
  practicalMarks?: number;
  totalMarks: number;
  obtainedMarks: number;
  grade: string;
}

export const EXAM_OPTIONS = [
  "Class Test",
  "Half-Yearly Examination",
  "Annual Examination",
] as const;

export const STORAGE_KEY = "grkm_class6_results";

export function calculateGrade(obtained: number, total: number): string {
  if (total <= 0) return "F";
  const percentage = (obtained / total) * 100;
  if (percentage >= 80) return "A+";
  if (percentage >= 70) return "A";
  if (percentage >= 60) return "A-";
  if (percentage >= 50) return "B";
  if (percentage >= 40) return "C";
  if (percentage >= 33) return "D";
  return "F";
}

export function getGradeBadgeClass(grade: string): string {
  switch (grade) {
    case "A+":
      return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300";
    case "A":
    case "A-":
      return "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300";
    case "B":
    case "C":
      return "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300";
    case "D":
      return "bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300";
    default:
      return "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300";
  }
}

export function loadResults(): ResultRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveResults(records: ResultRecord[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}
