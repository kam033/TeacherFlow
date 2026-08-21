import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { UserRole } from "@prisma/client";

export default async function DailyControlCenterPage() {
  await requireRole([UserRole.SYSTEM_ADMIN, UserRole.PRINCIPAL, UserRole.ASSISTANT]);
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const end = new Date(start);
  end.setDate(end.getDate() + 1);

  const [absent, leave, coverage, assigned, duties, conflicts] = await Promise.all([
    prisma.absence.findMany({ where: { date: { gte: start, lt: end } }, include: { teacher: true } }),
    prisma.leaveRequest.findMany({ where: { date: { gte: start, lt: end }, status: "APPROVED" }, include: { teacher: true } }),
    prisma.substitution.findMany({ where: { date: { gte: start, lt: end }, substituteTeacherId: null }, include: { absentTeacher: true } }),
    prisma.substitution.findMany({ where: { date: { gte: start, lt: end }, substituteTeacherId: { not: null } }, include: { substituteTeacher: true } }),
    prisma.duty.findMany({ where: { date: { gte: start, lt: end } }, include: { teacher: true, dutyType: true } }),
    prisma.substitution.findMany({ where: { date: { gte: start, lt: end }, status: "PENDING" } }),
  ]);

  return (
    <main className="grid gap-4 lg:grid-cols-2">
      <section className="card"><h3 className="font-bold mb-2">Absent Teachers</h3>{absent.map((a) => <p key={a.id}>{a.teacher.fullName}</p>)}</section>
      <section className="card"><h3 className="font-bold mb-2">Teachers on Leave</h3>{leave.map((l) => <p key={l.id}>{l.teacher.fullName}</p>)}</section>
      <section className="card"><h3 className="font-bold mb-2">Classes Needing Coverage</h3>{coverage.map((c) => <p key={c.id}>Period {c.period} - {c.absentTeacher.fullName}</p>)}</section>
      <section className="card"><h3 className="font-bold mb-2">Assigned Substitutions</h3>{assigned.map((a) => <p key={a.id}>Period {a.period} - {a.substituteTeacher?.fullName}</p>)}</section>
      <section className="card"><h3 className="font-bold mb-2">Duties Today</h3>{duties.map((d) => <p key={d.id}>{d.teacher.fullName} - {d.dutyType.name}</p>)}</section>
      <section className="card"><h3 className="font-bold mb-2">Conflicts / Pending Actions</h3>{conflicts.map((c) => <p key={c.id}>Substitution Pending for period {c.period}</p>)}</section>
    </main>
  );
}
