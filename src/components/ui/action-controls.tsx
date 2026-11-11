"use client";

import { useState, useTransition } from "react";
import { useToast } from "./toast";
import { cn } from "@/lib/utils";
import type { ActionState } from "@/server/actions/types";

/**
 * ปุ่มและฟอร์มสำหรับคำสั่งที่ทำแล้วรายการนั้นหายไปจากหน้าจอ
 * (อนุมัติคิว ยืนยันสลิป ปิดงาน ยกเลิกคิว เปลี่ยนสิทธิ์ ฯลฯ)
 * ผลลัพธ์จะเด้งเป็น toast ที่อยู่นอกรายการ ผู้ใช้จึงเห็นเสมอว่าสำเร็จหรือไม่
 */

interface ActionButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  run: () => Promise<ActionState | void>;
  pendingLabel?: string;
  successFallback?: string;
}

export function ActionButton({
  run,
  children,
  className,
  pendingLabel = "กำลังดำเนินการ...",
  successFallback,
  ...rest
}: ActionButtonProps) {
  const toast = useToast();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      className={cn("nb-btn", className)}
      disabled={pending || rest.disabled}
      onClick={() =>
        startTransition(async () => {
          try {
            toast.fromState(await run(), successFallback);
          } catch {
            toast.show("เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง", "error");
          }
        })
      }
      {...rest}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}

interface ActionFormProps {
  run: (formData: FormData) => Promise<ActionState | void>;
  children: React.ReactNode;
  className?: string;
  successFallback?: string;
  /** ล้างค่าในฟอร์มเมื่อทำรายการสำเร็จ */
  resetOnSuccess?: boolean;
}

export function ActionForm({
  run,
  children,
  className,
  successFallback,
  resetOnSuccess,
}: ActionFormProps) {
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className={className}
      action={async (formData) => {
        try {
          const result = await run(formData);
          if (result && result.ok === false) {
            setError(result.error ?? "ทำรายการไม่สำเร็จ");
            toast.show(result.error ?? "ทำรายการไม่สำเร็จ", "error");
            return;
          }
          setError(null);
          toast.fromState(result, successFallback);
          if (resetOnSuccess) {
            document.activeElement instanceof HTMLElement && document.activeElement.blur();
          }
        } catch {
          toast.show("เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง", "error");
        }
      }}
    >
      {children}
      {error ? (
        <p role="alert" className="nb-error">
          {error}
        </p>
      ) : null}
    </form>
  );
}
