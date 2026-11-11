import type { Metadata } from "next";
import { StaffManager } from "@/components/owner/staff-manager";
import { listStaff } from "@/server/services/catalog";

export const metadata: Metadata = { title: "ช่างและตารางงาน" };

export default async function OwnerStaffPage() {
  const staff = await listStaff(false);

  return (
    <div>
      <h1 className="nb-display text-4xl">ช่างและตารางงาน</h1>
      <p className="mb-5 text-sm text-nb-muted">
        เวลาทำงานของช่างจะถูกใช้คำนวณช่วงเวลาที่เปิดให้ลูกค้าจองโดยอัตโนมัติ
      </p>
      <StaffManager staff={staff} />
    </div>
  );
}
