"use client";

import { ActionForm } from "@/components/ui/action-controls";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { cancelBookingAction, createReviewAction } from "@/server/actions/booking-actions";

export function CancelBookingButton({ bookingId }: { bookingId: string }) {
  return (
    <ConfirmDialog
      trigger="ยกเลิกคิว"
      title="ยืนยันการยกเลิกคิว"
      description="เมื่อยกเลิกแล้ว ช่วงเวลานี้จะถูกปล่อยคืนให้ลูกค้าท่านอื่นจองได้ทันที ส่วนเงินมัดจำเป็นไปตามเงื่อนไขของร้าน"
      confirmLabel="ยกเลิกคิวนี้"
      cancelLabel="เก็บคิวไว้"
      tone="danger"
      onConfirm={() => cancelBookingAction(bookingId)}
    />
  );
}

export function ReviewForm({ bookingId }: { bookingId: string }) {
  return (
    <ActionForm
      className="mt-4 border-t border-nb-border pt-4"
      successFallback="ขอบคุณสำหรับรีวิวค่ะ"
      run={(formData) => createReviewAction(undefined as never, formData)}
    >
      <input type="hidden" name="bookingId" value={bookingId} />

      <fieldset className="mb-3">
        <legend className="nb-label">ให้คะแนนการใช้บริการ</legend>
        <div className="flex flex-wrap gap-3">
          {[5, 4, 3, 2, 1].map((score) => (
            <label key={score} className="flex items-center gap-1.5 text-sm">
              <input
                type="radio"
                name="rating"
                value={score}
                defaultChecked={score === 5}
                className="size-4 accent-nb-red"
              />
              {score} ดาว
            </label>
          ))}
        </div>
      </fieldset>

      <label className="nb-label" htmlFor={`review-${bookingId}`}>
        เขียนรีวิว
      </label>
      <textarea
        id={`review-${bookingId}`}
        name="reviewText"
        rows={3}
        minLength={5}
        maxLength={500}
        required
        className="nb-input resize-y"
        placeholder="เล่าประสบการณ์การใช้บริการให้ร้านฟังหน่อยค่ะ"
      />

      <button type="submit" className="nb-btn nb-btn-blue nb-btn-sm mt-3">
        ส่งรีวิว
      </button>
    </ActionForm>
  );
}
