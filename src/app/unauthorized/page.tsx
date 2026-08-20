import Link from "next/link";

export default function UnauthorizedPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4">
      <h1 className="text-3xl font-bold">Unauthorized</h1>
      <p className="text-slate-600">ليس لديك صلاحية للوصول لهذه الصفحة.</p>
      <Link href="/dashboard" className="rounded-md bg-slate-900 px-4 py-2 text-white">
        العودة للوحة التحكم
      </Link>
    </main>
  );
}
