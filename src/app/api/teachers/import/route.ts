import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { UserRole } from "@prisma/client";

export async function POST(request: Request) {
  await requireRole([UserRole.SYSTEM_ADMIN, UserRole.PRINCIPAL, UserRole.ASSISTANT]);
  const form = await request.formData();
  const file = form.get("file") as File | null;

  if (!file) {
    return NextResponse.redirect(new URL("/teachers", request.url));
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, string | number>>(sheet);

  for (const row of rows) {
    const subjectName = String(row.subject || "General");
    const departmentName = String(row.department || "General");

    const subject = await prisma.subject.upsert({ where: { name: subjectName }, update: {}, create: { name: subjectName } });
    const department = await prisma.department.upsert({ where: { name: departmentName }, update: {}, create: { name: departmentName } });

    await prisma.teacher.upsert({
      where: { teacherId: String(row.teacherId || "") },
      update: {
        fullName: String(row.fullName || ""),
        username: String(row.username || ""),
        email: String(row.email || ""),
        phone: String(row.phone || ""),
        subjectId: subject.id,
        departmentId: department.id,
        jobTitle: String(row.jobTitle || "Teacher"),
        weeklyTeachingLoad: Number(row.weeklyTeachingLoad || 0),
        notes: String(row.notes || ""),
      },
      create: {
        teacherId: String(row.teacherId || ""),
        fullName: String(row.fullName || ""),
        username: String(row.username || `t${Date.now()}`),
        email: String(row.email || `${Date.now()}@teacherflow.local`),
        phone: String(row.phone || ""),
        subjectId: subject.id,
        departmentId: department.id,
        jobTitle: String(row.jobTitle || "Teacher"),
        weeklyTeachingLoad: Number(row.weeklyTeachingLoad || 0),
        notes: String(row.notes || ""),
      },
    });
  }

  return NextResponse.redirect(new URL("/teachers", request.url));
}
