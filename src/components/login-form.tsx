"use client";

import { useState } from "react";

export function LoginForm({ error }: { error?: string }) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action="/api/auth/login" method="post" className="space-y-4">
      <label className="block">
        <span className="mb-1 block text-sm font-medium">اسم المدرسة</span>
        <input name="schoolName" defaultValue="TeacherFlow School" className="input" readOnly />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Username</span>
        <input name="username" required className="input" autoComplete="username" />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Password</span>
        <div className="flex gap-2">
          <input
            name="password"
            type={showPassword ? "text" : "password"}
            required
            className="input"
            autoComplete="current-password"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="btn-secondary whitespace-nowrap"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
      </label>
      <label className="flex items-center justify-between text-sm">
        <span className="flex items-center gap-2">
          <input type="checkbox" name="rememberMe" /> Remember Me
        </span>
        <span className="text-blue-600">Forgot Password</span>
      </label>
      {error ? <p className="text-sm text-rose-600">{error}</p> : null}
      <button className="w-full rounded-lg bg-slate-900 px-4 py-2 text-white hover:bg-slate-800">Login</button>
    </form>
  );
}
