import Link from "next/link";
import { revalidatePath } from "next/cache";
import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";

async function createTeacher(formData: FormData) {
  "use server";
  const session = await requireRole([UserRole.SYSTEM_ADMIN, UserRole.PRINCIPAL, UserRole.ASSISTANT]);

  const subjectName = String(formData.get("subject") || "General");
  const departmentName = String(formData.get("department") || "General");

  const subject = await prisma.subject.upsert({
    where: { name: subjectName },
    update: {},
    create: { name: subjectName },
  });

  const department = await prisma.department.upsert({
    where: { name: departmentName },
    update: {},
    create: { name: departmentName },
  });

  await prisma.teacher.create({
    data: {
      teacherId: String(formData.get("teacherId") || ""),
      fullName: String(formData.get("fullName") || ""),
      username: String(formData.get("username") || ""),
      email: String(formData.get("email") || ""),
      phone: String(formData.get("phone") || ""),
      subjectId: subject.id,
      departmentId: department.id,
      jobTitle: String(formData.get("jobTitle") || "Teacher"),
      weeklyTeachingLoad: Number(formData.get("weeklyTeachingLoad") || 0),
      notes: String(formData.get("notes") || ""),
    },
  });

  await logActivity({ userId: session.userId, action: "Create Teacher", entity: "Teacher" });
  revalidatePath("/teachers");
}

async function deleteTeacher(formData: FormData) {
  "use server";
  const session = await requireRole([UserRole.SYSTEM_ADMIN, UserRole.PRINCIPAL, UserRole.ASSISTANT]);
  const teacherId = String(formData.get("id") || "");
  await prisma.teacher.delete({ where: { id: teacherId } });
  await logActivity({ userId: session.userId, action: "Delete Teacher", entity: "Teacher", entityId: teacherId });
  revalidatePath("/teachers");
}

export default async function TeachersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  await requireRole([UserRole.SYSTEM_ADMIN, UserRole.PRINCIPAL, UserRole.ASSISTANT]);
  const params = await searchParams;
  const q = params.q?.trim();
  const status = params.status?.trim();

  const teachers = await prisma.teacher.findMany({
    where: {
      ...(q
        ? {
            OR: [
              { fullName: { contains: q, mode: "insensitive" } },
              { teacherId: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(status ? { status: status as "ACTIVE" | "INACTIVE" } : {}),
    },
    include: { subject: true, department: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className="space-y-4">
      <section className="card">
        <h2 className="mb-3 text-lg font-bold">Teachers</h2>
        <form className="mb-4 grid gap-3 md:grid-cols-4" method="get">
          <input name="q" defaultValue={q} placeholder="Search by name/ID/email" className="input md:col-span-2" />
          <select name="status" defaultValue={status || ""} className="input">
            <option value="">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
          <button className="btn">Search</button>
        </form>
        <form action={createTeacher} className="grid gap-3 md:grid-cols-3">
          <input name="teacherId" placeholder="Teacher ID" className="input" required />
          <input name="fullName" placeholder="Full Name" className="input" required />
          <input name="username" placeholder="Username" className="input" required />
          <input type="email" name="email" placeholder="Email" className="input" required />
          <input name="phone" placeholder="Phone" className="input" />
          <input name="subject" placeholder="Subject" className="input" />
          <input name="department" placeholder="Department" className="input" />
          <input name="jobTitle" placeholder="Job Title" className="input" />
          <input name="weeklyTeachingLoad" type="number" placeholder="Weekly Load" className="input" />
          <input name="notes" placeholder="Notes" className="input md:col-span-2" />
          <button className="btn">Add Teacher</button>
        </form>
        <div className="mt-3 flex flex-wrap gap-2">
          <a className="btn-secondary" href="/api/teachers/export?format=csv">Export CSV</a>
          <a className="btn-secondary" href="/api/teachers/export?format=xlsx">Export Excel</a>
          <form action="/api/teachers/import" method="post" encType="multipart/form-data" className="flex gap-2">
            <input type="file" name="file" accept=".csv,.xlsx,.xls" className="input" />
            <button className="btn-secondary">Import Excel/CSV</button>
          </form>
        </div>
      </section>
      <section className="card overflow-auto">
        <table className="table">
          <thead>
            <tr>
              <th>Teacher ID</th>
              <th>Name</th>
              <th>Subject</th>
              <th>Department</th>
              <th>Weekly Load</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {teachers.map((teacher) => (
              <tr key={teacher.id}>
                <td>{teacher.teacherId}</td>
                <td>
                  <Link className="text-blue-600" href={`/teachers/${teacher.id}`}>
                    {teacher.fullName}
                  </Link>
                </td>
                <td>{teacher.subject?.name || "-"}</td>
                <td>{teacher.department?.name || "-"}</td>
                <td>{teacher.weeklyTeachingLoad}</td>
                <td>{teacher.status}</td>
                <td>
                  <form action={deleteTeacher}>
                    <input type="hidden" name="id" value={teacher.id} />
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
