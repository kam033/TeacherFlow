import { revalidatePath } from "next/cache";
import { UserRole } from "@prisma/client";
import { hashPassword, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";

async function createUser(formData: FormData) {
  "use server";
  const session = await requireRole([UserRole.SYSTEM_ADMIN]);

  const password = String(formData.get("password") || "");
  await prisma.user.create({
    data: {
      fullName: String(formData.get("fullName") || ""),
      username: String(formData.get("username") || ""),
      email: String(formData.get("email") || ""),
      role: formData.get("role") as UserRole,
      status: "ACTIVE",
      passwordHash: await hashPassword(password),
    },
  });

  await logActivity({ userId: session.userId, action: "Create User", entity: "User" });
  revalidatePath("/users");
}

async function resetPassword(formData: FormData) {
  "use server";
  const session = await requireRole([UserRole.SYSTEM_ADMIN]);
  const userId = String(formData.get("userId") || "");
  const password = String(formData.get("newPassword") || "").trim();
  if (!password) return;

  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: await hashPassword(password) },
  });

  await logActivity({ userId: session.userId, action: "Reset Password", entity: "User", entityId: userId });
  revalidatePath("/users");
}

async function toggleStatus(formData: FormData) {
  "use server";
  const session = await requireRole([UserRole.SYSTEM_ADMIN]);
  const userId = String(formData.get("userId") || "");
  const status = String(formData.get("status") || "ACTIVE") === "ACTIVE" ? "INACTIVE" : "ACTIVE";
  await prisma.user.update({ where: { id: userId }, data: { status } });
  await logActivity({ userId: session.userId, action: "Toggle User Status", entity: "User", entityId: userId });
  revalidatePath("/users");
}

async function deleteUser(formData: FormData) {
  "use server";
  const session = await requireRole([UserRole.SYSTEM_ADMIN]);
  const userId = String(formData.get("userId") || "");

  await prisma.user.delete({ where: { id: userId } });
  await logActivity({ userId: session.userId, action: "Delete User", entity: "User", entityId: userId });
  revalidatePath("/users");
}

export default async function UsersPage() {
  await requireRole([UserRole.SYSTEM_ADMIN]);

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className="space-y-4">
      <section className="card">
        <h2 className="mb-3 text-lg font-bold">User Management</h2>
        <form action={createUser} className="grid gap-3 md:grid-cols-3">
          <input name="fullName" required placeholder="Full Name" className="input" />
          <input name="username" required placeholder="Username" className="input" />
          <input name="email" required type="email" placeholder="Email" className="input" />
          <input name="password" required type="password" placeholder="Password" className="input" />
          <select name="role" className="input">
            <option value="SYSTEM_ADMIN">System Admin</option>
            <option value="PRINCIPAL">Principal</option>
            <option value="ASSISTANT">Assistant</option>
            <option value="TEACHER">Teacher</option>
          </select>
          <button className="btn">Create User</button>
        </form>
      </section>

      <section className="card overflow-auto">
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Username</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Last Login</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>{user.fullName}</td>
                <td>{user.username}</td>
                <td>{user.email}</td>
                <td>{user.role}</td>
                <td>{user.status}</td>
                <td>{user.lastLogin ? new Date(user.lastLogin).toLocaleString() : "-"}</td>
                <td className="space-x-2">
                  <form action={toggleStatus} className="inline-block">
                    <input type="hidden" name="userId" value={user.id} />
                    <input type="hidden" name="status" value={user.status} />
                    <button className="btn-secondary">{user.status === "ACTIVE" ? "Deactivate" : "Activate"}</button>
                  </form>
                  <form action={resetPassword} className="inline-flex items-center gap-1">
                    <input type="hidden" name="userId" value={user.id} />
                    <input name="newPassword" type="password" className="input max-w-36" placeholder="New password" required />
                    <button className="btn-secondary">Reset Password</button>
                  </form>
                  <form action={deleteUser} className="inline-block">
                    <input type="hidden" name="userId" value={user.id} />
                    <button className="btn-danger">Delete</button>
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
