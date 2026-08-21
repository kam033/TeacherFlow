import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function ActivityLogPage() {
  await requireAuth();
  const logs = await prisma.activityLog.findMany({ include: { user: true }, orderBy: { createdAt: "desc" }, take: 200 });

  return (
    <main className="card overflow-auto">
      <h2 className="mb-3 text-lg font-bold">Activity Log</h2>
      <table className="table">
        <thead><tr><th>User</th><th>Action</th><th>Entity</th><th>Date/Time</th><th>Previous</th><th>New</th></tr></thead>
        <tbody>
          {logs.map((log) => (
            <tr key={log.id}>
              <td>{log.user?.fullName || "System"}</td>
              <td>{log.action}</td>
              <td>{log.entity}</td>
              <td>{new Date(log.createdAt).toLocaleString()}</td>
              <td>{log.previousValue || "-"}</td>
              <td>{log.newValue || "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
