import Link from "next/link";
import { LayoutDashboard, Users, User, GraduationCap, CalendarClock, ClipboardCheck, UserX, Repeat, Shield, FileClock, Bell, FileText, Scale, History, Settings, CalendarCheck2, Search } from "lucide-react";

const items = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/teachers", label: "Teachers", icon: GraduationCap },
  { href: "/users", label: "Users", icon: Users },
  { href: "/timetables", label: "Timetables", icon: CalendarClock },
  { href: "/attendance", label: "Attendance", icon: ClipboardCheck },
  { href: "/absences", label: "Absences", icon: UserX },
  { href: "/substitutions", label: "Substitutions", icon: Repeat },
  { href: "/duties", label: "Duties", icon: Shield },
  { href: "/leave-requests", label: "Leave Requests", icon: FileClock },
  { href: "/my-day", label: "My Day", icon: CalendarCheck2 },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/reports", label: "Reports", icon: FileText },
  { href: "/fairness-analytics", label: "Fairness Analytics", icon: Scale },
  { href: "/activity-log", label: "Activity Log", icon: History },
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/global-search", label: "Global Search", icon: Search },
  { href: "/daily-control-center", label: "Daily Control Center", icon: LayoutDashboard },
  { href: "/profile", label: "My Profile", icon: User },
];

export function Sidebar() {
  return (
    <aside className="w-full lg:w-72 bg-slate-900 text-slate-100 min-h-screen p-4">
      <div className="mb-6 rounded-lg bg-slate-800 p-4">
        <p className="text-xs uppercase text-slate-400">TeacherFlow</p>
        <h1 className="text-lg font-bold">Smart Teacher Management</h1>
      </div>
      <nav className="space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-slate-800"
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <form action="/api/auth/logout" method="post" className="mt-6">
        <button className="w-full rounded-md bg-rose-600 px-3 py-2 text-sm font-semibold hover:bg-rose-700">
          Logout
        </button>
      </form>
    </aside>
  );
}
