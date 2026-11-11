"use client";

import { useActionState, useEffect, useState } from "react";
import { FormMessage, SubmitButton, TextField } from "@/components/ui/form-controls";
import { saveStaffAction } from "@/server/actions/catalog-actions";
import { idleState } from "@/server/actions/types";
import { cn } from "@/lib/utils";
import type { StaffRow } from "@/server/db/types";

export function StaffManager({ staff }: { staff: StaffRow[] }) {
  const [editing, setEditing] = useState<StaffRow | null>(null);
  const [state, formAction] = useActionState(saveStaffAction, idleState);

  // ปิดโหมดแก้ไขและล้างฟอร์มเมื่อบันทึกสำเร็จ
  useEffect(() => {
    if (state.ok) setEditing(null);
  }, [state]);

  return (
    <div className="grid gap-5 lg:grid-cols-[22rem_1fr]">
      <form key={editing?.staffId ?? "new"} action={formAction} className="nb-card h-fit p-4 sm:p-5">
        <h2 className="text-lg font-semibold">{editing ? "แก้ไขข้อมูลช่าง" : "เพิ่มช่างใหม่"}</h2>
        <div className="nb-rule mt-2 mb-4 w-12" />

        <FormMessage state={state} />
        {editing ? <input type="hidden" name="staffId" value={editing.staffId} /> : null}

        <TextField
          label="ชื่อช่าง"
          name="staffName"
          defaultValue={editing?.staffName ?? ""}
          required
          error={state.fieldErrors?.staffName}
        />
        <TextField
          label="ประเภททักษะ"
          name="type"
          defaultValue={editing?.type ?? "Hard Skill"}
          hint="เช่น Hard Skill หรือ Soft Skill"
          required
          error={state.fieldErrors?.type}
        />
        <TextField
          label="หมวดหมู่ทักษะ"
          name="category"
          defaultValue={editing?.category ?? ""}
          placeholder="เช่น เพ้นท์ลาย / ต่อเล็บ PVC"
          required
          error={state.fieldErrors?.category}
        />

        <div className="grid grid-cols-2 gap-3">
          <TextField
            label="เริ่มงาน"
            name="workStart"
            type="time"
            step={1800}
            defaultValue={editing?.workStart ?? "10:00"}
            required
            error={state.fieldErrors?.workStart}
          />
          <TextField
            label="เลิกงาน"
            name="workEnd"
            type="time"
            step={1800}
            defaultValue={editing?.workEnd ?? "16:00"}
            required
            error={state.fieldErrors?.workEnd}
          />
        </div>

        <label className="mb-4 flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            name="isActive"
            defaultChecked={editing?.isActive ?? true}
            className="size-5 accent-nb-red"
          />
          พร้อมรับคิว
        </label>

        <SubmitButton pendingLabel="กำลังบันทึก...">
          {editing ? "บันทึกการแก้ไข" : "เพิ่มช่าง"}
        </SubmitButton>

        {editing ? (
          <button
            type="button"
            onClick={() => setEditing(null)}
            className="nb-btn nb-btn-quiet mt-2 w-full"
          >
            ยกเลิกการแก้ไข
          </button>
        ) : null}
      </form>

      <section>
        <h2 className="text-lg font-semibold">ช่างทั้งหมด ({staff.length})</h2>
        <div className="nb-rule mt-2 mb-3 w-16" />
        <ul className="space-y-3">
          {staff.map((person) => (
            <li
              key={person.staffId}
              className={cn("nb-card-flat p-4", !person.isActive && "opacity-60")}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold">{person.staffName}</h3>
                  <p className="text-sm text-nb-muted">
                    {person.type} · {person.category}
                  </p>
                  <p className="text-xs text-nb-muted">
                    เวลาทำงาน {person.workStart} - {person.workEnd} น.
                  </p>
                </div>
                <div className="text-right">
                  <span className={cn("nb-chip", person.isActive ? "bg-nb-blue text-white" : "bg-nb-soft")}>
                    {person.isActive ? "พร้อมรับคิว" : "พักงาน"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditing(person)}
                    className="nb-btn nb-btn-quiet mt-2"
                  >
                    แก้ไข
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
