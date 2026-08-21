import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TeacherFlow",
  description: "Smart Teacher Management System",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-screen bg-slate-100 text-slate-900">{children}</body>
    </html>
  );
}
