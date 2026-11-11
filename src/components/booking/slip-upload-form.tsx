"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/ui/form-controls";
import { ImagePicker } from "@/components/ui/image-picker";
import { uploadSlipAction } from "@/server/actions/booking-actions";
import { idleState } from "@/server/actions/types";

export function SlipUploadForm({ bookingId, amount }: { bookingId: string; amount: number }) {
  const [state, formAction] = useActionState(uploadSlipAction, idleState);

  return (
    <form action={formAction} className="nb-card-flat mt-4 p-4">
      <FormMessage state={state} />
      <input type="hidden" name="bookingId" value={bookingId} />
      <input type="hidden" name="amount" value={amount} />
      <ImagePicker name="slipUrl" label="แนบสลิปโอนมัดจำ" />
      <SubmitButton className="mt-3" pendingLabel="กำลังส่ง...">
        ส่งหลักฐานการโอน
      </SubmitButton>
    </form>
  );
}
