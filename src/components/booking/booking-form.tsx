"use client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useState, useTransition } from "react";
import { BookingSteps, type StepDefinition } from "./booking-steps";
import { CalendarPicker } from "./calendar-picker";
import { ImagePicker } from "@/components/ui/image-picker";
import { FormMessage, SubmitButton } from "@/components/ui/form-controls";
import { SLOT_BUCKETS } from "@/config/brand";
import { formatThaiDateLong } from "@/lib/datetime";
import { cn, formatBaht } from "@/lib/utils";
import {
  createBookingAction,
  fetchMonthAvailabilityAction,
  fetchSlotsAction,
} from "@/server/actions/booking-actions";
import { idleState } from "@/server/actions/types";
import type { PromotionRow, ServiceRow, ShopProfileRow, StaffRow } from "@/server/db/types";
import type { SlotOption } from "@/server/booking/conflict";
import type { DayAvailability } from "@/server/services/bookings";
import type { PointSettings } from "@/server/services/points";

interface BookingFormProps {
  services: ServiceRow[];
  /** ช่างที่เปิดรับงานอยู่ ลูกค้าเลือกได้หรือปล่อยให้ร้านจัดให้ */
  staff: StaffRow[];
  promotions: PromotionRow[];
  shop: ShopProfileRow;
  closedWeekdays: number[];
  isLoggedIn: boolean;
  defaultServiceId?: string;
  defaultPromotionId?: string;
  pointBalance: number;
  pointSettings: PointSettings;
  /** วันแรกที่ยังจองได้จริง คำนวณจากเวลาเปิด-ปิดและวันหยุดของร้าน */
  defaultDate: string;
}

const STEPS: StepDefinition[] = [
  { id: 1, title: "เลือกบริการ", hint: "เลือกได้หลายรายการ" },
  { id: 2, title: "วันและเวลา", hint: "ดูคิวว่างจากปฏิทิน" },
  { id: 3, title: "ยืนยันการจอง", hint: "แนบลาย ใช้โปร จ่ายมัดจำ" },
];

function discountOf(promotion: PromotionRow | undefined, price: number) {
  if (!promotion) return 0;
  const raw =
    promotion.discountType === "PERCENT"
      ? Math.floor((price * promotion.discountValue) / 100)
      : promotion.discountValue;
  return Math.max(0, Math.min(raw, price));
}

function monthOf(iso: string) {
  return iso.slice(0, 7);
}

