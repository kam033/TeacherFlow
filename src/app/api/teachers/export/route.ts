import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { UserRole } from "@prisma/client";

export async function GET(request: Request) {
  await requireRole([UserRole.SYSTEM_ADMIN, UserRole.PRINCIPAL, UserRole.ASSISTANT]);
  const url = new URL(request.url);
  const format = url.searchParams.get("format") || "csv";

  const teachers = await prisma.teacher.findMany({ include: { subject: true, department: true } });
  const rows = teachers.map((teacher) => ({
    teacherId: teacher.teacherId,
    fullName: teacher.fullName,
    username: teacher.username,
    email: teacher.email,
    phone: teacher.phone,
    subject: teacher.subject?.name,
    department: teacher.department?.name,
    jobTitle: teacher.jobTitle,
    weeklyTeachingLoad: teacher.weeklyTeachingLoad,
    status: teacher.status,
    notes: teacher.notes,
  }));

  const sheet = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet, "Teachers");

  if (format === "xlsx") {
    const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": "attachment; filename=teachers.xlsx",
      },
    });
  }

  const csv = XLSX.utils.sheet_to_csv(sheet);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": "attachment; filename=teachers.csv",
    },
  });
}
