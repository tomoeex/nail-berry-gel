"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton, TextField } from "@/components/ui/form-controls";
import { saveShopProfileAction } from "@/server/actions/catalog-actions";
import { idleState } from "@/server/actions/types";
import type { ShopProfileRow } from "@/server/db/types";

export function ShopProfileForm({ shop }: { shop: ShopProfileRow }) {
  const [state, formAction] = useActionState(saveShopProfileAction, idleState);

  return (
    <form action={formAction} className="nb-card max-w-2xl p-5">
      <FormMessage state={state} />

      <TextField
        label="ชื่อร้าน"
        name="shopName"
        defaultValue={shop.shopName}
        required
        error={state.fieldErrors?.shopName}
      />
      <TextField
        label="สโลแกน"
        name="tagline"
        defaultValue={shop.tagline ?? ""}
        error={state.fieldErrors?.tagline}
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          label="วันเปิดทำการ"
          name="openDays"
          defaultValue={shop.openDays}
          required
          error={state.fieldErrors?.openDays}
        />
        <TextField
          label="วันหยุด"
          name="closedDays"
          defaultValue={shop.closedDays}
          hint="ระบบจะปิดไม่ให้จองในวันนี้อัตโนมัติ"
          required
          error={state.fieldErrors?.closedDays}
        />
        <TextField
          label="เวลาเปิด"
          name="openTime"
          type="time"
          step={1800}
          defaultValue={shop.openTime}
          required
          error={state.fieldErrors?.openTime}
        />
        <TextField
          label="เวลาปิด"
          name="closeTime"
          type="time"
          step={1800}
          defaultValue={shop.closeTime}
          hint="ช่วงเวลาจองจะถูกสร้างจากเวลาเปิด-ปิดนี้"
          required
          error={state.fieldErrors?.closeTime}
        />
      </div>

      <TextField
        label="ที่ตั้ง"
        name="address"
        defaultValue={shop.address}
        hint="ใช้เป็นข้อความค้นหาของแผนที่ที่ฝังในหน้าแรกและหน้าติดต่อ"
        required
        error={state.fieldErrors?.address}
      />
      <TextField
        label="จุดสังเกต"
        name="addressNote"
        defaultValue={shop.addressNote ?? ""}
        placeholder="เช่น ภายใน The Terrace (คลอง 6)"
        error={state.fieldErrors?.addressNote}
      />
      <TextField
        label="ลิงก์ Google Maps"
        name="mapUrl"
        type="url"
        defaultValue={shop.mapUrl ?? ""}
        hint="ลิงก์สำหรับปุ่มนำทาง"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        error={state.fieldErrors?.mapUrl}
      />
      <TextField
        label="ลิงก์ LINE ของร้าน"
        name="lineUrl"
        type="url"
        defaultValue={shop.lineUrl ?? ""}
        hint="ใช้เป็นช่องทางติดต่อสำรอง (ระบบสะสมแต้มย้ายมาอยู่ในเว็บแล้ว)"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        error={state.fieldErrors?.lineUrl}
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          label="อินสตาแกรม"
          name="instagram"
          defaultValue={shop.instagram ?? ""}
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          error={state.fieldErrors?.instagram}
        />
        <TextField
          label="เบอร์โทรร้าน"
          name="phone"
          type="tel"
          inputMode="numeric"
          defaultValue={shop.phone ?? ""}
          error={state.fieldErrors?.phone}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          label="ยอดมัดจำ (บาท)"
          name="depositAmount"
          type="number"
          inputMode="numeric"
          min={0}
          defaultValue={shop.depositAmount}
          required
          error={state.fieldErrors?.depositAmount}
        />
        <TextField
          label="ต้องส่งสลิปมัดจำภายใน (ชั่วโมง)"
          name="depositHours"
          type="number"
          inputMode="numeric"
          min={1}
          max={168}
          defaultValue={shop.depositHours}
          required
          hint="เลยกำหนดแล้วระบบจะยกเลิกคิวให้อัตโนมัติ และคืนแต้มที่ใช้ไป"
          error={state.fieldErrors?.depositHours}
        />
      </div>

      <fieldset className="mt-2 mb-5 border-t border-nb-border pt-5">
        <legend className="nb-label mb-2">กติกาสะสมแต้ม</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField
            label="ใช้จ่ายกี่บาทต่อ 1 แต้ม"
            name="bahtPerPoint"
            type="number"
            inputMode="numeric"
            min={1}
            defaultValue={shop.bahtPerPoint}
            fieldClassName="mb-0"
            required
            error={state.fieldErrors?.bahtPerPoint}
          />
          <TextField
            label="1 แต้ม = ส่วนลดกี่บาท"
            name="pointValueBaht"
            type="number"
            inputMode="numeric"
            min={1}
            defaultValue={shop.pointValueBaht}
            fieldClassName="mb-0"
            required
            error={state.fieldErrors?.pointValueBaht}
          />
        </div>
      </fieldset>

      <SubmitButton>บันทึกข้อมูลร้าน</SubmitButton>
    </form>
  );
}