export function BookingForm({
  services,
  staff,
  promotions,
  shop,
  closedWeekdays,
  isLoggedIn,
  defaultServiceId,
  defaultPromotionId,
  pointBalance,
  pointSettings,
  defaultDate,
}: BookingFormProps) {
  const [state, formAction] = useActionState(createBookingAction, idleState);

  const [step, setStep] = useState(1);
  const [maxReached, setMaxReached] = useState(1);

  const [serviceIds, setServiceIds] = useState<string[]>(
    defaultServiceId ? [defaultServiceId] : services[0] ? [services[0].serviceId] : [],
  );
  const [promotionId, setPromotionId] = useState(defaultPromotionId ?? "");
  const [staffId, setStaffId] = useState("");
  const [date, setDate] = useState(defaultDate);
  const [time, setTime] = useState("");
  const [usePoints, setUsePoints] = useState(false);

  const [slots, setSlots] = useState<SlotOption[]>([]);
  const [loadingSlots, startLoadingSlots] = useTransition();

  const [month, setMonth] = useState(() => monthOf(defaultDate));
  const [availability, setAvailability] = useState<Map<string, DayAvailability>>(new Map());
  const [loadingMonth, startLoadingMonth] = useTransition();

  const chosen = services.filter((item) => serviceIds.includes(item.serviceId));
  const promotion = promotions.find((item) => item.promoId === promotionId);

  const price = chosen.reduce((sum, item) => sum + item.servicePrice, 0);
  const totalDuration = chosen.reduce((sum, item) => sum + item.durationMin, 0);
  const discount = discountOf(promotion, price);
  const afterPromo = price - discount;

  const redeemablePoints = Math.max(
    0,
    Math.min(pointBalance, Math.floor(afterPromo / pointSettings.pointValueBaht)),
  );
  const pointsUsed = usePoints ? redeemablePoints : 0;
  const pointDiscount = pointsUsed * pointSettings.pointValueBaht;

  const total = afterPromo - pointDiscount;
  const deposit = Math.min(shop.depositAmount, total);

  /** รอบเวลาของวันที่เลือก */
  const serviceKey = serviceIds.join(",");

  /** เลือก / ยกเลิกบริการ โดยคงลำดับตามรายการในเมนู */
  function toggleService(id: string) {
    setServiceIds((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : services.filter((item) => item.serviceId === id || current.includes(item.serviceId)).map(
            (item) => item.serviceId,
          ),
    );
  }

  /** จัดบริการเป็นกลุ่มตามหมวดหมู่ เพื่อให้เมนูยาว ๆ ยังหาง่าย */
  const byCategory = useMemo(() => {
    const map = new Map<string, ServiceRow[]>();
    for (const item of services) {
      const list = map.get(item.category) ?? [];
      list.push(item);
      map.set(item.category, list);
    }
    return [...map.entries()];
  }, [services]);

  useEffect(() => {
    if (!serviceKey || !date) return;
    setTime("");
    startLoadingSlots(async () => {
      setSlots(await fetchSlotsAction(date, serviceKey.split(","), staffId || null));
    });
  }, [serviceKey, date, staffId]);

  /** สถานะรายวันของทั้งเดือน ใช้ระบายปฏิทิน */
  useEffect(() => {
    if (!serviceKey || !month) return;
    startLoadingMonth(async () => {
      const rows = await fetchMonthAvailabilityAction(month, serviceKey.split(","));
      setAvailability(new Map(rows.map((row) => [row.date, row])));
    });
  }, [serviceKey, month]);

  const grouped = useMemo(
    () =>
      SLOT_BUCKETS.map((bucket) => ({
        ...bucket,
        items: slots.filter((slot) => slot.bucket === bucket.key),
      })).filter((bucket) => bucket.items.length > 0),
    [slots],
  );

  const freeCount = slots.filter((slot) => slot.available).length;

  function goTo(next: number) {
    setStep(next);
    setMaxReached((value) => Math.max(value, next));
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /** ขยับไปวันถัดไปที่ร้านเปิด เพื่อไม่ให้ผู้ใช้ต้องไล่กดปฏิทินเอง */
  function goToNextOpenDay() {
    const next = new Date(`${date}T00:00:00`);
    for (let i = 0; i < 14; i += 1) {
      next.setDate(next.getDate() + 1);
      if (!closedWeekdays.includes(next.getDay())) break;
    }
    const monthPart = String(next.getMonth() + 1).padStart(2, "0");
    const dayPart = String(next.getDate()).padStart(2, "0");
    const iso = `${next.getFullYear()}-${monthPart}-${dayPart}`;
    setDate(iso);
    setMonth(monthOf(iso));
  }

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="serviceIds" value={serviceKey} />
      <input type="hidden" name="staffId" value={staffId} />
      <input type="hidden" name="promotionId" value={promotionId} />
      <input type="hidden" name="bookingDate" value={date} />
      <input type="hidden" name="bookingTime" value={time} />
      <input type="hidden" name="pointsUsed" value={pointsUsed} />

      <BookingSteps steps={STEPS} current={step} maxReached={maxReached} onSelect={goTo} />

      <FormMessage state={state} />

      <div className="grid gap-5 lg:grid-cols-[1fr_22rem] lg:items-start">
        <div className="min-w-0 space-y-5">
          {/* ------------------------ ขั้นที่ 1 เลือกบริการ ------------------------ */}
          {step === 1 ? (
            <section className="nb-card p-5 sm:p-6">
              <h2 className="text-lg font-semibold">1. เลือกบริการที่ต้องการ</h2>
              <p className="mb-4 text-sm text-nb-muted">
                เลือกได้มากกว่า 1 รายการต่อหนึ่งคิว เช่น ล้างสีเจลเดิม + ทาสีเจลใหม่ + เพ้นท์ลาย
                ระบบจะรวมราคาและเวลาที่ใช้ให้อัตโนมัติ
              </p>

              {byCategory.map(([category, items]) => (
                <div key={category} className="mb-5">
                  <p className="mb-2 text-sm font-semibold text-nb-body">{category}</p>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {items.map((item) => {
                      const picked = serviceIds.includes(item.serviceId);
                      return (
                        <label
                          key={item.serviceId}
                          className={cn(
                            "flex cursor-pointer items-start gap-3 rounded-[2px] border p-3.5 transition-colors",
                            picked
                              ? "border-nb-line bg-nb-yellow-soft ring-2 ring-nb-yellow"
                              : "border-nb-border bg-white hover:border-nb-line",
                          )}
                        >
                          <input
                            type="checkbox"
                            name="serviceChoice"
                            value={item.serviceId}
                            className="mt-1 size-4 accent-nb-red"
                            checked={picked}
                            onChange={() => toggleService(item.serviceId)}
                          />
                          <span className="min-w-0">
                            <span className="block font-semibold text-nb-ink">
                              {item.serviceName}
                            </span>
                            <span className="block text-sm text-nb-muted">
                              {formatBaht(item.servicePrice)} · ใช้เวลา {item.durationMin} นาที
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div className="border-t border-nb-border pt-4">
                {chosen.length === 0 ? (
                  <p className="text-sm text-nb-red">กรุณาเลือกบริการอย่างน้อย 1 รายการ</p>
                ) : (
                  <p className="text-sm">
                    เลือกไว้ <strong>{chosen.length}</strong> รายการ · รวม{" "}
                    <strong>{formatBaht(price)}</strong> · ใช้เวลารวม{" "}
                    <strong>{totalDuration}</strong> นาที
                  </p>
                )}
              </div>

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  className="nb-btn nb-btn-red"
                  disabled={chosen.length === 0}
                  onClick={() => goTo(2)}
                >
                  ถัดไป: เลือกวันและเวลา
                </button>
              </div>
            </section>
          ) : null}

          {/* --------------------- ขั้นที่ 2 เลือกวันและเวลา --------------------- */}
          {step === 2 ? (
            <>
              <section className="nb-card p-5 sm:p-6">
                <h2 className="text-lg font-semibold">2. เลือกวันที่</h2>
                <p className="mb-4 text-sm text-nb-muted">
                  ร้านเปิด {shop.openDays} {shop.openTime}-{shop.closeTime} น. (หยุด
                  {shop.closedDays}) · ตัวเลขใต้วันที่คือจำนวนรอบที่ยังว่าง
                </p>
                <CalendarPicker
                  value={date}
                  onChange={(iso) => {
                    setDate(iso);
                    setMonth(monthOf(iso));
                  }}
                  closedWeekdays={closedWeekdays}
                  availability={availability}
                  onMonthChange={setMonth}
                  loading={loadingMonth}
                />
              </section>

              {staff.length > 0 ? (
                <section className="nb-card p-5 sm:p-6">
                  <h2 className="text-lg font-semibold">เลือกช่าง</h2>
                  <p className="mb-4 text-sm text-nb-muted">
                    เลือกช่างที่ถนัดงานที่คุณต้องการ หรือปล่อยให้ร้านจัดช่างที่ว่างให้ก็ได้
                  </p>
                  <div
                    role="radiogroup"
                    aria-label="เลือกช่าง"
                    className="grid gap-2 sm:grid-cols-2"
                  >
                    <label
                      className={cn(
                        "flex cursor-pointer items-start gap-3 border p-3 transition-colors",
                        staffId === ""
                          ? "border-nb-line bg-nb-yellow-soft"
                          : "border-nb-border hover:border-nb-line",
                      )}
                    >
                      <input
                        type="radio"
                        name="staffChoice"
                        value=""
                        checked={staffId === ""}
                        onChange={() => setStaffId("")}
                        className="mt-1 size-4 accent-nb-red"
                      />
                      <span>
                        <span className="block font-semibold">ช่างคนไหนก็ได้</span>
                        <span className="block text-sm text-nb-muted">
                          ร้านจะจัดช่างที่ว่างในรอบนั้นให้
                        </span>
                      </span>
                    </label>

                    {staff.map((person) => (
                      <label
                        key={person.staffId}
                        className={cn(
                          "flex cursor-pointer items-start gap-3 border p-3 transition-colors",
                          staffId === person.staffId
                            ? "border-nb-line bg-nb-yellow-soft"
                            : "border-nb-border hover:border-nb-line",
                        )}
                      >
                        <input
                          type="radio"
                          name="staffChoice"
                          value={person.staffId}
                          checked={staffId === person.staffId}
                          onChange={() => setStaffId(person.staffId)}
                          className="mt-1 size-4 accent-nb-red"
                        />
                        <span>
                          <span className="block font-semibold">ช่าง{person.staffName}</span>
                          <span className="block text-sm text-nb-muted">
                            {person.category} · ทำงาน {person.workStart}-{person.workEnd} น.
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                </section>
              ) : null}

              <section className="nb-card p-5 sm:p-6">
                <h2 className="text-lg font-semibold">เลือกเวลา</h2>
                <p className="mb-4 text-sm text-nb-muted">
                  {loadingSlots
                    ? "กำลังตรวจสอบคิวว่าง..."
                    : `${formatThaiDateLong(date)} · ว่าง ${freeCount} รอบ`}
                </p>

                {loadingSlots ? (
                  <p className="py-8 text-center text-sm text-nb-muted">กำลังตรวจสอบคิวว่าง...</p>
                ) : freeCount === 0 ? (
                  <div className="rounded-[2px] border border-nb-border bg-nb-paper p-5 text-center">
                    <p className="text-sm text-nb-muted">
                      วันที่เลือกไม่มีรอบว่างแล้ว (ร้านรับคิวถึง {shop.closeTime} น.)
                    </p>
                    <button
                      type="button"
                      className="nb-btn nb-btn-blue nb-btn-sm mt-3"
                      onClick={goToNextOpenDay}
                    >
                      ดูวันถัดไปที่ร้านเปิด
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {grouped.map((bucket) => (
                      <div key={bucket.key}>
                        <p className="mb-2 text-sm font-semibold text-nb-body">
                          {bucket.labelTh}{" "}
                          <span className="font-normal text-nb-muted">({bucket.label})</span>
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {bucket.items.map((slot) => (
                            <button
                              key={slot.time}
                              type="button"
                              disabled={!slot.available}
                              aria-pressed={time === slot.time}
                              title={slot.reason}
                              onClick={() => setTime(slot.time)}
                              className={cn(
                                "min-w-20 rounded-[2px] border px-4 py-2.5 text-sm font-semibold transition-colors",
                                time === slot.time
                                  ? "border-nb-line bg-nb-blue text-white"
                                  : slot.available
                                    ? "border-nb-line bg-white hover:bg-nb-yellow"
                                    : "cursor-not-allowed border-nb-border bg-nb-soft text-nb-muted line-through",
                              )}
                            >
                              {slot.time}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                    <p className="text-xs text-nb-muted">
                      รอบที่ขีดเส้นทับคือรอบที่มีคิวแล้ว ระบบจะตรวจซ้ำอีกครั้งตอนกดยืนยัน
                    </p>
                  </div>
                )}

                {state.fieldErrors?.bookingTime ? (
                  <p role="alert" className="nb-error">
                    {state.fieldErrors.bookingTime[0]}
                  </p>
                ) : null}

                <div className="mt-5 flex flex-wrap justify-between gap-2">
                  <button type="button" className="nb-btn nb-btn-quiet" onClick={() => goTo(1)}>
                    ย้อนกลับ
                  </button>
                  <button
                    type="button"
                    className="nb-btn nb-btn-red"
                    disabled={!time}
                    onClick={() => goTo(3)}
                  >
                    {time ? "ถัดไป: กรอกรายละเอียด" : "กรุณาเลือกเวลาก่อน"}
                  </button>
                </div>
              </section>
            </>
          ) : null}

          {/* ------------------ ขั้นที่ 3 รายละเอียดและยืนยัน ------------------ */}
          {step === 3 ? (
            <>
              <section className="nb-card p-5 sm:p-6">
                <h2 className="text-lg font-semibold">3. รายละเอียดลายเล็บ</h2>
                <p className="mb-4 text-sm text-nb-muted">
                  ไม่บังคับ แต่ช่วยให้ช่างเตรียมอุปกรณ์ได้ตรงกับงาน
                </p>
                <ImagePicker
                  name="nailImageUrl"
                  label="รูปตัวอย่างลายที่อยากได้"
                  hint="เลือกไฟล์รูปจากเครื่อง ขนาดไม่เกิน 3 MB"
                />
                <div className="mt-4">
                  <label className="nb-label" htmlFor="note">
                    โน้ตถึงช่าง
                  </label>
                  <textarea
                    id="note"
                    name="note"
                    rows={3}
                    maxLength={500}
                    className="nb-input resize-y"
                    placeholder="เช่น อยากได้ทรงอัลมอนด์ สีนู้ด เสริม PVC หรือระบุสีที่ชอบไว้ได้เลย"
                  />
                </div>
              </section>

              <section className="nb-card bg-nb-blue p-5 text-white sm:p-6">
                <h2 className="text-lg font-semibold">เลือกโปรโมชัน</h2>
                <p className="mb-4 text-sm text-white/85">
                  ใช้ได้ 1 รายการต่อการจอง ระบบคำนวณส่วนลดให้อัตโนมัติ
                </p>

                <div className="space-y-2">
                  <label
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-[2px] border p-3",
                      promotionId === "" ? "border-white bg-white/15" : "border-white/45",
                    )}
                  >
                    <input
                      type="radio"
                      name="promoChoice"
                      className="size-4 accent-nb-yellow"
                      checked={promotionId === ""}
                      onChange={() => setPromotionId("")}
                    />
                    <span className="text-sm font-medium">ไม่ใช้โปรโมชัน</span>
                  </label>

                  {promotions.map((promo) => (
                    <label
                      key={promo.promoId}
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-[2px] border p-3",
                        promotionId === promo.promoId
                          ? "border-white bg-white/15"
                          : "border-white/45",
                      )}
                    >
                      <input
                        type="radio"
                        name="promoChoice"
                        className="mt-1 size-4 accent-nb-yellow"
                        checked={promotionId === promo.promoId}
                        onChange={() => setPromotionId(promo.promoId)}
                      />
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold">{promo.title}</span>
                        <span className="block text-sm text-white/80">
                          ลด{" "}
                          {promo.discountType === "PERCENT"
                            ? `${promo.discountValue}%`
                            : formatBaht(promo.discountValue)}
                          {promo.code ? ` · โค้ด ${promo.code}` : ""}
                        </span>
                      </span>
                    </label>
                  ))}

                  {promotions.length === 0 ? (
                    <p className="rounded-[2px] border border-dashed border-white/50 p-3 text-sm text-white/80">
                      ช่วงนี้ยังไม่มีโปรโมชันที่ใช้ได้
                    </p>
                  ) : null}
                </div>
              </section>

              <section className="nb-card p-5 sm:p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-lg font-semibold">แต้มสะสม</h2>
                  <p className="text-sm text-nb-muted">
                    คงเหลือ{" "}
                    <strong className="text-nb-ink">
                      {pointBalance.toLocaleString("th-TH")}
                    </strong>{" "}
                    แต้ม
                  </p>
                </div>

                {redeemablePoints > 0 ? (
                  <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-[2px] border border-nb-border p-3.5 hover:border-nb-line">
                    <input
                      type="checkbox"
                      className="mt-1 size-4 accent-nb-red"
                      checked={usePoints}
                      onChange={(event) => setUsePoints(event.target.checked)}
                    />
                    <span>
                      <span className="block font-semibold text-nb-ink">
                        ใช้ {redeemablePoints.toLocaleString("th-TH")} แต้ม ลด{" "}
                        {formatBaht(redeemablePoints * pointSettings.pointValueBaht)}
                      </span>
                      <span className="block text-sm text-nb-muted">
                        1 แต้ม = ส่วนลด {formatBaht(pointSettings.pointValueBaht)} ·
                        ใช้ได้ไม่เกินยอดค่าบริการ
                      </span>
                    </span>
                  </label>
                ) : (
                  <p className="mt-3 rounded-[2px] border border-nb-border bg-nb-paper p-3.5 text-sm text-nb-muted">
                    {pointBalance === 0
                      ? `ยังไม่มีแต้มสะสม ใช้บริการครบ ${pointSettings.bahtPerPoint} บาท รับ 1 แต้ม`
                      : "แต้มที่มียังไม่พอแลกส่วนลดสำหรับยอดนี้"}
                  </p>
                )}
              </section>

              <section className="nb-card p-5 sm:p-6">
                <h2 className="text-lg font-semibold">ชำระมัดจำ</h2>
                <div className="mt-3 flex flex-col items-center gap-2 border border-nb-line bg-nb-yellow p-4">
                  <p className="text-sm font-semibold tracking-wide">สแกนจ่ายมัดจำ</p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={shop.promptPayQrUrl ?? "/brand/promptpay-qr.svg"}
                    alt="คิวอาร์โค้ดพร้อมเพย์สำหรับโอนมัดจำ"
                    className="size-40 border border-nb-line bg-white object-contain"
                  />
                  <p className="text-base font-semibold">มัดจำ {formatBaht(deposit)}</p>
                  <p className="text-sm">
                    ชำระหน้าร้านอีก {formatBaht(Math.max(0, total - deposit))}
                  </p>
                </div>

                <ImagePicker
                  name="slipUrl"
                  label="หลักฐานการโอนมัดจำ (สลิป)"
                  hint="แนบตอนนี้ หรือแนบภายหลังในหน้าบิลก็ได้"
                  className="mt-4"
                />

                <div className="mt-5 flex flex-wrap justify-between gap-2">
                  <button type="button" className="nb-btn nb-btn-quiet" onClick={() => goTo(2)}>
                    ย้อนกลับ
                  </button>
                  {isLoggedIn ? (
                    <SubmitButton
                      className="w-auto"
                      pendingLabel="กำลังส่งคำขอจอง..."
                      disabled={chosen.length === 0 || !time}
                    >
                      ยืนยันการจองและส่งคำขอ
                    </SubmitButton>
                  ) : (
                    <Link href="/login" className="nb-btn nb-btn-red">
                      เข้าสู่ระบบเพื่อจองคิว
                    </Link>
                  )}
                </div>

                <p className="mt-3 text-xs leading-relaxed text-nb-muted">
                  เมื่อกดยืนยัน ระบบจะตรวจคิวว่างอีกครั้งแล้วส่งคำขอให้เจ้าของร้านพิจารณา
                  สถานะจะเปลี่ยนเป็น &quot;ยืนยันคิวแล้ว&quot; เมื่อร้านกดอนุมัติ
                </p>
              </section>
            </>
          ) : null}
        </div>

        {/* ------------------------- สรุปรายการ (ค้างไว้) ------------------------- */}
        <aside className="nb-card-flat p-5 lg:sticky lg:top-24">
          <h2 className="text-base font-semibold">สรุปการจอง</h2>
          <div className="nb-rule mt-2 mb-4 w-12" />

          <dl className="space-y-2 text-sm">
            <div>
              <dt className="text-nb-muted">บริการที่เลือก ({chosen.length})</dt>
              <dd className="mt-1 space-y-1">
                {chosen.length === 0 ? (
                  <span className="text-nb-muted">ยังไม่ได้เลือก</span>
                ) : (
                  chosen.map((item) => (
                    <span key={item.serviceId} className="flex justify-between gap-3">
                      <span className="min-w-0 flex-1">{item.serviceName}</span>
                      <span className="font-medium">{formatBaht(item.servicePrice)}</span>
                    </span>
                  ))
                )}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-nb-muted">วันที่</dt>
              <dd className="text-right font-medium">{formatThaiDateLong(date)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-nb-muted">ช่าง</dt>
              <dd className="text-right font-medium">
                {staff.find((person) => person.staffId === staffId)?.staffName ?? "ร้านจัดให้"}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-nb-muted">เวลา</dt>
              <dd className="text-right font-medium">
                {time ? `${time} น.` : "ยังไม่ได้เลือก"}
              </dd>
            </div>
            <div className="flex justify-between gap-3 border-t border-nb-border pt-2">
              <dt className="text-nb-muted">รวมค่าบริการ ({totalDuration} นาที)</dt>
              <dd className="font-medium">{formatBaht(price)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-nb-muted">ส่วนลดโปรโมชัน</dt>
              <dd className="font-medium text-nb-red">-{formatBaht(discount)}</dd>
            </div>
            {pointsUsed > 0 ? (
              <div className="flex justify-between gap-3">
                <dt className="text-nb-muted">ส่วนลดแต้ม ({pointsUsed} แต้ม)</dt>
                <dd className="font-medium text-nb-red">-{formatBaht(pointDiscount)}</dd>
              </div>
            ) : null}
            <div className="flex items-baseline justify-between gap-3 border-t-2 border-nb-line pt-3">
              <dt className="font-semibold text-nb-ink">ยอดสุทธิ</dt>
              <dd className="nb-display text-2xl">{formatBaht(total)}</dd>
            </div>
            <div className="flex justify-between gap-3 text-xs text-nb-muted">
              <dt>มัดจำ</dt>
              <dd>{formatBaht(deposit)}</dd>
            </div>
          </dl>

          <p className="mt-4 text-xs text-nb-muted">
            งานนี้จะได้รับ {Math.floor(total / pointSettings.bahtPerPoint)} แต้ม
            เมื่อให้บริการเสร็จสิ้น
          </p>
        </aside>
      </div>
    </form>
  );
}
