"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormMessage, SubmitButton, TextField } from "@/components/ui/form-controls";
import { resendOtpAction, verifyOtpAction } from "@/server/actions/auth-actions";
import { idleState } from "@/server/actions/types";

export function OtpForm({ devCode, maskedTarget }: { devCode?: string; maskedTarget?: string }) {
  const [state, formAction] = useActionState(verifyOtpAction, idleState);
  const [resendState, resendAction] = useActionState(
    async () => resendOtpAction(),
    idleState,
  );

  const shownCode = resendState.hint ?? devCode;

  return (
    <div className="nb-card p-6">
      <h1 className="nb-display text-3xl">ยืนยันตัวตน (2FA)</h1>
      <p className="mt-1 mb-5 text-sm text-nb-muted">
        ขั้นตอนที่ 2 จาก 2 — กรอกรหัส 6 หลักที่ส่งไปยัง{maskedTarget ?? "เบอร์โทรที่ลงทะเบียนไว้"}
      </p>

      {shownCode ? (
        <p className="mb-4 border-2 border-nb-yellow bg-nb-yellow/30 px-3 py-2 text-sm">
          โหมดพัฒนา: รหัส OTP ของคุณคือ{" "}
          <strong className="font-mono tracking-[0.3em]">{shownCode}</strong>
        </p>
      ) : null}

      <FormMessage state={state} />
      {resendState.message ? (
        <p className="mb-4 text-sm font-semibold text-nb-blue-dark">{resendState.message}</p>
      ) : null}

      <form action={formAction}>
        <TextField
          label="รหัส OTP"
          name="code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoCorrect="off"
          spellCheck={false}
          maxLength={6}
          pattern="\d{6}"
          placeholder="______"
          className="text-center text-2xl tracking-[0.5em]"
          required
          error={state.fieldErrors?.code}
        />
        <SubmitButton pendingLabel="กำลังยืนยัน...">ยืนยันและเข้าสู่ระบบ</SubmitButton>
      </form>

      <form action={resendAction} className="mt-3">
        <button type="submit" className="w-full text-center text-sm font-semibold underline">
          ขอรหัสใหม่อีกครั้ง
        </button>
      </form>

      <p className="mt-4 text-center text-sm">
        <Link href="/login" className="font-semibold underline decoration-nb-red decoration-2">
          กลับไปหน้าเข้าสู่ระบบ
        </Link>
      </p>
    </div>
  );
}
