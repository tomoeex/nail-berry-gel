"use client";

import { useState } from "react";
import { ActionButton, ActionForm } from "@/components/ui/action-controls";
import { decideBookingAction, rescheduleBookingAction } from "@/server/actions/booking-actions";

/** อนุมัติ / ปฏิเสธคำขอจอง — ผลลัพธ์แจ้งผ่าน toast เพราะการ์ดจะหายไปทันทีที่ทำสำเร็จ */
export function BookingDecision({ bookingId }: { bookingId: string }) {
  const [showReject, setShowReject] = useState(false);
  const [reason, setReason] = useState("");

  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-2">
        <ActionButton
          className="nb-btn-red nb-btn-sm"
          pendingLabel="กำลังยืนยัน..."
          run={() => {
            const data = new FormData();
            data.set("bookingId", bookingId);
            data.set("decision", "CONFIRMED");
            return decideBookingAction(undefined as never, data);
          }}
        >
          อนุมัติคิวนี้
        </ActionButton>

        <button
          type="button"
          className="nb-btn nb-btn-quiet"
          aria-expanded={showReject}
          onClick={() => setShowReject((open) => !open)}
        >
          ปฏิเสธคำขอ
        </button>
      </div>

      {showReject ? (
        <div className="mt-3 border border-nb-border bg-nb-paper p-3">
          <label className="nb-label" htmlFor={`reason-${bookingId}`}>
            เหตุผลที่ปฏิเสธ (ระบบจะส่งให้ลูกค้าทางแชต)
          </label>
          <input
            id={`reason-${bookingId}`}
            name="rejectReason"
            className="nb-input"
            maxLength={200}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="เช่น ช่วงเวลานี้ช่างติดงานอื่น"
          />
          <div className="mt-3 flex gap-2">
            <ActionButton
              className="nb-btn-ghost nb-btn-sm"
              pendingLabel="กำลังส่ง..."
              run={() => {
                const data = new FormData();
                data.set("bookingId", bookingId);
                data.set("decision", "REJECTED");
                data.set("rejectReason", reason);
                return decideBookingAction(undefined as never, data);
              }}
            >
              ยืนยันการปฏิเสธ
            </ActionButton>
            <button
              type="button"
              className="nb-btn nb-btn-quiet"
              onClick={() => setShowReject(false)}
            >
              ย้อนกลับ
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** เลื่อนนัด — ตรวจคิวซ้อนซ้ำก่อนบันทึก */
export function RescheduleForm({
  bookingId,
  defaultDate,
  defaultTime,
}: {
  bookingId: string;
  defaultDate: string;
  defaultTime: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-3">
      <button
        type="button"
        className="text-sm font-semibold text-nb-blue-dark underline underline-offset-4"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? "ซ่อนการเลื่อนนัด" : "เลื่อนนัดหมาย"}
      </button>

      {open ? (
        <ActionForm
          className="mt-2 border border-nb-border bg-nb-paper p-3"
          successFallback="เลื่อนนัดเรียบร้อยแล้ว"
          run={(formData) => rescheduleBookingAction(undefined as never, formData)}
        >
          <input type="hidden" name="bookingId" value={bookingId} />

          <div className="flex flex-wrap gap-3">
            <div>
              <label className="nb-label" htmlFor={`date-${bookingId}`}>
                วันที่ใหม่
              </label>
              <input
                id={`date-${bookingId}`}
                type="date"
                name="bookingDate"
                defaultValue={defaultDate}
                className="nb-input"
                required
              />
            </div>
            <div>
              <label className="nb-label" htmlFor={`time-${bookingId}`}>
                เวลาใหม่
              </label>
              <input
                id={`time-${bookingId}`}
                type="time"
                name="bookingTime"
                defaultValue={defaultTime}
                step={1800}
                className="nb-input"
                required
              />
            </div>
          </div>

          <button type="submit" className="nb-btn nb-btn-blue nb-btn-sm mt-3">
            บันทึกการเลื่อนนัด
          </button>
        </ActionForm>
      ) : null}
    </div>
  );
}
