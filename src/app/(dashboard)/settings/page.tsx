import { revalidatePath } from "next/cache";
import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function saveSetting(formData: FormData) {
  "use server";
  await requireRole([UserRole.SYSTEM_ADMIN, UserRole.PRINCIPAL]);
  const key = String(formData.get("key") || "");
  const value = String(formData.get("value") || "");

  await prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
  revalidatePath("/settings");
}

export default async function SettingsPage() {
  await requireRole([UserRole.SYSTEM_ADMIN, UserRole.PRINCIPAL]);
  const settings = await prisma.setting.findMany({ orderBy: { key: "asc" } });

  const defaults = [
    "schoolName", "schoolLogo", "academicYear", "semester", "schoolDays", "numberOfPeriods", "period1", "period2", "period3", "subjects", "grades",
  ];

  return (
    <main className="space-y-4">
      <section className="card">
        <h2 className="mb-3 text-lg font-bold">Settings</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {defaults.map((key) => (
            <form key={key} action={saveSetting} className="grid gap-2 grid-cols-[1fr_auto]">
              <input type="hidden" name="key" value={key} />
              <input name="value" className="input" defaultValue={settings.find((s) => s.key === key)?.value || ""} placeholder={key} />
              <button className="btn">Save</button>
            </form>
          ))}
        </div>
      </section>
    </main>
  );
}
