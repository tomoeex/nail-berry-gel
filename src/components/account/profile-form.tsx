"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton, TextField } from "@/components/ui/form-controls";
import { updateProfileAction } from "@/server/actions/auth-actions";
import { idleState } from "@/server/actions/types";

interface ProfileFormProps {
  custId: string;
  defaults: { name: string; phone: string; email: string };
}

export function ProfileForm({ custId, defaults }: ProfileFormProps) {
  const action = updateProfileAction.bind(null, custId);
  const [state, formAction] = useActionState(action, idleState);

  return (
    <form action={formAction} className="nb-card max-w-md p-5">
      <FormMessage state={state} />

      <TextField
        label="ชื่อ-นามสกุล"
        name="name"
        defaultValue={defaults.name}
        autoComplete="name"
        required
        error={state.fieldErrors?.name}
      />
      <TextField
        label="เบอร์โทรศัพท์"
        name="phone"
        type="tel"
        inputMode="numeric"
        defaultValue={defaults.phone}
        autoComplete="tel"
        pattern="0\d{8,9}"
        required
        error={state.fieldErrors?.phone}
      />
      <TextField
        label="อีเมล"
        name="email"
        type="email"
        defaultValue={defaults.email}
        autoComplete="email"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        error={state.fieldErrors?.email}
      />

      <SubmitButton>บันทึกข้อมูล</SubmitButton>
    </form>
  );
}
