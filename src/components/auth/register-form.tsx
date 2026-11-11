"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormMessage, SubmitButton, TextField } from "@/components/ui/form-controls";
import { registerAction } from "@/server/actions/auth-actions";
import { idleState } from "@/server/actions/types";

export function RegisterForm({ next }: { next?: string }) {
  const [state, formAction] = useActionState(registerAction, idleState);

  return (
    <form action={formAction} className="nb-card p-6" aria-labelledby="register-heading">
      <h1 id="register-heading" className="nb-display text-3xl">
        สมัครสมาชิก
      </h1>
      <p className="mt-1 mb-5 text-sm text-nb-muted">
        สมัครครั้งเดียว ใช้จองคิว ดูประวัติการใช้บริการ และแชตกับร้านได้ทันที
      </p>

      {next ? <input type="hidden" name="next" value={next} /> : null}

      <FormMessage state={state} />

      <TextField
        label="ชื่อ-นามสกุล"
        name="name"
        autoComplete="name"
        required
        error={state.fieldErrors?.name}
      />
      <TextField
        label="ชื่อผู้ใช้"
        name="username"
        hint="ใช้ a-z 0-9 . _ - อย่างน้อย 4 ตัวอักษร"
        autoComplete="username"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        minLength={4}
        required
        error={state.fieldErrors?.username}
      />
      <TextField
        label="เบอร์โทรศัพท์"
        name="phone"
        type="tel"
        inputMode="numeric"
        autoComplete="tel"
        hint="ใช้รับรหัส OTP ตอนเข้าสู่ระบบ"
        pattern="0\d{8,9}"
        required
        error={state.fieldErrors?.phone}
      />
      <TextField
        label="อีเมล (ไม่บังคับ)"
        name="email"
        type="email"
        autoComplete="email"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        error={state.fieldErrors?.email}
      />
      <TextField
        label="รหัสผ่าน"
        name="password"
        type="password"
        autoComplete="new-password"
        hint="อย่างน้อย 8 ตัวอักษร"
        minLength={8}
        required
        error={state.fieldErrors?.password}
      />
      <TextField
        label="ยืนยันรหัสผ่าน"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        required
        error={state.fieldErrors?.confirmPassword}
      />

      <SubmitButton pendingLabel="กำลังสมัคร...">สมัครสมาชิก</SubmitButton>

      <p className="mt-4 text-center text-sm">
        มีบัญชีอยู่แล้ว?{" "}
        <Link href="/login" className="font-semibold underline decoration-nb-red decoration-2">
          เข้าสู่ระบบ
        </Link>
      </p>
    </form>
  );
}
