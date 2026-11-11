import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";
import { DEMO_CREDENTIALS } from "@/server/db/seed-data";
import { HAS_DATABASE } from "@/server/db";

export const metadata: Metadata = { title: "เข้าสู่ระบบ" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ registered?: string; next?: string }>;
}) {
  const params = await searchParams;

  return (
    <>
      <LoginForm justRegistered={params.registered === "1"} next={params.next} />

      {!HAS_DATABASE ? (
        <section className="nb-card-flat mt-4 p-4 text-xs">
          <p className="nb-label">บัญชีสำหรับทดลองใช้ (โหมด DEMO)</p>
          <ul className="space-y-1">
            {DEMO_CREDENTIALS.map((item) => (
              <li key={item.username} className="flex justify-between gap-2">
                <span>{item.role}</span>
                <span className="font-mono">
                  {item.username} / {item.password}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-nb-muted">
            โหมดนี้จะแสดงรหัส OTP บนหน้าจอให้ทันที เพราะยังไม่ได้ตั้งค่าช่องทางส่ง SMS
          </p>
        </section>
      ) : null}
    </>
  );
}
