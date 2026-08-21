import { revalidatePath } from "next/cache";
import { UserRole } from "@prisma/client";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { suggestSubstitutes } from "@/lib/substitution";

async function createLeaveRequest(formData: FormData) {
  "use server";
  const session = await requireAuth();
  const teacherId = String(formData.get("teacherId") || "");
  const date = new Date(String(formData.get("date") || ""));
  const startTime = String(formData.get("startTime") || "");
  const endTime = String(formData.get("endTime") || "");

  const day = date.getDay();
  const slots = await prisma.timetable.findMany({
    where: { teacherId, day, startTime: { gte: startTime }, endTime: { lte: endTime } },
  });

  await prisma.leaveRequest.create({
    data: {
      teacherId,
      requestedById: session.userId,
      date,
      startTime,
      endTime,
      reason: String(formData.get("reason") || ""),
      notes: String(formData.get("notes") || ""),
      affectedClasses: slots.length,
    },
  });

  revalidatePath("/leave-requests");
}

async function reviewLeaveRequest(formData: FormData) {
  "use server";
  const session = await requireAuth();
  const role = session.role;
  const reviewerRoles = new Set<UserRole>([UserRole.SYSTEM_ADMIN, UserRole.PRINCIPAL, UserRole.ASSISTANT]);
  if (!reviewerRoles.has(role)) return;

  const id = String(formData.get("id") || "");
  const status = formData.get("status") as "APPROVED" | "REJECTED" | "NEEDS_INFO";
  const adminNote = String(formData.get("adminNote") || "");

  const request = await prisma.leaveRequest.update({
    where: { id },
    data: { status, adminNote, reviewedAt: new Date() },
    include: { teacher: true },
  });

  await prisma.notification.create({
    data: {
      userId: request.requestedById,
      title: "Leave Request Updated",
      body: `Your request is now ${status}`,
    },
  });

  if (status === "APPROVED") {
    const day = request.date.getDay();
    const slots = await prisma.timetable.findMany({
      where: {
        teacherId: request.teacherId,
        day,
        startTime: { gte: request.startTime },
        endTime: { lte: request.endTime },
      },
      include: { grade: true, class: true, subject: true },
    });

    for (const slot of slots) {
      const topCandidates = await suggestSubstitutes(request.date, slot.period);
      await prisma.substitution.create({
        data: {
          date: request.date,
          period: slot.period,
          grade: slot.grade?.name,
          className: slot.class?.name,
          subject: slot.subject.name,
          absentTeacherId: request.teacherId,
          substituteTeacherId: topCandidates[0]?.teacherId,
          status: topCandidates[0] ? "ASSIGNED" : "PENDING",
          assignedBy: session.fullName,
          reason: topCandidates.map((c) => `${c.name} (${c.score}%)`).join(" | "),
        },
      });
    }
  }

  revalidatePath("/leave-requests");
  revalidatePath("/substitutions");
}

export default async function LeaveRequestsPage() {
  const session = await requireAuth();

  const [teachers, requests] = await Promise.all([
    prisma.teacher.findMany({ orderBy: { fullName: "asc" } }),
    prisma.leaveRequest.findMany({
      include: { teacher: true, requestedBy: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <main className="space-y-4">
      <section className="card">
        <h2 className="mb-3 text-lg font-bold">Request Leave / Permission</h2>
        <form action={createLeaveRequest} className="grid gap-3 md:grid-cols-4">
          <select name="teacherId" className="input" required>
            <option value="">Teacher</option>
            {teachers.map((teacher) => (
              <option key={teacher.id} value={teacher.id}>{teacher.fullName}</option>
            ))}
          </select>
          <input type="date" name="date" className="input" required />
          <input name="startTime" placeholder="Start Time" className="input" required />
          <input name="endTime" placeholder="End Time" className="input" required />
          <input name="reason" placeholder="Reason" className="input" required />
          <input name="notes" placeholder="Notes" className="input" />
          <button className="btn">Submit Request</button>
        </form>
      </section>
      <section className="card overflow-auto">
        <table className="table">
          <thead>
            <tr><th>Teacher</th><th>Date</th><th>Time</th><th>Status</th><th>Affected Classes</th><th>Admin Note</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {requests.map((request) => (
              <tr key={request.id}>
                <td>{request.teacher.fullName}</td>
                <td>{new Date(request.date).toLocaleDateString()}</td>
                <td>{request.startTime} - {request.endTime}</td>
                <td>{request.status}</td>
                <td>{request.affectedClasses}</td>
                <td>{request.adminNote || "-"}</td>
                <td>
                  {new Set<UserRole>([UserRole.SYSTEM_ADMIN, UserRole.PRINCIPAL, UserRole.ASSISTANT]).has(session.role) ? (
                    <form action={reviewLeaveRequest} className="flex flex-wrap gap-2">
                      <input type="hidden" name="id" value={request.id} />
                      <select name="status" className="input">
                        <option value="APPROVED">Approve</option>
                        <option value="REJECTED">Reject</option>
                        <option value="NEEDS_INFO">Need More Info</option>
                      </select>
                      <input name="adminNote" className="input" placeholder="Admin note" />
                      <button className="btn">Save</button>
                    </form>
                  ) : (
                    "-"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}
