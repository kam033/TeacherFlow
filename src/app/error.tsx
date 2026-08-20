"use client";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4">
      <h1 className="text-2xl font-bold">حدث خطأ غير متوقع</h1>
      {process.env.NODE_ENV === "development" ? <p className="text-sm text-slate-600">{error.message}</p> : null}
      <button onClick={reset} className="rounded-md bg-slate-900 px-4 py-2 text-white">
        إعادة المحاولة
      </button>
    </main>
  );
}
