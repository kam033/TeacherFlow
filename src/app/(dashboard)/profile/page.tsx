import { revalidatePath } from "next/cache";
import { hashPassword, requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function changePassword(formData: FormData) {
  "use server";
  const session = await requireAuth();
  const newPassword = String(formData.get("newPassword") || "");
  await prisma.user.update({ where: { id: session.userId }, data: { passwordHash: await hashPassword(newPassword) } });
  revalidatePath("/profile");
}

export default async function ProfilePage() {
  const session = await requireAuth();
  const user = await prisma.user.findUnique({ where: { id: session.userId } });

  return (
    <main className="space-y-4">
      <section className="card">
        <h2 className="text-lg font-bold">My Profile</h2>
        <div className="mt-3 grid gap-2 text-sm">
          <p>Full Name: {user?.fullName}</p>
          <p>Username: {user?.username}</p>
          <p>Email: {user?.email}</p>
          <p>Role: {user?.role}</p>
        </div>
      </section>
      <section className="card">
        <h3 className="font-semibold">Change Password</h3>
        <form action={changePassword} className="mt-2 flex gap-2">
          <input type="password" name="newPassword" className="input" placeholder="New Password" required />
          <button className="btn">Update</button>
        </form>
      </section>
    </main>
  );
}
