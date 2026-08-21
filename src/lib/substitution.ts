import { prisma } from "@/lib/prisma";

export type SubstituteSuggestion = {
  teacherId: string;
  name: string;
  score: number;
  reasons: string[];
};

function toMinutes(time: string) {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
}

function overlaps(startA: string, endA: string, startB: string, endB: string) {
  return toMinutes(startA) < toMinutes(endB) && toMinutes(startB) < toMinutes(endA);
}

export async function suggestSubstitutes(date: Date, period: number) {
  const day = date.getDay();
  const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayEnd.getDate() + 1);

  const weekStart = new Date(date);
  weekStart.setDate(date.getDate() - date.getDay());
  const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);

  const [teachers, periodSetting] = await Promise.all([
    prisma.teacher.findMany({
      where: { status: "ACTIVE" },
      include: {
        duties: { where: { date: { gte: dayStart, lt: dayEnd } } },
        timetables: { where: { day, period } },
        absences: { where: { date: { gte: dayStart, lt: dayEnd } } },
        leaveRequests: { where: { date: { gte: dayStart, lt: dayEnd }, status: "APPROVED" } },
      },
    }),
    prisma.periodSetting.findUnique({ where: { order: period } }),
  ]);

  const substitutions = await prisma.substitution.findMany({
    where: {
      date: {
        gte: monthStart,
        lte: date,
      },
      status: { in: ["ASSIGNED", "CONFIRMED", "COMPLETED"] },
      substituteTeacherId: { not: null },
    },
  });

  const suggestions: SubstituteSuggestion[] = [];

  for (const teacher of teachers) {
    const reasons: string[] = [];
    let score = 100;

    const hasClass = teacher.timetables.some((t) => t.day === day && t.period === period);
    if (hasClass) continue;

    const dutiesToday = teacher.duties.filter((d) => d.date.toDateString() === date.toDateString());
    const hasDuty = dutiesToday.some((d) => {
      if (!periodSetting) return false;
      return overlaps(d.startTime, d.endTime, periodSetting.startTime, periodSetting.endTime);
    });
    if (hasDuty) {
      score -= 25;
    } else if (periodSetting || dutiesToday.length === 0) {
      reasons.push("No duty conflict");
    }

    const isAbsent = teacher.absences.some((a) => a.date.toDateString() === date.toDateString());
    const isOnLeave = teacher.leaveRequests.some(
      (l) => l.date.toDateString() === date.toDateString() && l.status === "APPROVED",
    );
    if (isAbsent || isOnLeave) continue;

    reasons.push("Available this period");

    const teacherSubs = substitutions.filter((s) => s.substituteTeacherId === teacher.id);
    const dailySubs = teacherSubs.filter((s) => s.date.toDateString() === date.toDateString()).length;
    const weeklySubs = teacherSubs.filter((s) => s.date >= weekStart).length;
    const monthlySubs = teacherSubs.length;

    score -= dailySubs * 20;
    score -= weeklySubs * 5;
    score -= monthlySubs * 2;

    if (dailySubs === 0) reasons.push("Low substitution load today");
    if (weeklySubs <= 2) reasons.push("Balanced weekly substitutions");

    score -= Math.floor(teacher.weeklyTeachingLoad / 3);
    if (teacher.weeklyTeachingLoad <= 18) reasons.push("Light teaching load");

    suggestions.push({
      teacherId: teacher.id,
      name: teacher.fullName,
      score: Math.max(0, Math.min(100, score)),
      reasons,
    });
  }

  return suggestions.sort((a, b) => b.score - a.score).slice(0, 3);
}
