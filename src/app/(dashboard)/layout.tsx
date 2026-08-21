export const dynamic = "force-dynamic";

import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAuth();
  const unreadCount = await prisma.notification.count({
    where: { userId: session.userId, read: false },
  });

  return (
    <div className="min-h-screen lg:flex">
      <Sidebar />
      <div className="w-full p-4 lg:p-6 space-y-4">
        <Topbar fullName={session.fullName} unreadCount={unreadCount} />
        {children}
      </div>
    </div>
  );
}
