import Link from "next/link";
import { Bell } from "lucide-react";

export function Topbar({ fullName, unreadCount }: { fullName: string; unreadCount: number }) {
  return (
    <header className="flex items-center justify-between rounded-xl bg-white p-4 shadow-sm">
      <div>
        <h2 className="text-lg font-bold">مرحبًا، {fullName}</h2>
        <p className="text-sm text-slate-600">إليك ملخص العمل المدرسي لهذا اليوم</p>
      </div>
      <div className="flex items-center gap-3">
        <Link href="/notifications" className="relative rounded-full bg-slate-100 p-2 hover:bg-slate-200">
          <Bell className="h-5 w-5" />
          <span className="absolute -top-1 -right-1 rounded-full bg-rose-600 px-1.5 text-xs text-white">
            {unreadCount}
          </span>
        </Link>
      </div>
    </header>
  );
}
