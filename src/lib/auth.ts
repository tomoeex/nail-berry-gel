import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { getCustomer, logSecurity, verifyOtp } from "@/server/services/accounts";
import type { Role } from "@/server/db/types";

/**
 * Auth.js (NextAuth) — ขอบเขตเชิงเทคนิคข้อ 2 และ 6
 * ขั้นตอนเข้าสู่ระบบ 2 ชั้น (2FA):
 *   1) ตรวจ username + password  -> ออกรหัส OTP และตั้งคุกกี้ชั่วคราว (custId)
 *   2) ตรวจ OTP ที่ provider นี้  -> ออก session JWT พร้อมบทบาทผู้ใช้
 * client ไม่เคยเป็นผู้กำหนด custId เอง ค่ามาจากคุกกี้ httpOnly ฝั่งเซิร์ฟเวอร์เท่านั้น
 */

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      username: string;
      role: Role;
    } & DefaultSession["user"];
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt", maxAge: 60 * 60 * 8 },
  pages: { signIn: "/login" },
  trustHost: true,
  providers: [
    Credentials({
      name: "otp",
      credentials: {
        custId: { label: "custId", type: "text" },
        code: { label: "OTP", type: "text" },
      },
      async authorize(credentials) {
        const custId = String(credentials?.custId ?? "");
        const code = String(credentials?.code ?? "");
        if (!custId || !/^\d{6}$/.test(code)) return null;

        const customer = await getCustomer(custId);
        if (!customer || !customer.isActive) return null;

        const valid = await verifyOtp(custId, code, "LOGIN");
        await logSecurity({
          custId,
          username: customer.username,
          action: valid ? "LOGIN_SUCCESS" : "OTP_FAILED",
          detail: valid ? "ยืนยัน OTP สำเร็จ" : "รหัส OTP ไม่ถูกต้องหรือหมดอายุ",
          success: valid,
        });
        if (!valid) return null;

        return {
          id: customer.custId,
          name: customer.name,
          email: customer.email ?? undefined,
          username: customer.username,
          role: customer.role,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.username = (user as { username?: string }).username;
        token.role = (user as { role?: Role }).role;
      }
      return token;
    },
    async session({ session, token }) {
      session.user.id = String(token.sub);
      session.user.username = String(token.username ?? "");
      session.user.role = (token.role as Role) ?? "CUSTOMER";
      return session;
    },
  },
});
