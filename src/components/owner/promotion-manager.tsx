"use client";

import { useActionState, useEffect, useState } from "react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ImagePicker } from "@/components/ui/image-picker";
import {
  FormMessage,
  SelectField,
  SubmitButton,
  TextAreaField,
  TextField,
} from "@/components/ui/form-controls";
import { formatThaiDate, toISODate } from "@/lib/datetime";
import { cn, formatBaht } from "@/lib/utils";
import {
  deletePromotionAction,
  savePromotionAction,
  togglePromotionAction,
} from "@/server/actions/catalog-actions";
import { idleState } from "@/server/actions/types";
import type { PromotionRow } from "@/server/db/types";

/** เพิ่ม / แก้ไข / เปิด-ปิด โปรโมชัน (ใช้ร่วมกันทั้งเจ้าของร้านและแอดมิน) */
export function PromotionManager({ promotions }: { promotions: PromotionRow[] }) {
  const [editing, setEditing] = useState<PromotionRow | null>(null);
  const [state, formAction] = useActionState(savePromotionAction, idleState);

  // ปิดโหมดแก้ไขและล้างฟอร์มเมื่อบันทึกสำเร็จ
  useEffect(() => {
    if (state.ok) setEditing(null);
  }, [state]);

  const today = toISODate(new Date());

  return (
    <div className="grid gap-5 lg:grid-cols-[22rem_1fr]">
      <form key={editing?.promoId ?? "new"} action={formAction} className="nb-card h-fit p-4 sm:p-5">
        <h2 className="text-lg font-semibold">
          {editing ? "แก้ไขโปรโมชัน" : "เพิ่มโปรโมชันใหม่"}
        </h2>
        <div className="nb-rule mt-2 mb-4 w-12" />

        <FormMessage state={state} />
        {editing ? <input type="hidden" name="promoId" value={editing.promoId} /> : null}

        <TextField
          label="ชื่อโปรโมชัน"
          name="title"
          defaultValue={editing?.title ?? ""}
          placeholder="เช่น ลด 20% ต่อเล็บ PVC"
          required
          error={state.fieldErrors?.title}
        />
        <TextAreaField
          label="รายละเอียด"
          name="description"
          rows={2}
          defaultValue={editing?.description ?? ""}
          error={state.fieldErrors?.description}
        />

        <div className="grid grid-cols-2 gap-3">
          <SelectField
            label="รูปแบบส่วนลด"
            name="discountType"
            defaultValue={editing?.discountType ?? "PERCENT"}
            error={state.fieldErrors?.discountType}
          >
            <option value="PERCENT">เปอร์เซ็นต์ (%)</option>
            <option value="AMOUNT">จำนวนเงิน (บาท)</option>
          </SelectField>
          <TextField
            label="ค่าส่วนลด"
            name="discountValue"
            type="number"
            inputMode="numeric"
            min={1}
            defaultValue={editing?.discountValue ?? 10}
            required
            error={state.fieldErrors?.discountValue}
          />
        </div>

        <TextField
          label="โค้ดส่วนลด (ไม่บังคับ)"
          name="code"
          defaultValue={editing?.code ?? ""}
          placeholder="PVC20"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          error={state.fieldErrors?.code}
        />

        <div className="grid grid-cols-2 gap-3">
          <TextField
            label="เริ่มวันที่"
            name="startDate"
            type="date"
            defaultValue={editing ? toISODate(editing.startDate) : today}
            required
            error={state.fieldErrors?.startDate}
          />
          <TextField
            label="ถึงวันที่"
            name="endDate"
            type="date"
            defaultValue={editing ? toISODate(editing.endDate) : today}
            required
            error={state.fieldErrors?.endDate}
          />
        </div>

        <ImagePicker
          name="bannerUrl"
          label="รูปแบนเนอร์โปรโมชัน (ไม่บังคับ)"
          hint="ถ้าไม่ใส่ ระบบจะใช้รูปผลงานของร้านแทน แนะนำรูปแนวนอน"
          className="mb-4"
        />

        <label className="mb-4 flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            name="isActive"
            defaultChecked={editing?.isActive ?? true}
            className="size-5 accent-nb-red"
          />
          เปิดให้ลูกค้าเลือกใช้ทันที
        </label>

        <SubmitButton pendingLabel="กำลังบันทึก...">
          {editing ? "บันทึกการแก้ไข" : "เพิ่มโปรโมชัน"}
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
        <h2 className="text-lg font-semibold">โปรโมชันทั้งหมด ({promotions.length})</h2>
        <div className="nb-rule mt-2 mb-3 w-16" />

        {promotions.length === 0 ? (
          <p className="nb-card-flat p-6 text-center text-sm text-nb-muted">
            ยังไม่มีโปรโมชัน เพิ่มรายการแรกได้จากฟอร์มด้านซ้าย
          </p>
        ) : (
          <ul className="space-y-3">
            {promotions.map((promo) => (
              <li
                key={promo.promoId}
                className={cn("nb-card-flat p-4", !promo.isActive && "opacity-60")}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold">{promo.title}</h3>
                    <p className="text-sm text-nb-muted">{promo.description}</p>
                    <p className="mt-1 text-xs text-nb-muted">
                      {formatThaiDate(promo.startDate)} - {formatThaiDate(promo.endDate)}
                      {promo.code ? ` · โค้ด ${promo.code}` : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="nb-chip bg-nb-yellow">
                      {promo.discountType === "PERCENT"
                        ? `ลด ${promo.discountValue}%`
                        : `ลด ${formatBaht(promo.discountValue)}`}
                    </span>
                    <p className="mt-2 text-xs font-semibold">
                      {promo.isActive ? "เปิดใช้งาน" : "ปิดใช้งาน"}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(promo)}
                    className="nb-btn nb-btn-quiet"
                  >
                    แก้ไข
                  </button>
                  <ConfirmDialog
                    trigger={promo.isActive ? "ปิดใช้งาน" : "เปิดใช้งาน"}
                    title={promo.isActive ? "ปิดใช้โปรโมชันนี้?" : "เปิดใช้โปรโมชันนี้?"}
                    description="ลูกค้าจะเห็นหรือไม่เห็นโปรโมชันนี้ในหน้าจองทันที"
                    onConfirm={() => togglePromotionAction(promo.promoId, !promo.isActive)}
                  />
                  <ConfirmDialog
                    trigger="ลบ"
                    title="ลบโปรโมชันนี้?"
                    description="หากโปรโมชันถูกใช้ไปแล้ว ระบบจะปิดการใช้งานแทนการลบเพื่อรักษาประวัติการจอง"
                    confirmLabel="ลบโปรโมชัน"
                    onConfirm={() => deletePromotionAction(promo.promoId)}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
