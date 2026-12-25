export interface ClassResultDTO {
  id: number;
  class: string;
  roll: number;
  studentName: string;
  examName: string;
  examYear: number;
  abhikkhaMarks: number;
  mcqMarks: number;
  creativeMarks: number;
  totalMarks: number;
  convertedMarks: number;
  finalMarks: number;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface CalculatedMarks {
  totalMarks: number;
  convertedMarks: number;
  finalMarks: number;
}

export interface CreateResultInput {
  className: string;
  roll: number;
  studentName: string;
  examName: string;
  examYear: number;
  abhikkhaMarks: number;
  mcqMarks: number;
  creativeMarks: number;
}

export type UpdateResultInput = Partial<CreateResultInput>;

function roundTwo(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateResultMarks(
  abhikkhaMarks: number,
  mcqMarks: number,
  creativeMarks: number,
): CalculatedMarks {
  const totalMarks = roundTwo(mcqMarks + creativeMarks);
  const convertedMarks = roundTwo(mcqMarks * 0.75 + creativeMarks * 0.75);
  const finalMarks = roundTwo(convertedMarks + abhikkhaMarks);
  return { totalMarks, convertedMarks, finalMarks };
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function parseNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

export function validateCreateResult(
  body: Record<string, unknown>,
): { data?: CreateResultInput; errors: string[] } {
  const errors: string[] = [];

  const className = typeof body.class === "string" ? body.class.trim() : "";
  if (!className) errors.push("class is required and must be a non-empty string.");

  const roll = parseNumber(body.roll);
  if (roll === null || !Number.isInteger(roll) || roll <= 0) {
    errors.push("roll must be a valid positive integer.");
  }

  const studentName =
    typeof body.studentName === "string" ? body.studentName.trim() : "";
  if (!studentName) {
    errors.push("studentName is required and must be a non-empty string.");
  }

  const examName = typeof body.examName === "string" ? body.examName.trim() : "";
  if (!examName) {
    errors.push("examName is required and must be a non-empty string.");
  }

  const examYear = parseNumber(body.examYear);
  if (
    examYear === null ||
    !Number.isInteger(examYear) ||
    examYear < 2000 ||
    examYear > 2100
  ) {
    errors.push("examYear must be a valid integer between 2000 and 2100.");
  }

  const abhikkhaMarks = parseNumber(body.abhikkhaMarks);
  if (!isFiniteNumber(abhikkhaMarks) || abhikkhaMarks < 0 || abhikkhaMarks > 25) {
    errors.push("abhikkhaMarks must be a number between 0 and 25.");
  }

  const mcqMarks = parseNumber(body.mcqMarks);
  if (!isFiniteNumber(mcqMarks) || mcqMarks < 0 || mcqMarks > 30) {
    errors.push("mcqMarks must be a number between 0 and 30.");
  }

  const creativeMarks = parseNumber(body.creativeMarks);
  if (!isFiniteNumber(creativeMarks) || creativeMarks < 0) {
    errors.push("creativeMarks must be a valid non-negative number.");
  }

  if (errors.length > 0) return { errors };

  return {
    data: {
      className,
      roll: roll as number,
      studentName,
      examName,
      examYear: examYear as number,
      abhikkhaMarks: abhikkhaMarks as number,
      mcqMarks: mcqMarks as number,
      creativeMarks: creativeMarks as number,
    },
    errors: [],
  };
}

export function validateUpdateResult(
  body: Record<string, unknown>,
): { data?: UpdateResultInput; errors: string[] } {
  const errors: string[] = [];
  const data: UpdateResultInput = {};

  if ("class" in body) {
    const className = typeof body.class === "string" ? body.class.trim() : "";
    if (!className) errors.push("class must be a non-empty string.");
    else data.className = className;
  }

  if ("roll" in body) {
    const roll = parseNumber(body.roll);
    if (roll === null || !Number.isInteger(roll) || roll <= 0) {
      errors.push("roll must be a valid positive integer.");
    } else {
      data.roll = roll;
    }
  }

  if ("studentName" in body) {
    const studentName =
      typeof body.studentName === "string" ? body.studentName.trim() : "";
    if (!studentName) errors.push("studentName must be a non-empty string.");
    else data.studentName = studentName;
  }

  if ("examName" in body) {
    const examName =
      typeof body.examName === "string" ? body.examName.trim() : "";
    if (!examName) errors.push("examName must be a non-empty string.");
    else data.examName = examName;
  }

  if ("examYear" in body) {
    const examYear = parseNumber(body.examYear);
    if (
      examYear === null ||
      !Number.isInteger(examYear) ||
      examYear < 2000 ||
      examYear > 2100
    ) {
      errors.push("examYear must be a valid integer between 2000 and 2100.");
    } else {
      data.examYear = examYear;
    }
  }

  if ("abhikkhaMarks" in body) {
    const abhikkhaMarks = parseNumber(body.abhikkhaMarks);
    if (!isFiniteNumber(abhikkhaMarks) || abhikkhaMarks < 0 || abhikkhaMarks > 25) {
      errors.push("abhikkhaMarks must be a number between 0 and 25.");
    } else {
      data.abhikkhaMarks = abhikkhaMarks;
    }
  }

  if ("mcqMarks" in body) {
    const mcqMarks = parseNumber(body.mcqMarks);
    if (!isFiniteNumber(mcqMarks) || mcqMarks < 0 || mcqMarks > 30) {
      errors.push("mcqMarks must be a number between 0 and 30.");
    } else {
      data.mcqMarks = mcqMarks;
    }
  }

  if ("creativeMarks" in body) {
    const creativeMarks = parseNumber(body.creativeMarks);
    if (!isFiniteNumber(creativeMarks) || creativeMarks < 0) {
      errors.push("creativeMarks must be a valid non-negative number.");
    } else {
      data.creativeMarks = creativeMarks;
    }
  }

  if (errors.length > 0) return { errors };
  return { data, errors: [] };
}

export function serializeResult(record: {
  id: number;
  className: string;
  roll: number;
  studentName: string;
  examName: string;
  examYear: number;
  abhikkhaMarks: number;
  mcqMarks: number;
  creativeMarks: number;
  totalMarks: number;
  convertedMarks: number;
  finalMarks: number;
  createdAt: Date;
  updatedAt: Date;
}): ClassResultDTO {
  return {
    id: record.id,
    class: record.className,
    roll: record.roll,
    studentName: record.studentName,
    examName: record.examName,
    examYear: record.examYear,
    abhikkhaMarks: record.abhikkhaMarks,
    mcqMarks: record.mcqMarks,
    creativeMarks: record.creativeMarks,
    totalMarks: record.totalMarks,
    convertedMarks: record.convertedMarks,
    finalMarks: record.finalMarks,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}
