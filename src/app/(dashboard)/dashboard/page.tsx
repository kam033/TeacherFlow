import Link from "next/link";
import { prisma } from "@/lib/prisma";

function metric(title: string, value: number) {
  return (
    <article className="card">
      <h3 className="text-sm text-slate-600">{title}</h3>
      <p className="text-2xl font-bold">{value}</p>
    </article>
  );
}

export default async function DashboardPage() {
  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const tomorrow = new Date(todayStart);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const [
    totalTeachers,
    presentToday,
    absentToday,
    teachersOnLeave,
    substitutionsToday,
    dutiesToday,
    pendingLeave,
    unresolvedConflicts,
    absentTeachers,
    leaveTeachers,
    classesNeedingCoverage,
  ] = await Promise.all([
    prisma.teacher.count(),
    prisma.attendance.count({ where: { date: { gte: todayStart, lt: tomorrow }, type: "PRESENT" } }),
    prisma.absence.count({ where: { date: { gte: todayStart, lt: tomorrow } } }),
    prisma.leaveRequest.count({
      where: { date: { gte: todayStart, lt: tomorrow }, status: "APPROVED" },
    }),
    prisma.substitution.count({ where: { date: { gte: todayStart, lt: tomorrow } } }),
    prisma.duty.count({ where: { date: { gte: todayStart, lt: tomorrow } } }),
    prisma.leaveRequest.count({ where: { status: "PENDING" } }),
    prisma.substitution.count({ where: { status: "PENDING" } }),
    prisma.absence.findMany({ where: { date: { gte: todayStart, lt: tomorrow } }, include: { teacher: true } }),
    prisma.leaveRequest.findMany({
      where: { date: { gte: todayStart, lt: tomorrow }, status: "APPROVED" },
      include: { teacher: true },
    }),
    prisma.substitution.findMany({
      where: { date: { gte: todayStart, lt: tomorrow }, substituteTeacherId: null },
      include: { absentTeacher: true },
    }),
  ]);

  return (
    <main className="space-y-6">
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {metric("Total Teachers", totalTeachers)}
        {metric("Present Today", presentToday)}
        {metric("Absent Today", absentToday)}
        {metric("Teachers on Leave", teachersOnLeave)}
        {metric("Substitution Classes Today", substitutionsToday)}
        {metric("Duties Today", dutiesToday)}
        {metric("Pending Leave Requests", pendingLeave)}
        {metric("Unresolved Conflicts", unresolvedConflicts)}
      </section>

      <section className="card space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">ماذا يحدث اليوم؟</h2>
          <Link className="rounded-md bg-slate-900 px-3 py-2 text-sm text-white" href="/daily-control-center">
            Open Daily Control Center
          </Link>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <div>
            <h3 className="font-semibold">الغائبين</h3>
            <ul className="mt-2 list-disc pr-5 text-sm text-slate-600">
              {absentTeachers.map((a) => <li key={a.id}>{a.teacher.fullName}</li>)}
            </ul>
          </div>
          <div>
            <h3 className="font-semibold">المستأذنين</h3>
            <ul className="mt-2 list-disc pr-5 text-sm text-slate-600">
              {leaveTeachers.map((l) => <li key={l.id}>{l.teacher.fullName}</li>)}
            </ul>
          </div>
          <div>
            <h3 className="font-semibold">الحصص التي تحتاج تغطية</h3>
            <ul className="mt-2 list-disc pr-5 text-sm text-slate-600">
              {classesNeedingCoverage.map((c) => (
                <li key={c.id}>Period {c.period} - {c.absentTeacher.fullName}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </main>
  );
}
