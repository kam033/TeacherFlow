import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function MyDayPage() {
  const session = await requireAuth();
  const user = await prisma.user.findUnique({ where: { id: session.userId }, include: { teacher: true } });
  const teacher = user?.teacher;

  if (!teacher) {
    return <main className="card">No linked teacher profile for this account.</main>;
  }

  const today = new Date();
  const day = today.getDay();
  const [classes, substitutions, duties, leaves] = await Promise.all([
    prisma.timetable.findMany({ where: { teacherId: teacher.id, day }, include: { grade: true, class: true, subject: true } }),
    prisma.substitution.findMany({ where: { substituteTeacherId: teacher.id, date: { gte: new Date(today.toDateString()) } } }),
    prisma.duty.findMany({ where: { teacherId: teacher.id, date: { gte: new Date(today.toDateString()) } }, include: { dutyType: true } }),
    prisma.leaveRequest.findMany({ where: { teacherId: teacher.id, date: { gte: new Date(today.toDateString()) }, status: "APPROVED" } }),
  ]);

  return (
    <main className="card">
      <h2 className="mb-3 text-lg font-bold">My Day Timeline</h2>
      <ul className="space-y-2 text-sm">
        {classes.map((c) => <li key={c.id}>{c.startTime} — {c.grade?.name}/{c.class?.name} — {c.subject.name}</li>)}
        {substitutions.map((s) => <li key={s.id}>Period {s.period} — Substitute — {s.grade}/{s.className}</li>)}
        {duties.map((d) => <li key={d.id}>{d.startTime} — {d.dutyType.name}</li>)}
        {leaves.map((l) => <li key={l.id}>{l.startTime} — Approved Leave</li>)}
      </ul>
    </main>
  );
}
