import { PrismaClient, UserRole } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "TeacherFlow2026!";
  const passwordHash = await hash(adminPassword, 12);

  const subjects = ["Mathematics", "Arabic", "English", "Physics", "Chemistry", "Biology", "Islamic Studies", "Social Studies", "ICT"];
  for (const name of subjects) {
    await prisma.subject.upsert({ where: { name }, update: {}, create: { name } });
  }

  for (const gradeName of ["Grade 9", "Grade 10", "Grade 11", "Grade 12"]) {
    await prisma.grade.upsert({ where: { name: gradeName }, update: {}, create: { name: gradeName } });
  }

  await prisma.user.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      fullName: "System Administrator",
      username: "admin",
      email: "admin@teacherflow.local",
      passwordHash,
      role: UserRole.SYSTEM_ADMIN,
      status: "ACTIVE",
    },
  });

  await prisma.user.upsert({
    where: { username: "principal" },
    update: {},
    create: {
      fullName: "School Principal",
      username: "principal",
      email: "principal@teacherflow.local",
      passwordHash,
      role: UserRole.PRINCIPAL,
      status: "ACTIVE",
    },
  });

  for (let i = 1; i <= 2; i++) {
    await prisma.user.upsert({
      where: { username: `assistant${i}` },
      update: {},
      create: {
        fullName: `Administrative User ${i}`,
        username: `assistant${i}`,
        email: `assistant${i}@teacherflow.local`,
        passwordHash,
        role: UserRole.ASSISTANT,
        status: "ACTIVE",
      },
    });
  }

  const departments = ["Science", "Math", "Languages", "Social Studies"];
  for (const name of departments) {
    await prisma.department.upsert({ where: { name }, update: {}, create: { name } });
  }

  const allSubjects = await prisma.subject.findMany();
  const allDepartments = await prisma.department.findMany();

  for (let i = 1; i <= 15; i++) {
    const username = `teacher${i}`;
    const user = await prisma.user.upsert({
      where: { username },
      update: {},
      create: {
        fullName: `Teacher ${i}`,
        username,
        email: `${username}@teacherflow.local`,
        passwordHash,
        role: UserRole.TEACHER,
      },
    });

    await prisma.teacher.upsert({
      where: { teacherId: `T-${i.toString().padStart(3, "0")}` },
      update: {},
      create: {
        teacherId: `T-${i.toString().padStart(3, "0")}`,
        fullName: `Teacher ${i}`,
        username,
        email: `${username}@teacherflow.local`,
        phone: `0500000${i.toString().padStart(3, "0")}`,
        subjectId: allSubjects[i % allSubjects.length]?.id,
        departmentId: allDepartments[i % allDepartments.length]?.id,
        jobTitle: "Teacher",
        weeklyTeachingLoad: 14 + (i % 8),
        userId: user.id,
      },
    });
  }

  const teachers = await prisma.teacher.findMany();

  const dutyTypes = ["Morning Assembly", "Break Duty", "Gate Duty", "Corridor Duty", "Bus Duty", "End of Day Duty"];
  for (const name of dutyTypes) {
    await prisma.dutyType.upsert({ where: { name }, update: {}, create: { name } });
  }

  const persistedDutyTypes = await prisma.dutyType.findMany();

  for (const teacher of teachers.slice(0, 8)) {
    const date = new Date();
    await prisma.duty.create({
      data: {
        teacherId: teacher.id,
        date,
        day: date.getDay(),
        dutyTypeId: persistedDutyTypes[Math.floor(Math.random() * persistedDutyTypes.length)].id,
        location: "Main Building",
        startTime: "10:00",
        endTime: "10:30",
      },
    });
  }

  for (const teacher of teachers.slice(0, 6)) {
    const date = new Date();
    await prisma.absence.create({
      data: {
        teacherId: teacher.id,
        date,
        absenceType: "ABSENT",
        fullDay: true,
        reason: "Demo data",
      },
    });
  }

  for (const teacher of teachers.slice(0, 6)) {
    const requester = await prisma.user.findUnique({ where: { username: teacher.username } });
    if (!requester) continue;

    await prisma.leaveRequest.create({
      data: {
        teacherId: teacher.id,
        requestedById: requester.id,
        date: new Date(),
        startTime: "10:00",
        endTime: "12:00",
        reason: "Demo leave request",
        status: "PENDING",
      },
    });
  }

  for (const teacher of teachers.slice(0, 10)) {
    const subject = allSubjects[Math.floor(Math.random() * allSubjects.length)];
    for (let day = 0; day < 5; day++) {
      for (let period = 1; period <= 4; period++) {
        await prisma.timetable.create({
          data: {
            teacherId: teacher.id,
            subjectId: subject.id,
            day,
            period,
            startTime: `${7 + period}:00`,
            endTime: `${7 + period}:45`,
            room: `R-${period}`,
          },
        });
      }
    }
  }

  const admin = await prisma.user.findUnique({ where: { username: "admin" } });
  if (admin) {
    await prisma.notification.createMany({
      data: [
        { userId: admin.id, title: "Welcome", body: "TeacherFlow demo data is ready." },
        { userId: admin.id, title: "Pending leave requests", body: "Please review leave requests." },
      ],
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
