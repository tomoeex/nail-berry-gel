"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormMessage, SubmitButton, TextField } from "@/components/ui/form-controls";
import { loginAction } from "@/server/actions/auth-actions";
import { idleState } from "@/server/actions/types";

export function LoginForm({
  justRegistered,
  next,
}: {
  justRegistered?: boolean;
  next?: string;
}) {
  const [state, formAction] = useActionState(loginAction, idleState);

  return (
    <form action={formAction} className="nb-card p-6" aria-labelledby="login-heading">
      <h1 id="login-heading" className="nb-display text-3xl">
        เข้าสู่ระบบ
      </h1>
      <p className="mt-1 mb-5 text-sm text-nb-muted">
        ขั้นตอนที่ 1 จาก 2 — ระบบจะส่งรหัส OTP เพื่อยืนยันตัวตนอีกครั้ง
      </p>

      {justRegistered ? (
        <p className="mb-4 border-2 border-nb-blue bg-nb-blue/10 px-3 py-2 text-sm font-semibold text-nb-blue-dark">
          สมัครสมาชิกเรียบร้อยแล้ว เข้าสู่ระบบได้เลย
        </p>
      ) : null}

      {next?.startsWith("/booking") ? (
        <p className="mb-4 border-l-4 border-nb-red bg-nb-yellow-soft px-3 py-2 text-sm">
          ต้องเข้าสู่ระบบก่อนจองคิว เพื่อให้ร้านติดต่อกลับและเก็บประวัติการจองให้คุณได้
        </p>
      ) : null}

      {next ? <input type="hidden" name="next" value={next} /> : null}

      <FormMessage state={state} />

      <TextField
        label="ชื่อผู้ใช้"
        name="username"
        autoComplete="username"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        required
        error={state.fieldErrors?.username}
      />
      <TextField
        label="รหัสผ่าน"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        error={state.fieldErrors?.password}
      />

      <SubmitButton pendingLabel="กำลังตรวจสอบ...">ถัดไป: ขอรหัส OTP</SubmitButton>

      <p className="mt-4 text-center text-sm">
        ยังไม่มีบัญชี?{" "}
        <Link
          href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"}
          className="font-semibold underline decoration-nb-red decoration-2"
        >
          สมัครสมาชิก
        </Link>
      </p>
    </form>
  );
}
