"use client";

import { useId, useRef, useState, useTransition } from "react";
import { useToast } from "./toast";
import { cn } from "@/lib/utils";
import type { ActionState } from "@/server/actions/types";

interface ConfirmDialogProps {
  trigger: string;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  triggerClassName?: string;
  tone?: "neutral" | "danger";
  onConfirm: () => Promise<ActionState | void>;
}

/**
 * ยืนยันการทำรายการด้วย <dialog> ของเบราว์เซอร์
 * - showModal() ให้ focus trap, inert, ::backdrop และปิดด้วย Esc มาเอง
 * - closedby="any" เพิ่มการคลิกนอกกล่องเพื่อปิด (เบราว์เซอร์เก่ายังปิดด้วย Esc ได้)
 */
export function ConfirmDialog({
  trigger,
  title,
  description,
  confirmLabel = "ยืนยัน",
  cancelLabel = "ยกเลิก",
  triggerClassName,
  tone = "neutral",
  onConfirm,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <>
      <button
        type="button"
        className={cn("nb-btn nb-btn-quiet", triggerClassName)}
        onClick={() => dialogRef.current?.showModal()}
      >
        {trigger}
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={headingId}
        closedby="any"
        className="nb-card m-auto w-[min(28rem,92vw)] p-6"
      >
        <h2 id={headingId} className="text-lg font-semibold">
          {title}
        </h2>
        {description ? <p className="mt-2 text-sm text-nb-muted">{description}</p> : null}
        {error ? (
          <p role="alert" className="nb-error mt-2">
            {error}
          </p>
        ) : null}

        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <form method="dialog">
            <button type="submit" className="nb-btn nb-btn-ghost nb-btn-sm" autoFocus>
              {cancelLabel}
            </button>
          </form>
          <button
            type="button"
            disabled={pending}
            className={cn("nb-btn nb-btn-sm", tone === "danger" ? "nb-btn-red" : "nb-btn-blue")}
            onClick={() =>
              startTransition(async () => {
                try {
                  const result = await onConfirm();
                  if (result && result.ok === false) {
                    setError(result.error ?? "ทำรายการไม่สำเร็จ");
                    return;
                  }
                  setError(null);
                  dialogRef.current?.close();
                  toast.fromState(result);
                } catch {
                  setError("เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง");
                }
              })
            }
          >
            {pending ? "กำลังดำเนินการ..." : confirmLabel}
          </button>
        </div>
      </dialog>
    </>
  );
}
