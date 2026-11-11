import { redirect } from "next/navigation";
import { auth } from "./auth";
import type { Role } from "@/server/db/types";

/**
 * Role-Based Access Control (RBAC)
 * อ้างอิงงานวิจัย Elvira True Beauty Salon (2024): แยกสิทธิ์ ลูกค้า / เจ้าของร้าน / แอดมิน
 */

export interface SessionUser {
  id: string;
  name: string;
  username: string;
  role: Role;
}

export async function currentUser(): Promise<SessionUser | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  return {
    id: session.user.id,
    name: session.user.name ?? "",
    username: session.user.username,
    role: session.user.role,
  };
}

export async function requireUser(redirectTo = "/login"): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) redirect(redirectTo);
  return user;
}

export async function requireRole(roles: Role[], redirectTo = "/login"): Promise<SessionUser> {
  const user = await requireUser(redirectTo);
  if (!roles.includes(user.role)) redirect("/403");
  return user;
}

/** เจ้าของร้านและแอดมินเห็นหลังบ้านได้ทั้งคู่ แต่เมนูต่างกัน */
export const STAFF_ROLES: Role[] = ["OWNER", "ADMIN"];

export function roleLabel(role: Role): string {
  return role === "ADMIN" ? "ผู้ดูแลระบบ" : role === "OWNER" ? "เจ้าของร้าน" : "ลูกค้า";
}

export function homeForRole(role: Role): string {
  return role === "ADMIN" ? "/admin" : role === "OWNER" ? "/owner" : "/me";
}
