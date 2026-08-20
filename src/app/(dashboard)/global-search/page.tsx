import Link from "next/link";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function GlobalSearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAuth();
  const { q } = await searchParams;
  const query = q?.trim();

  const [teachers, timetables, absences, substitutions, duties, leaves] = query
    ? await Promise.all([
        prisma.teacher.findMany({ where: { fullName: { contains: query, mode: "insensitive" } }, take: 10 }),
        prisma.timetable.findMany({ where: { teacher: { fullName: { contains: query, mode: "insensitive" } } }, include: { teacher: true }, take: 10 }),
        prisma.absence.findMany({ where: { teacher: { fullName: { contains: query, mode: "insensitive" } } }, include: { teacher: true }, take: 10 }),
        prisma.substitution.findMany({ where: { OR: [{ absentTeacher: { fullName: { contains: query, mode: "insensitive" } } }, { substituteTeacher: { fullName: { contains: query, mode: "insensitive" } } }] }, include: { absentTeacher: true, substituteTeacher: true }, take: 10 }),
        prisma.duty.findMany({ where: { teacher: { fullName: { contains: query, mode: "insensitive" } } }, include: { teacher: true }, take: 10 }),
        prisma.leaveRequest.findMany({ where: { teacher: { fullName: { contains: query, mode: "insensitive" } } }, include: { teacher: true }, take: 10 }),
      ])
    : [[], [], [], [], [], []];

  return (
    <main className="space-y-4">
      <section className="card">
        <h2 className="mb-2 text-lg font-bold">Global Search</h2>
        <form method="get" className="flex gap-2">
          <input name="q" defaultValue={query} className="input" placeholder="Search for Ahmed..." />
          <button className="btn">Search</button>
        </form>
      </section>

      {query ? (
        <section className="grid gap-4 lg:grid-cols-2">
          <article className="card"><h3 className="font-semibold">Teacher Profile</h3>{teachers.map((t) => <p key={t.id}><Link href={`/teachers/${t.id}`} className="text-blue-600">{t.fullName}</Link></p>)}</article>
          <article className="card"><h3 className="font-semibold">Timetable</h3>{timetables.map((t) => <p key={t.id}>{t.teacher.fullName} - Day {t.day} Period {t.period}</p>)}</article>
          <article className="card"><h3 className="font-semibold">Absences</h3>{absences.map((a) => <p key={a.id}>{a.teacher.fullName} - {new Date(a.date).toLocaleDateString()}</p>)}</article>
          <article className="card"><h3 className="font-semibold">Substitutions</h3>{substitutions.map((s) => <p key={s.id}>{s.absentTeacher.fullName} → {s.substituteTeacher?.fullName || "Pending"}</p>)}</article>
          <article className="card"><h3 className="font-semibold">Duties</h3>{duties.map((d) => <p key={d.id}>{d.teacher.fullName} - {new Date(d.date).toLocaleDateString()}</p>)}</article>
          <article className="card"><h3 className="font-semibold">Leave Requests</h3>{leaves.map((l) => <p key={l.id}>{l.teacher.fullName} - {l.status}</p>)}</article>
        </section>
      ) : null}
    </main>
  );
}
