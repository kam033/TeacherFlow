import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function ReportsPage() {
  await requireAuth();

  const now = new Date();
  const dayAgo = new Date(now);
  dayAgo.setDate(now.getDate() - 1);
  const weekAgo = new Date(now);
  weekAgo.setDate(now.getDate() - 7);
  const monthAgo = new Date(now);
  monthAgo.setDate(now.getDate() - 30);

  const [dailyAbsence, weeklySubstitutions, monthlyDuties, leaveRequests] = await Promise.all([
    prisma.absence.count({ where: { date: { gte: dayAgo } } }),
    prisma.substitution.count({ where: { date: { gte: weekAgo } } }),
    prisma.duty.count({ where: { date: { gte: monthAgo } } }),
    prisma.leaveRequest.count(),
  ]);

  return (
    <main className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <article className="card"><h3 className="font-semibold">Daily Report</h3><p>{dailyAbsence} absences</p></article>
      <article className="card"><h3 className="font-semibold">Weekly Report</h3><p>{weeklySubstitutions} substitutions</p></article>
      <article className="card"><h3 className="font-semibold">Monthly Report</h3><p>{monthlyDuties} duties</p></article>
      <article className="card"><h3 className="font-semibold">Leave Report</h3><p>{leaveRequests} requests</p></article>
      <article className="card md:col-span-2 lg:col-span-4">
        <h3 className="font-semibold">Export</h3>
        <div className="mt-2 flex gap-2">
          <button className="btn-secondary">PDF</button>
          <button className="btn-secondary">Excel</button>
          <button className="btn-secondary">CSV</button>
          <button className="btn-secondary">Print</button>
        </div>
      </article>
    </main>
  );
}
