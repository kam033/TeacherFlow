import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4">
      <h1 className="text-5xl font-bold">404</h1>
      <p className="text-slate-600">الصفحة غير موجودة</p>
      <Link href="/dashboard" className="rounded-md bg-slate-900 px-4 py-2 text-white">
        العودة
      </Link>
    </main>
  );
}
