import { revalidatePath } from "next/cache";
import { AttendanceType, UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function createAttendance(formData: FormData) {
  "use server";
  await requireRole([UserRole.SYSTEM_ADMIN, UserRole.PRINCIPAL, UserRole.ASSISTANT]);

  await prisma.attendance.upsert({
    where: {
      teacherId_date: {
        teacherId: String(formData.get("teacherId") || ""),
        date: new Date(String(formData.get("date") || "")),
      },
    },
    update: {
      type: formData.get("type") as AttendanceType,
      notes: String(formData.get("notes") || ""),
    },
    create: {
      teacherId: String(formData.get("teacherId") || ""),
      date: new Date(String(formData.get("date") || "")),
      type: formData.get("type") as AttendanceType,
      notes: String(formData.get("notes") || ""),
    },
  });

  revalidatePath("/attendance");
}

export default async function AttendancePage() {
  await requireRole([UserRole.SYSTEM_ADMIN, UserRole.PRINCIPAL, UserRole.ASSISTANT]);
  const [teachers, records] = await Promise.all([
    prisma.teacher.findMany({ orderBy: { fullName: "asc" } }),
    prisma.attendance.findMany({ include: { teacher: true }, orderBy: { date: "desc" }, take: 100 }),
  ]);

  return (
    <main className="space-y-4">
      <section className="card">
        <h2 className="mb-3 text-lg font-bold">Attendance & Absence</h2>
        <form action={createAttendance} className="grid gap-3 md:grid-cols-4">
          <select name="teacherId" className="input" required>
            <option value="">Teacher</option>
            {teachers.map((teacher) => (
              <option key={teacher.id} value={teacher.id}>{teacher.fullName}</option>
            ))}
          </select>
          <input type="date" name="date" className="input" required />
          <select name="type" className="input">
            <option value="PRESENT">Present</option>
            <option value="ABSENT">Absent</option>
            <option value="LATE">Late</option>
            <option value="LEAVE">Leave</option>
            <option value="OFFICIAL_DUTY">Official Duty</option>
          </select>
          <input name="notes" className="input" placeholder="Notes" />
          <button className="btn">Save Attendance</button>
        </form>
      </section>

      <section className="card overflow-auto">
        <table className="table">
          <thead><tr><th>Teacher</th><th>Date</th><th>Status</th><th>Notes</th></tr></thead>
          <tbody>
            {records.map((record) => (
              <tr key={record.id}>
                <td>{record.teacher.fullName}</td>
                <td>{new Date(record.date).toLocaleDateString()}</td>
                <td>{record.type}</td>
                <td>{record.notes || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}
