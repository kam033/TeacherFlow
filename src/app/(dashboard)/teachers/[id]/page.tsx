import { notFound } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function TeacherProfilePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAuth();
  const { id } = await params;

  const teacher = await prisma.teacher.findUnique({
    where: { id },
    include: {
      subject: true,
      department: true,
      timetables: true,
      absences: true,
      leaveRequests: true,
      substitutionsAsSubstitute: true,
      duties: { include: { dutyType: true } },
    },
  });

  if (!teacher) notFound();

  return (
    <main className="space-y-4">
      <section className="card">
        <h1 className="text-xl font-bold">{teacher.fullName}</h1>
        <p>{teacher.jobTitle || "Teacher"}</p>
        <div className="mt-3 grid gap-2 md:grid-cols-3 text-sm">
          <p>Subject: {teacher.subject?.name || "-"}</p>
          <p>Department: {teacher.department?.name || "-"}</p>
          <p>Weekly Teaching Load: {teacher.weeklyTeachingLoad}</p>
          <p>Absences: {teacher.absences.length}</p>
          <p>Leave Requests: {teacher.leaveRequests.length}</p>
          <p>Substitutions: {teacher.substitutionsAsSubstitute.length}</p>
          <p>Duties: {teacher.duties.length}</p>
        </div>
      </section>

      <section className="card">
        <h2 className="mb-2 font-bold">Weekly Timetable</h2>
        <ul className="space-y-1 text-sm">
          {teacher.timetables.map((t) => (
            <li key={t.id}>Day {t.day} - Period {t.period} ({t.startTime} - {t.endTime})</li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2 className="mb-2 font-bold">Activity History</h2>
        <ul className="space-y-1 text-sm">
          {teacher.absences.slice(0, 5).map((a) => (
            <li key={a.id}>Absence on {new Date(a.date).toLocaleDateString()}</li>
          ))}
          {teacher.leaveRequests.slice(0, 5).map((l) => (
            <li key={l.id}>Leave ({l.status}) on {new Date(l.date).toLocaleDateString()}</li>
          ))}
        </ul>
      </section>
    </main>
  );
}
