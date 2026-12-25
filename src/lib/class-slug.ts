export interface ClassItem {
  id: number;
  name: string;
}

const BENGALI_DIGITS: Record<string, string> = {
  "০": "0",
  "১": "1",
  "২": "2",
  "৩": "3",
  "৪": "4",
  "৫": "5",
  "৬": "6",
  "৭": "7",
  "৮": "8",
  "৯": "9",
};

function toAsciiDigits(input: string): string {
  return input.replace(/[০-৯]/g, (digit) => BENGALI_DIGITS[digit] ?? digit);
}

/**
 * Generates a URL-safe route slug from a Class database record without hardcoding names.
 * Examples:
 * - { id: 1, name: "শ্রেণি 6" }  -> "class-6"
 * - { id: 2, name: "শ্রেণি ৭" }  -> "class-7"
 * - { id: 3, name: "Class 10" } -> "class-10"
 */
export function getClassSlug(cls: ClassItem): string {
  const normalized = toAsciiDigits(cls.name).trim().toLowerCase();
  const numericMatch = normalized.match(/\d+/);
  if (numericMatch) {
    return `class-${numericMatch[0]}`;
  }

  const asciiSlug = normalized
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return asciiSlug || `class-${cls.id}`;
}

export function getClassResultHref(cls: ClassItem): string {
  return `/${getClassSlug(cls)}/result`;
}

export function findClassBySlug(
  classes: ClassItem[],
  slug: string,
): ClassItem | undefined {
  const normalizedSlug = slug.trim().toLowerCase();
  return classes.find(
    (cls) =>
      getClassSlug(cls) === normalizedSlug ||
      String(cls.id) === normalizedSlug ||
      `class-${cls.id}` === normalizedSlug,
  );
}
