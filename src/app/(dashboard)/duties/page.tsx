import { revalidatePath } from "next/cache";
import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function createDuty(formData: FormData) {
  "use server";
  await requireRole([UserRole.SYSTEM_ADMIN, UserRole.PRINCIPAL, UserRole.ASSISTANT]);

  const dutyTypeName = String(formData.get("dutyType") || "");
  const dutyType = await prisma.dutyType.upsert({ where: { name: dutyTypeName }, update: {}, create: { name: dutyTypeName } });

  await prisma.duty.create({
    data: {
      teacherId: String(formData.get("teacherId") || ""),
      date: new Date(String(formData.get("date") || "")),
      day: Number(formData.get("day") || 0),
      dutyTypeId: dutyType.id,
      location: String(formData.get("location") || ""),
      startTime: String(formData.get("startTime") || "07:30"),
      endTime: String(formData.get("endTime") || "08:00"),
      notes: String(formData.get("notes") || ""),
    },
  });

  revalidatePath("/duties");
}

async function deleteDuty(formData: FormData) {
  "use server";
  await requireRole([UserRole.SYSTEM_ADMIN, UserRole.PRINCIPAL, UserRole.ASSISTANT]);
  await prisma.duty.delete({ where: { id: String(formData.get("id") || "") } });
  revalidatePath("/duties");
}

export default async function DutiesPage() {
  await requireRole([UserRole.SYSTEM_ADMIN, UserRole.PRINCIPAL, UserRole.ASSISTANT, UserRole.TEACHER]);
  const [teachers, dutyTypes, duties] = await Promise.all([
    prisma.teacher.findMany({ orderBy: { fullName: "asc" } }),
    prisma.dutyType.findMany({ orderBy: { name: "asc" } }),
    prisma.duty.findMany({ include: { teacher: true, dutyType: true }, orderBy: [{ date: "desc" }, { startTime: "asc" }] }),
  ]);

  return (
    <main className="space-y-4">
      <section className="card">
        <h2 className="mb-3 text-lg font-bold">Duties</h2>
        <form action={createDuty} className="grid gap-3 md:grid-cols-4">
          <select name="teacherId" className="input" required>
            <option value="">Teacher</option>
            {teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.fullName}</option>)}
          </select>
          <input type="date" name="date" className="input" required />
          <input type="number" name="day" className="input" min={0} max={6} placeholder="Day" required />
          <input list="duty-types" name="dutyType" className="input" placeholder="Duty Type" required />
          <datalist id="duty-types">
            {["Morning Assembly", "Break Duty", "Gate Duty", "Corridor Duty", "Bus Duty", "End of Day Duty", ...dutyTypes.map((d) => d.name)].map((type) => (
              <option key={type} value={type} />
            ))}
          </datalist>
          <input name="location" className="input" placeholder="Location" />
          <input name="startTime" className="input" placeholder="Start Time" required />
          <input name="endTime" className="input" placeholder="End Time" required />
          <input name="notes" className="input" placeholder="Notes" />
          <button className="btn">Assign Duty</button>
        </form>
      </section>
      <section className="card overflow-auto">
        <table className="table">
          <thead><tr><th>Teacher</th><th>Date</th><th>Type</th><th>Location</th><th>Time</th><th>Actions</th></tr></thead>
          <tbody>
            {duties.map((duty) => (
              <tr key={duty.id}>
                <td>{duty.teacher.fullName}</td>
                <td>{new Date(duty.date).toLocaleDateString()}</td>
                <td>{duty.dutyType.name}</td>
                <td>{duty.location || "-"}</td>
                <td>{duty.startTime} - {duty.endTime}</td>
                <td>
                  <form action={deleteDuty}>
                    <input type="hidden" name="id" value={duty.id} />
                    <button className="btn-danger">Delete</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}
