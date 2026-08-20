import { revalidatePath } from "next/cache";
import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function createTimetable(formData: FormData) {
  "use server";
  await requireRole([UserRole.SYSTEM_ADMIN, UserRole.PRINCIPAL, UserRole.ASSISTANT]);

  const teacherId = String(formData.get("teacherId") || "");
  const subjectName = String(formData.get("subject") || "");
  const gradeName = String(formData.get("grade") || "");
  const className = String(formData.get("className") || "");

  const subject = await prisma.subject.upsert({ where: { name: subjectName }, update: {}, create: { name: subjectName } });
  const grade = await prisma.grade.upsert({ where: { name: gradeName }, update: {}, create: { name: gradeName } });
  const schoolClass = await prisma.schoolClass.upsert({
    where: { gradeId_name: { gradeId: grade.id, name: className } },
    update: {},
    create: { gradeId: grade.id, name: className },
  });

  await prisma.timetable.create({
    data: {
      teacherId,
      subjectId: subject.id,
      gradeId: grade.id,
      classId: schoolClass.id,
      day: Number(formData.get("day") || 0),
      period: Number(formData.get("period") || 1),
      startTime: String(formData.get("startTime") || "07:30"),
      endTime: String(formData.get("endTime") || "08:15"),
      room: String(formData.get("room") || ""),
    },
  });

  revalidatePath("/timetables");
}

async function deleteTimetable(formData: FormData) {
  "use server";
  await requireRole([UserRole.SYSTEM_ADMIN, UserRole.PRINCIPAL, UserRole.ASSISTANT]);
  await prisma.timetable.delete({ where: { id: String(formData.get("id") || "") } });
  revalidatePath("/timetables");
}

export default async function TimetablesPage() {
  await requireRole([UserRole.SYSTEM_ADMIN, UserRole.PRINCIPAL, UserRole.ASSISTANT, UserRole.TEACHER]);
  const [teachers, rows] = await Promise.all([
    prisma.teacher.findMany({ orderBy: { fullName: "asc" } }),
    prisma.timetable.findMany({
      include: { teacher: true, subject: true, grade: true, class: true },
      orderBy: [{ day: "asc" }, { period: "asc" }],
    }),
  ]);

  return (
    <main className="space-y-4">
      <section className="card">
        <h2 className="mb-3 text-lg font-bold">Timetables</h2>
        <form action={createTimetable} className="grid gap-3 md:grid-cols-4">
          <select name="teacherId" className="input" required>
            <option value="">Teacher</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>{t.fullName}</option>
            ))}
          </select>
          <input name="subject" placeholder="Subject" className="input" required />
          <input name="grade" placeholder="Grade" className="input" required />
          <input name="className" placeholder="Class" className="input" required />
          <input name="day" type="number" min={0} max={6} placeholder="Day" className="input" required />
          <input name="period" type="number" min={1} max={12} placeholder="Period" className="input" required />
          <input name="startTime" placeholder="Start Time" className="input" required />
          <input name="endTime" placeholder="End Time" className="input" required />
          <input name="room" placeholder="Room" className="input" />
          <button className="btn">Add Slot</button>
        </form>
      </section>
      <section className="card overflow-auto">
        <table className="table">
          <thead><tr><th>Teacher</th><th>Subject</th><th>Grade/Class</th><th>Day</th><th>Period</th><th>Time</th><th>Actions</th></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{row.teacher.fullName}</td>
                <td>{row.subject.name}</td>
                <td>{row.grade?.name}/{row.class?.name}</td>
                <td>{row.day}</td>
                <td>{row.period}</td>
                <td>{row.startTime} - {row.endTime}</td>
                <td>
                  <form action={deleteTimetable}>
                    <input type="hidden" name="id" value={row.id} />
                    <button className="btn-danger">Delete</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}
