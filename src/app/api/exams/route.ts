import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

function isConnectionError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return error.code === "ETIMEDOUT" || error.code === "P1001" || error.code === "P1002";
  }
  if (error instanceof Prisma.PrismaClientInitializationError) {
    return true;
  }
  return false;
}

export async function GET() {
  try {
    const exams = await prisma.exam.findMany({
      select: {
        id: true,
        name: true,
        examNameBangla: true,
        mark: true,
        percentage: true,
      },
      orderBy: { id: "asc" },
    });

    return NextResponse.json(exams);
  } catch (error) {
    if (isConnectionError(error)) {
      console.error("GET /api/exams database connection error:", {
        name: error instanceof Error ? error.name : "UnknownError",
        code: error instanceof Prisma.PrismaClientKnownRequestError ? error.code : undefined,
      });
      return NextResponse.json(
        { error: "Database is temporarily unreachable. Please try again." },
        { status: 503 },
      );
    }

    console.error("GET /api/exams unexpected error:", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json(
      { error: "Failed to fetch exams." },
      { status: 500 },
    );
  }
}
