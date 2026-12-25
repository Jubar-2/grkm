import { NextRequest, NextResponse } from "next/server";
import { Prisma, type ClassResult } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  calculateResultMarks,
  serializeResult,
  validateCreateResult,
} from "@/lib/result-api";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const classParam = searchParams.get("class")?.trim();
    const examParam = searchParams.get("exam")?.trim();
    const yearParam = searchParams.get("year")?.trim();

    const where: {
      className?: string;
      examName?: string;
      examYear?: number;
    } = {};

    if (classParam) {
      where.className = classParam;
    }

    if (examParam) {
      where.examName = examParam;
    }

    if (yearParam) {
      const year = Number(yearParam);
      if (!Number.isInteger(year) || year < 2000 || year > 2100) {
        return NextResponse.json(
          { error: "Invalid year filter. Must be an integer between 2000 and 2100." },
          { status: 400 },
        );
      }
      where.examYear = year;
    }

    const [records, students] = await Promise.all([
      prisma.classResult.findMany({
        where,
        orderBy: [{ examYear: "desc" }, { roll: "asc" }],
      }),
      prisma.student.findMany({
        select: {
          name: true,
          roll: true,
          class: {
            select: { name: true },
          },
        },
      }),
    ]);

    const studentNameByClassAndRoll = new Map<string, string>();
    for (const student of students) {
      studentNameByClassAndRoll.set(
        `${student.class.name}::${student.roll}`,
        student.name,
      );
    }

    const enriched = records.map((record: ClassResult) => {
      const matchedName = studentNameByClassAndRoll.get(
        `${record.className}::${record.roll}`,
      );
      return serializeResult({
        ...record,
        studentName: matchedName ?? record.studentName,
      });
    });

    // When no specific exam filter is applied, merge component exam rows
    // so each roll number appears once per class and year with combined totals.
    if (!examParam) {
      const mergedMap = new Map<string, (typeof enriched)[number]>();
      for (const item of enriched) {
        const key = `${item.class}::${item.roll}::${item.examYear}`;
        const existing = mergedMap.get(key);
        if (!existing) {
          const recalculated = calculateResultMarks(
            item.abhikkhaMarks,
            item.mcqMarks,
            item.creativeMarks,
          );
          mergedMap.set(key, {
            ...item,
            totalMarks: recalculated.totalMarks,
            convertedMarks: recalculated.convertedMarks,
            finalMarks: recalculated.finalMarks,
          });
        } else {
          const abhikkhaMarks = existing.abhikkhaMarks + item.abhikkhaMarks;
          const mcqMarks = existing.mcqMarks + item.mcqMarks;
          const creativeMarks = existing.creativeMarks + item.creativeMarks;
          const recalculated = calculateResultMarks(
            abhikkhaMarks,
            mcqMarks,
            creativeMarks,
          );
          mergedMap.set(key, {
            ...existing,
            studentName: item.studentName || existing.studentName,
            abhikkhaMarks,
            mcqMarks,
            creativeMarks,
            totalMarks: recalculated.totalMarks,
            convertedMarks: recalculated.convertedMarks,
            finalMarks: recalculated.finalMarks,
          });
        }
      }
      return NextResponse.json(Array.from(mergedMap.values()));
    }

    return NextResponse.json(enriched);
  } catch (error) {
    console.error("GET /api/results error:", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json(
      { error: "Failed to fetch results." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 },
      );
    }

    const resolvedBody: Record<string, unknown> = { ...body };

    // Resolve classId -> class name when provided
    let resolvedClassId: number | null = null;
    if (resolvedBody.classId !== undefined && !resolvedBody.class) {
      const classId = Number(resolvedBody.classId);
      if (!Number.isInteger(classId) || classId <= 0) {
        return NextResponse.json(
          {
            error: "Validation failed.",
            details: ["classId must be a valid positive integer."],
          },
          { status: 400 },
        );
      }
      const cls = await prisma.class.findUnique({
        where: { id: classId },
        select: { id: true, name: true },
      });
      if (!cls) {
        return NextResponse.json(
          { error: "Selected class not found." },
          { status: 404 },
        );
      }
      resolvedClassId = cls.id;
      resolvedBody.class = cls.name;
    }

    // Resolve examId -> exam name when provided
    let resolvedExam: { examNameBangla: string; name: string } | null = null;
    if (resolvedBody.examId !== undefined && !resolvedBody.examName) {
      const examId = Number(resolvedBody.examId);
      if (!Number.isInteger(examId) || examId <= 0) {
        return NextResponse.json(
          {
            error: "Validation failed.",
            details: ["examId must be a valid positive integer."],
          },
          { status: 400 },
        );
      }
      const exam = await prisma.exam.findUnique({
        where: { id: examId },
        select: { examNameBangla: true, name: true },
      });
      if (!exam) {
        return NextResponse.json(
          { error: "Selected exam not found." },
          { status: 404 },
        );
      }
      resolvedExam = exam;
      resolvedBody.examName = exam.examNameBangla || exam.name;
    }

    // Map single `marks` field into the appropriate backend mark column based on selected exam
    if (
      resolvedBody.marks !== undefined &&
      resolvedBody.abhikkhaMarks === undefined &&
      resolvedBody.mcqMarks === undefined &&
      resolvedBody.creativeMarks === undefined
    ) {
      const numericMarks = Number(resolvedBody.marks);
      const examKey = `${resolvedExam?.name ?? ""} ${resolvedBody.examName ?? ""}`.toLowerCase();
      if (examKey.includes("class test") || examKey.includes("অভীক্ষা")) {
        resolvedBody.abhikkhaMarks = numericMarks;
        resolvedBody.mcqMarks = 0;
        resolvedBody.creativeMarks = 0;
      } else if (
        examKey.includes("multiple choice") ||
        examKey.includes("বহুনির্বাচনি")
      ) {
        resolvedBody.abhikkhaMarks = 0;
        resolvedBody.mcqMarks = numericMarks;
        resolvedBody.creativeMarks = 0;
      } else {
        resolvedBody.abhikkhaMarks = 0;
        resolvedBody.mcqMarks = 0;
        resolvedBody.creativeMarks = numericMarks;
      }
    }

    // Resolve student's Bangla name from Student table using composite (classId, roll)
    if (
      (resolvedBody.studentName === undefined ||
        (typeof resolvedBody.studentName === "string" &&
          !resolvedBody.studentName.trim())) &&
      resolvedBody.roll !== undefined
    ) {
      const roll = Number(resolvedBody.roll);
      if (Number.isInteger(roll) && roll > 0) {
        let student: { name: string } | null = null;
        if (resolvedClassId !== null) {
          student = await prisma.student.findFirst({
            where: {
              classId: resolvedClassId,
              roll,
            },
            select: { name: true },
          });
        } else if (
          typeof resolvedBody.class === "string" &&
          resolvedBody.class.trim()
        ) {
          student = await prisma.student.findFirst({
            where: {
              roll,
              class: { name: resolvedBody.class.trim() },
            },
            select: { name: true },
          });
        }
        resolvedBody.studentName = student?.name ?? `রোল ${roll}`;
      }
    }

    const { data, errors } = validateCreateResult(resolvedBody);
    if (!data || errors.length > 0) {
      return NextResponse.json(
        { error: "Validation failed.", details: errors },
        { status: 400 },
      );
    }

    const duplicate = await prisma.classResult.findUnique({
      where: {
        className_roll_examName_examYear: {
          className: data.className,
          roll: data.roll,
          examName: data.examName,
          examYear: data.examYear,
        },
      },
      select: { id: true },
    });

    if (duplicate) {
      return NextResponse.json(
        {
          error: `Roll number ${data.roll} already has a result for ${data.className} in ${data.examName} (${data.examYear}).`,
        },
        { status: 409 },
      );
    }

    const calculated = calculateResultMarks(
      data.abhikkhaMarks,
      data.mcqMarks,
      data.creativeMarks,
    );

    const created = await prisma.classResult.create({
      data: {
        className: data.className,
        roll: data.roll,
        studentName: data.studentName,
        examName: data.examName,
        examYear: data.examYear,
        abhikkhaMarks: data.abhikkhaMarks,
        mcqMarks: data.mcqMarks,
        creativeMarks: data.creativeMarks,
        totalMarks: calculated.totalMarks,
        convertedMarks: calculated.convertedMarks,
        finalMarks: calculated.finalMarks,
      },
    });

    return NextResponse.json(serializeResult(created), { status: 201 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        {
          error:
            "Duplicate roll number detected for this class and examination.",
        },
        { status: 409 },
      );
    }

    console.error("POST /api/results error:", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json(
      { error: "Failed to create result." },
      { status: 500 },
    );
  }
}
