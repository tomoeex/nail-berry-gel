"use client";

import { ActionForm } from "@/components/ui/action-controls";
import { setRoleAction, toggleUserAction } from "@/server/actions/user-actions";
import type { Role } from "@/server/db/types";

export function RoleSelector({ custId, role }: { custId: string; role: Role }) {
  return (
    <ActionForm
      className="flex items-center gap-2"
      successFallback="เปลี่ยนสิทธิ์เรียบร้อยแล้ว"
      run={(formData) => setRoleAction(undefined as never, formData)}
    >
      <input type="hidden" name="custId" value={custId} />
      <label className="sr-only" htmlFor={`role-${custId}`}>
        สิทธิ์การใช้งาน
      </label>
      <select
        id={`role-${custId}`}
        name="role"
        defaultValue={role}
        className="nb-input min-h-10 w-36 py-1"
      >
        <option value="CUSTOMER">ลูกค้า</option>
        <option value="OWNER">เจ้าของร้าน</option>
        <option value="ADMIN">ผู้ดูแลระบบ</option>
      </select>
      <button type="submit" className="nb-btn nb-btn-quiet">
        บันทึก
      </button>
    </ActionForm>
  );
}

export function ToggleUserButton({ custId, isActive }: { custId: string; isActive: boolean }) {
  return (
    <ActionForm
      successFallback={isActive ? "ระงับบัญชีแล้ว" : "เปิดใช้งานบัญชีแล้ว"}
      run={(formData) => toggleUserAction(undefined as never, formData)}
    >
      <input type="hidden" name="custId" value={custId} />
      <input type="hidden" name="isActive" value={String(!isActive)} />
      <button
        type="submit"
        className={`nb-btn nb-btn-sm ${isActive ? "nb-btn-quiet" : "nb-btn-blue"}`}
      >
        {isActive ? "ระงับบัญชี" : "เปิดใช้งาน"}
      </button>
    </ActionForm>
  );
}
