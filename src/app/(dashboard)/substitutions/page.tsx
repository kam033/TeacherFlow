import { revalidatePath } from "next/cache";
import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { suggestSubstitutes } from "@/lib/substitution";

async function updateSubstitution(formData: FormData) {
  "use server";
  await requireRole([UserRole.SYSTEM_ADMIN, UserRole.PRINCIPAL, UserRole.ASSISTANT]);
  const id = String(formData.get("id") || "");
  const status = String(formData.get("status") || "PENDING") as
    | "PENDING"
    | "ASSIGNED"
    | "CONFIRMED"
    | "COMPLETED"
    | "CANCELLED";

  await prisma.substitution.update({ where: { id }, data: { status } });
  revalidatePath("/substitutions");
}

async function autoAssign(formData: FormData) {
  "use server";
  await requireRole([UserRole.SYSTEM_ADMIN, UserRole.PRINCIPAL, UserRole.ASSISTANT]);
  const id = String(formData.get("id") || "");
  const item = await prisma.substitution.findUnique({ where: { id } });
  if (!item) return;
  const candidates = await suggestSubstitutes(item.date, item.period);
  const top = candidates[0];
  if (!top) return;

  await prisma.substitution.update({
    where: { id },
    data: {
      substituteTeacherId: top.teacherId,
      status: "ASSIGNED",
      reason: candidates.map((c, i) => `${i + 1}. ${c.name} — ${c.score}% (${c.reasons.join(", ")})`).join("\n"),
    },
  });
  revalidatePath("/substitutions");
}

export default async function SubstitutionsPage() {
  await requireRole([UserRole.SYSTEM_ADMIN, UserRole.PRINCIPAL, UserRole.ASSISTANT, UserRole.TEACHER]);
  const items = await prisma.substitution.findMany({
    include: { absentTeacher: true, substituteTeacher: true },
    orderBy: [{ date: "desc" }, { period: "asc" }],
    take: 100,
  });

  return (
    <main className="space-y-4">
      <section className="card overflow-auto">
        <h2 className="mb-3 text-lg font-bold">Substitutions</h2>
        <table className="table">
          <thead>
            <tr>
              <th>Date</th><th>Period</th><th>Grade/Class</th><th>Subject</th><th>Absent Teacher</th><th>Substitute</th><th>Status</th><th>Assigned By</th><th>Top Alternatives</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>{new Date(item.date).toLocaleDateString()}</td>
                <td>{item.period}</td>
                <td>{item.grade}/{item.className}</td>
                <td>{item.subject}</td>
                <td>{item.absentTeacher.fullName}</td>
                <td>{item.substituteTeacher?.fullName || "-"}</td>
                <td>{item.status}</td>
                <td>{item.assignedBy || "-"}</td>
                <td className="max-w-80 whitespace-pre-wrap text-xs">{item.reason || "-"}</td>
                <td className="space-y-2">
                  <form action={autoAssign}>
                    <input type="hidden" name="id" value={item.id} />
                    <button className="btn-secondary">Auto Suggest Top 3</button>
                  </form>
                  <form action={updateSubstitution} className="flex gap-2">
                    <input type="hidden" name="id" value={item.id} />
                    <select name="status" defaultValue={item.status} className="input">
                      <option value="PENDING">Pending</option>
                      <option value="ASSIGNED">Assigned</option>
                      <option value="CONFIRMED">Confirmed</option>
                      <option value="COMPLETED">Completed</option>
                      <option value="CANCELLED">Cancelled</option>
                    </select>
                    <button className="btn">Save</button>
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
