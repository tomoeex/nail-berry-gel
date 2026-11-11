"use client";

import { useState } from "react";
import { ActionForm } from "@/components/ui/action-controls";
import { adjustPointsAction } from "@/server/actions/point-actions";

/** ปรับแต้มให้ลูกค้ารายคน เช่น ย้ายแต้มเดิมจากบัตรสะสมแต้มทาง LINE */
export function PointAdjustForm({ custId, name }: { custId: string; name: string }) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button type="button" className="nb-btn nb-btn-quiet" onClick={() => setOpen(true)}>
        ปรับแต้ม
      </button>
    );
  }

  return (
    <ActionForm
      className="mt-2 w-full max-w-sm border border-nb-border bg-nb-paper p-3"
      successFallback="ปรับแต้มเรียบร้อย"
      run={(formData) => adjustPointsAction(undefined as never, formData)}
    >
      <input type="hidden" name="custId" value={custId} />

      <p className="nb-label">ปรับแต้มของ {name}</p>

      <div className="flex flex-wrap items-end gap-2">
        <div>
          <label className="nb-label" htmlFor={`points-${custId}`}>
            จำนวนแต้ม (ใส่ลบเพื่อหัก)
          </label>
          <input
            id={`points-${custId}`}
            name="points"
            type="number"
            inputMode="numeric"
            defaultValue={1}
            className="nb-input w-32"
            required
          />
        </div>
        <div className="min-w-48 flex-1">
          <label className="nb-label" htmlFor={`note-${custId}`}>
            เหตุผล
          </label>
          <input
            id={`note-${custId}`}
            name="note"
            className="nb-input"
            defaultValue="ย้ายแต้มสะสมเดิมจากบัตร LINE"
            maxLength={200}
            required
          />
        </div>
      </div>

      <div className="mt-3 flex gap-2">
        <button type="submit" className="nb-btn nb-btn-blue nb-btn-sm">
          บันทึกแต้ม
        </button>
        <button type="button" className="nb-btn nb-btn-quiet" onClick={() => setOpen(false)}>
          ปิด
        </button>
      </div>
    </ActionForm>
  );
}
