"use client";

import { useState } from "react";

import { ActionButton, ActionForm } from "@/components/ui/action-controls";
import { recordBalanceAction, verifyPaymentAction } from "@/server/actions/booking-actions";

function decisionData(
  paymentId: string,
  decision: "VERIFIED" | "REJECTED",
  rejectReason?: string,
) {
  const data = new FormData();
  data.set("paymentId", paymentId);
  data.set("decision", decision);
  if (rejectReason) data.set("rejectReason", rejectReason);
  return data;
}

/**
 * ผังงานฝั่งเจ้าของร้าน: "สลิปมัดจำถูกต้องหรือไม่"
 *   ถูกต้อง  → กดยืนยันเพื่อ Lock คิวในปฏิทิน
 *   ไม่ถูกต้อง → กดยกเลิกและแจ้งเหตุผลกลับไปให้ลูกค้า
 */
export function VerifySlipForm({ paymentId }: { paymentId: string }) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const reasonId = `slip-reason-${paymentId}`;

  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-2">
        <ActionButton
          className="nb-btn-blue nb-btn-sm"
          pendingLabel="กำลังบันทึก..."
          run={() => verifyPaymentAction(undefined as never, decisionData(paymentId, "VERIFIED"))}
        >
          สลิปถูกต้อง · ล็อกคิวในปฏิทิน
        </ActionButton>
        <button
          type="button"
          className="nb-btn nb-btn-quiet"
          aria-expanded={rejecting}
          aria-controls={reasonId}
          onClick={() => setRejecting((open) => !open)}
        >
          สลิปไม่ถูกต้อง
        </button>
      </div>

      {rejecting ? (
        <div id={reasonId} className="mt-3 border-l-4 border-nb-red bg-nb-yellow-soft p-3">
          <label className="nb-label" htmlFor={`${reasonId}-input`}>
            เหตุผลที่แจ้งลูกค้า
          </label>
          <input
            id={`${reasonId}-input`}
            className="nb-input"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="เช่น ยอดโอนไม่ตรง หรือ อ่านสลิปไม่ออก"
            maxLength={300}
          />
          <p className="mt-1 text-xs text-nb-muted">
            กดยืนยันแล้วระบบจะยกเลิกคิวนี้ คืนแต้มที่ใช้ไป และส่งเหตุผลเข้าห้องแชตของลูกค้า
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <ActionButton
              className="nb-btn-red nb-btn-sm"
              pendingLabel="กำลังบันทึก..."
              run={() =>
                verifyPaymentAction(
                  undefined as never,
                  decisionData(paymentId, "REJECTED", reason.trim()),
                )
              }
            >
              ยกเลิกคิวและแจ้งเหตุผล
            </ActionButton>
            <button
              type="button"
              className="nb-btn nb-btn-quiet"
              onClick={() => setRejecting(false)}
            >
              ไม่ยกเลิก
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function BalanceForm({
  bookingId,
  outstanding,
}: {
  bookingId: string;
  outstanding: number;
}) {
  return (
    <ActionForm
      className="mt-4 border-t border-nb-border pt-4"
      successFallback="บันทึกยอดรับเงินและปิดงานเรียบร้อย"
      run={(formData) => recordBalanceAction(undefined as never, formData)}
    >
      <input type="hidden" name="bookingId" value={bookingId} />

      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="nb-label" htmlFor={`amount-${bookingId}`}>
            ยอดรับหน้าร้าน (บาท)
          </label>
          <input
            id={`amount-${bookingId}`}
            name="amount"
            type="number"
            inputMode="numeric"
            min={0}
            defaultValue={outstanding}
            className="nb-input w-40"
            required
          />
        </div>
        <div>
          <label className="nb-label" htmlFor={`method-${bookingId}`}>
            ช่องทางรับเงิน
          </label>
          <select
            id={`method-${bookingId}`}
            name="method"
            className="nb-input w-40"
            defaultValue="CASH"
          >
            <option value="CASH">เงินสด</option>
            <option value="TRANSFER">โอนเงิน</option>
            <option value="QR">คิวอาร์โค้ด</option>
          </select>
        </div>
        <button type="submit" className="nb-btn nb-btn-red nb-btn-sm">
          บันทึกและปิดงาน
        </button>
      </div>
    </ActionForm>
  );
}
