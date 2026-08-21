import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { UserRole } from "@prisma/client";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".xlsx", ".xls", ".csv"];

export async function POST(request: Request) {
  await requireRole([UserRole.SYSTEM_ADMIN, UserRole.PRINCIPAL, UserRole.ASSISTANT]);
  const form = await request.formData();
  const file = form.get("file") as File | null;

  if (!file) {
    return NextResponse.redirect(new URL("/teachers?error=No%20file%20provided", request.url));
  }

  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.redirect(new URL("/teachers?error=File%20too%20large", request.url));
  }

  const hasAllowedExtension = ALLOWED_EXTENSIONS.some((ext) => file.name.toLowerCase().endsWith(ext));
  if (!hasAllowedExtension) {
    return NextResponse.redirect(new URL("/teachers?error=Unsupported%20file%20type", request.url));
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, string | number>>(sheet);

  const validRows = rows.filter((row) => String(row.teacherId ?? "").trim().length > 0);

  await prisma.$transaction(async (tx) => {
    for (const row of validRows) {
      const teacherId = String(row.teacherId).trim();
      const subjectName = String(row.subject || "General").trim();
      const departmentName = String(row.department || "General").trim();

      const subject = await tx.subject.upsert({ where: { name: subjectName }, update: {}, create: { name: subjectName } });
      const department = await tx.department.upsert({ where: { name: departmentName }, update: {}, create: { name: departmentName } });

      const updateData: Record<string, string | number> = {
        subjectId: subject.id,
        departmentId: department.id,
      };
      if (row.fullName) updateData.fullName = String(row.fullName);
      if (row.username) updateData.username = String(row.username);
      if (row.email) updateData.email = String(row.email);
      if (row.phone) updateData.phone = String(row.phone);
      if (row.jobTitle) updateData.jobTitle = String(row.jobTitle);
      if (row.weeklyTeachingLoad !== undefined && row.weeklyTeachingLoad !== "") {
        updateData.weeklyTeachingLoad = Number(row.weeklyTeachingLoad);
      }
      if (row.notes) updateData.notes = String(row.notes);

      await tx.teacher.upsert({
        where: { teacherId },
        update: updateData,
        create: {
          teacherId,
          fullName: String(row.fullName || ""),
          username: String(row.username || `t${Date.now()}`),
          email: String(row.email || `${Date.now()}@teacherflow.local`),
          phone: row.phone ? String(row.phone) : null,
          subjectId: subject.id,
          departmentId: department.id,
          jobTitle: String(row.jobTitle || "Teacher"),
          weeklyTeachingLoad: Number(row.weeklyTeachingLoad || 0),
          notes: row.notes ? String(row.notes) : null,
        },
      });
    }
  });

  return NextResponse.redirect(new URL("/teachers", request.url));
}
