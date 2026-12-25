import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  calculateResultMarks,
  serializeResult,
  validateUpdateResult,
} from "@/lib/result-api";

function parseId(raw: string): number | null {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id: rawId } = await context.params;
    const id = parseId(rawId);
    if (id === null) {
      return NextResponse.json({ error: "Invalid result ID." }, { status: 400 });
    }

    const record = await prisma.classResult.findUnique({ where: { id } });
    if (!record) {
      return NextResponse.json({ error: "Result not found." }, { status: 404 });
    }

    return NextResponse.json(serializeResult(record));
  } catch (error) {
    console.error("GET /api/results/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to fetch result." },
      { status: 500 },
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id: rawId } = await context.params;
    const id = parseId(rawId);
    if (id === null) {
      return NextResponse.json({ error: "Invalid result ID." }, { status: 400 });
    }

    const existing = await prisma.classResult.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Result not found." }, { status: 404 });
    }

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

    const { data, errors } = validateUpdateResult(body);
    if (!data || errors.length > 0) {
      return NextResponse.json(
        { error: "Validation failed.", details: errors },
        { status: 400 },
      );
    }

    const nextClassName = data.className ?? existing.className;
    const nextRoll = data.roll ?? existing.roll;
    const nextExamName = data.examName ?? existing.examName;
    const nextExamYear = data.examYear ?? existing.examYear;

    if (
      nextClassName !== existing.className ||
      nextRoll !== existing.roll ||
      nextExamName !== existing.examName ||
      nextExamYear !== existing.examYear
    ) {
      const duplicate = await prisma.classResult.findUnique({
        where: {
          className_roll_examName_examYear: {
            className: nextClassName,
            roll: nextRoll,
            examName: nextExamName,
            examYear: nextExamYear,
          },
        },
        select: { id: true },
      });

      if (duplicate && duplicate.id !== id) {
        return NextResponse.json(
          {
            error:
              "A result already exists for this student (roll), class, exam, and year.",
          },
          { status: 409 },
        );
      }
    }

    const nextAbhikkha = data.abhikkhaMarks ?? existing.abhikkhaMarks;
    const nextMcq = data.mcqMarks ?? existing.mcqMarks;
    const nextCreative = data.creativeMarks ?? existing.creativeMarks;

    const calculated = calculateResultMarks(
      nextAbhikkha,
      nextMcq,
      nextCreative,
    );

    const updated = await prisma.classResult.update({
      where: { id },
      data: {
        className: nextClassName,
        roll: nextRoll,
        studentName: data.studentName ?? existing.studentName,
        examName: nextExamName,
        examYear: nextExamYear,
        abhikkhaMarks: nextAbhikkha,
        mcqMarks: nextMcq,
        creativeMarks: nextCreative,
        totalMarks: calculated.totalMarks,
        convertedMarks: calculated.convertedMarks,
        finalMarks: calculated.finalMarks,
      },
    });

    return NextResponse.json(serializeResult(updated));
  } catch (error) {
    console.error("PATCH /api/results/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update result." },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id: rawId } = await context.params;
    const id = parseId(rawId);
    if (id === null) {
      return NextResponse.json({ error: "Invalid result ID." }, { status: 400 });
    }

    const existing = await prisma.classResult.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Result not found." }, { status: 404 });
    }

    await prisma.classResult.delete({ where: { id } });
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error("DELETE /api/results/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete result." },
      { status: 500 },
    );
  }
}
