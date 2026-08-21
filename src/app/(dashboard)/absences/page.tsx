import { revalidatePath } from "next/cache";
import { AttendanceType, UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { suggestSubstitutes } from "@/lib/substitution";

async function createAbsence(formData: FormData) {
  "use server";
  const session = await requireRole([UserRole.SYSTEM_ADMIN, UserRole.PRINCIPAL, UserRole.ASSISTANT]);

  const teacherId = String(formData.get("teacherId") || "");
  const date = new Date(String(formData.get("date") || ""));
  const absence = await prisma.absence.create({
    data: {
      teacherId,
      date,
      absenceType: formData.get("absenceType") as AttendanceType,
      fullDay: String(formData.get("fullDay") || "true") === "true",
      startTime: String(formData.get("startTime") || ""),
      endTime: String(formData.get("endTime") || ""),
      reason: String(formData.get("reason") || ""),
      notes: String(formData.get("notes") || ""),
    },
  });

  const day = date.getDay();
  const slots = await prisma.timetable.findMany({
    where: { teacherId, day },
    include: { grade: true, class: true, subject: true },
  });

  for (const slot of slots) {
    const topCandidates = await suggestSubstitutes(date, slot.period);
    const best = topCandidates[0];

    await prisma.substitution.create({
      data: {
        date,
        period: slot.period,
        grade: slot.grade?.name,
        className: slot.class?.name,
        subject: slot.subject.name,
        absentTeacherId: teacherId,
        substituteTeacherId: best?.teacherId,
        status: best ? "ASSIGNED" : "PENDING",
        assignedBy: session.fullName,
        reason: topCandidates.map((c) => `${c.name} (${c.score}%)`).join(" | "),
      },
    });
  }

  revalidatePath("/absences");
  revalidatePath("/substitutions");
  revalidatePath("/dashboard");

  await prisma.notification.createMany({
    data: [{
      userId: session.userId,
      title: "Absence processed",
      body: `Absence created and ${slots.length} class coverage records generated.`,
    }],
  });

  await prisma.activityLog.create({
    data: {
      userId: session.userId,
      action: "Create absence and substitutions",
      entity: "Absence",
      entityId: absence.id,
      newValue: JSON.stringify({ teacherId, date }),
    },
  });
}

export default async function AbsencesPage() {
  await requireRole([UserRole.SYSTEM_ADMIN, UserRole.PRINCIPAL, UserRole.ASSISTANT]);

  const [teachers, absences] = await Promise.all([
    prisma.teacher.findMany({ orderBy: { fullName: "asc" } }),
    prisma.absence.findMany({ include: { teacher: true }, orderBy: { date: "desc" }, take: 100 }),
  ]);

  return (
    <main className="space-y-4">
      <section className="card">
        <h2 className="mb-3 text-lg font-bold">Absences</h2>
        <form action={createAbsence} className="grid gap-3 md:grid-cols-4">
          <select name="teacherId" className="input" required>
            <option value="">Teacher</option>
            {teachers.map((teacher) => (
              <option value={teacher.id} key={teacher.id}>{teacher.fullName}</option>
            ))}
          </select>
          <input type="date" name="date" className="input" required />
          <select name="absenceType" className="input">
            <option value="ABSENT">Absent</option>
            <option value="LATE">Late</option>
            <option value="LEAVE">Leave</option>
            <option value="OFFICIAL_DUTY">Official Duty</option>
          </select>
          <select name="fullDay" className="input">
            <option value="true">Full Day</option>
            <option value="false">Partial Day</option>
          </select>
          <input name="startTime" placeholder="Start Time" className="input" />
          <input name="endTime" placeholder="End Time" className="input" />
          <input name="reason" placeholder="Reason" className="input" />
          <input name="notes" placeholder="Notes" className="input" />
          <button className="btn">Save & Generate Coverage</button>
        </form>
      </section>
      <section className="card overflow-auto">
        <table className="table">
          <thead><tr><th>Teacher</th><th>Date</th><th>Type</th><th>Duration</th><th>Reason</th></tr></thead>
          <tbody>
            {absences.map((absence) => (
              <tr key={absence.id}>
                <td>{absence.teacher.fullName}</td>
                <td>{new Date(absence.date).toLocaleDateString()}</td>
                <td>{absence.absenceType}</td>
                <td>{absence.fullDay ? "Full Day" : `${absence.startTime} - ${absence.endTime}`}</td>
                <td>{absence.reason || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}
