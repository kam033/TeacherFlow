import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function FairnessAnalyticsPage() {
  await requireAuth();
  const teachers = await prisma.teacher.findMany({
    include: {
      timetables: true,
      substitutionsAsSubstitute: true,
      duties: true,
    },
  });

  const scores = teachers.map((teacher) => {
    const load = teacher.weeklyTeachingLoad;
    const substitutionCount = teacher.substitutionsAsSubstitute.length;
    const dutyCount = teacher.duties.length;
    const extraTasks = substitutionCount + dutyCount;
    const fairnessScore = Math.max(0, 100 - load - substitutionCount * 3 - dutyCount * 2 - extraTasks);
    return { teacher, load, substitutionCount, dutyCount, extraTasks, fairnessScore };
  }).sort((a, b) => b.fairnessScore - a.fairnessScore);

  return (
    <main className="card overflow-auto">
      <h2 className="mb-3 text-lg font-bold">Fairness Analytics</h2>
      <table className="table">
        <thead><tr><th>Teacher</th><th>Teaching Load</th><th>Substitution Count</th><th>Duty Count</th><th>Extra Tasks</th><th>Fairness Score</th></tr></thead>
        <tbody>
          {scores.map((row) => (
            <tr key={row.teacher.id}>
              <td>{row.teacher.fullName}</td>
              <td>{row.load}</td>
              <td>{row.substitutionCount}</td>
              <td>{row.dutyCount}</td>
              <td>{row.extraTasks}</td>
              <td>{row.fairnessScore}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
