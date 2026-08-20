import { prisma } from "@/lib/prisma";

export async function logActivity(input: {
  userId?: string;
  action: string;
  entity: string;
  entityId?: string;
  previousValue?: string;
  newValue?: string;
  ipAddress?: string;
}) {
  await prisma.activityLog.create({
    data: {
      userId: input.userId,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId,
      previousValue: input.previousValue,
      newValue: input.newValue,
      ipAddress: input.ipAddress,
    },
  });
}
