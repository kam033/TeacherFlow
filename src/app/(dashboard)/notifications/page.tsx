import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function markRead(formData: FormData) {
  "use server";
  const session = await requireAuth();
  await prisma.notification.updateMany({
    where: { id: String(formData.get("id") || ""), userId: session.userId },
    data: { read: true },
  });
  revalidatePath("/notifications");
}

async function markAllRead() {
  "use server";
  const session = await requireAuth();
  await prisma.notification.updateMany({ where: { userId: session.userId, read: false }, data: { read: true } });
  revalidatePath("/notifications");
}

export default async function NotificationsPage() {
  const session = await requireAuth();
  const items = await prisma.notification.findMany({ where: { userId: session.userId }, orderBy: { createdAt: "desc" } });

  return (
    <main className="space-y-4">
      <section className="card">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Notification Center</h2>
          <form action={markAllRead}><button className="btn-secondary">Mark All as Read</button></form>
        </div>
      </section>
      <section className="space-y-3">
        {items.map((item) => (
          <article className="card" key={item.id}>
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-semibold">{item.title}</h3>
                <p className="text-sm text-slate-600">{item.body}</p>
                <p className="text-xs text-slate-500 mt-1">{new Date(item.createdAt).toLocaleString()}</p>
              </div>
              {!item.read ? (
                <form action={markRead}>
                  <input type="hidden" name="id" value={item.id} />
                  <button className="btn">Mark as Read</button>
                </form>
              ) : <span className="text-xs text-green-700">Read</span>}
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
