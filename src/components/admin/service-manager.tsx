"use client";

import { useActionState, useEffect, useState } from "react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ImagePicker } from "@/components/ui/image-picker";
import {
  FormMessage,
  SubmitButton,
  TextAreaField,
  TextField,
} from "@/components/ui/form-controls";
import { cn, formatBaht } from "@/lib/utils";
import { deleteServiceAction, saveServiceAction } from "@/server/actions/catalog-actions";
import { idleState } from "@/server/actions/types";
import type { ServiceRow } from "@/server/db/types";

/** 2.0 Master Data: เพิ่ม ลบ แก้ไข บริการและอัตราค่าบริการ (Price List) */
export function ServiceManager({ services }: { services: ServiceRow[] }) {
  const [editing, setEditing] = useState<ServiceRow | null>(null);
  const [state, formAction] = useActionState(saveServiceAction, idleState);

  // ปิดโหมดแก้ไขและล้างฟอร์มเมื่อบันทึกสำเร็จ
  useEffect(() => {
    if (state.ok) setEditing(null);
  }, [state]);

  return (
    <div className="grid gap-5 lg:grid-cols-[22rem_1fr]">
      <form
        key={editing?.serviceId ?? "new"}
        action={formAction}
        className="nb-card h-fit p-4 sm:p-5"
      >
        <h2 className="text-lg font-semibold">{editing ? "แก้ไขบริการ" : "เพิ่มบริการใหม่"}</h2>
        <div className="nb-rule mt-2 mb-4 w-12" />

        <FormMessage state={state} />
        {editing ? <input type="hidden" name="serviceId" value={editing.serviceId} /> : null}

        <TextField
          label="ชื่อบริการ"
          name="serviceName"
          defaultValue={editing?.serviceName ?? ""}
          required
          error={state.fieldErrors?.serviceName}
        />
        <TextField
          label="หมวดหมู่"
          name="category"
          defaultValue={editing?.category ?? ""}
          placeholder="เช่น ทาสีเจล / ต่อเล็บ / สปา"
          required
          error={state.fieldErrors?.category}
        />

        <div className="grid grid-cols-2 gap-3">
          <TextField
            label="ราคา (บาท)"
            name="servicePrice"
            type="number"
            inputMode="numeric"
            min={0}
            defaultValue={editing?.servicePrice ?? 0}
            required
            error={state.fieldErrors?.servicePrice}
          />
          <TextField
            label="เวลา (นาที)"
            name="durationMin"
            type="number"
            inputMode="numeric"
            min={15}
            step={15}
            defaultValue={editing?.durationMin ?? 60}
            required
            error={state.fieldErrors?.durationMin}
          />
        </div>

        <TextField
          label="ค่าบริการเพิ่มเติมต่อเล็บ (บาท)"
          name="extraCharge"
          type="number"
          inputMode="numeric"
          min={0}
          defaultValue={editing?.extraCharge ?? 0}
          hint="ใช้กับลายพิเศษ เช่น เพ้นท์ลายเพิ่ม"
          error={state.fieldErrors?.extraCharge}
        />

        <TextAreaField
          label="รายละเอียด"
          name="description"
          rows={2}
          defaultValue={editing?.description ?? ""}
          error={state.fieldErrors?.description}
        />

        <ImagePicker
          name="imageUrl"
          label="รูปหลักของบริการ"
          hint="ใช้บนการ์ดในหน้ารายการบริการ"
          className="mb-4"
        />

        <fieldset className="mb-4">
          <legend className="nb-label">รูปเพิ่มเติม (แสดงในหน้ารายละเอียด)</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            <ImagePicker name="gallery" label="รูปที่ 2" hint="ไม่บังคับ" />
            <ImagePicker name="gallery" label="รูปที่ 3" hint="ไม่บังคับ" />
            <ImagePicker name="gallery" label="รูปที่ 4" hint="ไม่บังคับ" />
          </div>
        </fieldset>

        <label className="mb-4 flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            name="isActive"
            defaultChecked={editing?.isActive ?? true}
            className="size-5 accent-nb-red"
          />
          เปิดให้จองบริการนี้
        </label>

        <SubmitButton pendingLabel="กำลังบันทึก...">
          {editing ? "บันทึกการแก้ไข" : "เพิ่มบริการ"}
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
        <h2 className="mb-3 text-lg font-semibold">
          รายการบริการทั้งหมด ({services.length})
        </h2>
        <div className="nb-table-wrap">
        <table className="nb-table min-w-[34rem]">
          <thead>
            <tr>
              <th scope="col">
                ชื่อบริการ
              </th>
              <th scope="col">
                หมวดหมู่
              </th>
              <th scope="col" className="px-4 py-2 text-right">
                ราคา
              </th>
              <th scope="col" className="px-4 py-2 text-right">
                จัดการ
              </th>
            </tr>
          </thead>
          <tbody>
            {services.map((service) => (
              <tr
                key={service.serviceId}
                className={cn("border-t border-nb-border", !service.isActive && "opacity-55")}
              >
                <th scope="row" className="font-semibold">
                  {service.serviceName}
                  <span className="block text-xs font-normal text-nb-muted">
                    {service.durationMin} นาที
                    {service.isActive ? "" : " · ปิดการใช้งาน"}
                  </span>
                </th>
                <td>
                  <span className="nb-chip bg-nb-blue text-white">{service.category}</span>
                </td>
                <td className="text-right font-semibold whitespace-nowrap">
                  {formatBaht(service.servicePrice)}
                </td>
                <td>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditing(service)}
                      className="nb-btn nb-btn-quiet"
                    >
                      แก้ไขราคา
                    </button>
                    <ConfirmDialog
                      trigger="ลบ"
                      title="ลบบริการนี้?"
                      description="ถ้าบริการนี้มีประวัติการจองอยู่แล้ว ระบบจะปิดการใช้งานแทนการลบ เพื่อให้รายงานย้อนหลังยังถูกต้อง"
                      confirmLabel="ลบบริการ"
                      onConfirm={() => deleteServiceAction(service.serviceId)}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </section>
    </div>
  );
}
