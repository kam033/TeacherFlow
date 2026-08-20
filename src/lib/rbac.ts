import { UserRole } from "@prisma/client";

export const roleLabels: Record<UserRole, string> = {
  SYSTEM_ADMIN: "System Admin",
  PRINCIPAL: "Principal",
  ASSISTANT: "Assistant",
  TEACHER: "Teacher",
};

export const roleRank: Record<UserRole, number> = {
  SYSTEM_ADMIN: 4,
  PRINCIPAL: 3,
  ASSISTANT: 2,
  TEACHER: 1,
};

export const canManageUsers = (role: UserRole) => role === UserRole.SYSTEM_ADMIN;
export const canManageTeachers = (role: UserRole) => roleRank[role] >= roleRank[UserRole.ASSISTANT];
export const canApproveLeaves = (role: UserRole) => roleRank[role] >= roleRank[UserRole.PRINCIPAL];
