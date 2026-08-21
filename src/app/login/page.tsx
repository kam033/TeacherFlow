import Image from "next/image";
import { LoginForm } from "@/components/login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-slate-100 to-white p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
        <div className="mb-6 text-center">
          <Image src="/vercel.svg" alt="TeacherFlow" width={120} height={32} className="mx-auto mb-3" />
          <h1 className="text-2xl font-bold text-slate-900">TeacherFlow</h1>
          <p className="text-sm text-slate-600">Smart Teacher Management System</p>
        </div>

        <LoginForm error={params.error} />
        {process.env.NODE_ENV === "development" ? (
          <p className="mt-4 text-xs text-slate-500">حساب تجريبي للتطوير: admin</p>
        ) : null}
      </div>
    </main>
  );
}
