"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import type { ActionState } from "@/server/actions/types";

/**
 * แจ้งผลการทำรายการแบบลอยมุมจอ
 * จำเป็นเพราะหลายปุ่ม (อนุมัติคิว ยืนยันสลิป ยกเลิกคิว) ทำให้รายการนั้นหายไปจากหน้าจอทันที
 * ถ้าไม่มีตัวแจ้งที่อยู่นอกรายการ ผู้ใช้จะกดแล้วไม่เห็นอะไรเลย
 */

type ToastTone = "success" | "error";

interface ToastItem {
  id: number;
  text: string;
  tone: ToastTone;
}

interface ToastApi {
  show: (text: string, tone?: ToastTone) => void;
  /** แสดงผลจาก ActionState ที่ server action ส่งกลับมา */
  fromState: (state: ActionState | void, fallback?: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const show = useCallback((text: string, tone: ToastTone = "success") => {
    if (!text) return;
    const id = Date.now() + Math.random();
    setItems((current) => [...current, { id, text, tone }]);
    setTimeout(() => setItems((current) => current.filter((item) => item.id !== id)), 5000);
  }, []);

  const api = useMemo<ToastApi>(
    () => ({
      show,
      fromState: (state, fallback = "ทำรายการเรียบร้อย") => {
        if (!state) return show(fallback);
        if (state.ok === false) return show(state.error ?? "ทำรายการไม่สำเร็จ", "error");
        return show(state.message ?? fallback);
      },
    }),
    [show],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4"
      >
        {items.map((item) => (
          <div
            key={item.id}
            className={cn(
              "pointer-events-auto flex w-full max-w-sm items-start gap-3 border-2 border-nb-line px-4 py-3 text-sm font-medium shadow-[4px_4px_0_var(--color-nb-line)]",
              item.tone === "error" ? "bg-nb-red text-white" : "bg-nb-yellow text-nb-ink",
            )}
          >
            <span aria-hidden="true" className="font-semibold">
              {item.tone === "error" ? "✕" : "✓"}
            </span>
            <span className="flex-1 leading-relaxed">{item.text}</span>
            <button
              type="button"
              aria-label="ปิดข้อความแจ้งเตือน"
              className="font-semibold opacity-70 hover:opacity-100"
              onClick={() => setItems((current) => current.filter((i) => i.id !== item.id))}
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast ต้องอยู่ภายใน ToastProvider");
  return context;
}
