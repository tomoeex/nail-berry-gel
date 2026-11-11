import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ProfileForm } from "@/components/account/profile-form";
import { formatThaiDate } from "@/lib/datetime";
import { requireUser, roleLabel } from "@/lib/guard";
import { getCustomer } from "@/server/services/accounts";

export const metadata: Metadata = { title: "ข้อมูลส่วนตัว" };

export default async function ProfilePage() {
  const user = await requireUser();
  const customer = await getCustomer(user.id);
  if (!customer) notFound();

  return (
    <div>
      <h1 className="nb-section-title text-3xl">ข้อมูลส่วนตัว</h1>
      <div className="nb-rule mt-2 mb-5 w-16" />

      <div className="grid gap-4 md:grid-cols-[minmax(0,28rem)_1fr]">
        <ProfileForm
          custId={customer.custId}
          defaults={{
            name: customer.name,
            phone: customer.phone ?? "",
            email: customer.email ?? "",
          }}
        />

        <aside className="nb-card-flat h-fit p-5 text-sm">
          <h2 className="text-base font-semibold">ข้อมูลบัญชี</h2>
          <dl className="mt-3 space-y-3">
            <div>
              <dt className="nb-label">ชื่อผู้ใช้</dt>
              <dd className="font-mono">{customer.username}</dd>
            </div>
            <div>
              <dt className="nb-label">สิทธิ์การใช้งาน</dt>
              <dd>{roleLabel(customer.role)}</dd>
            </div>
            <div>
              <dt className="nb-label">สมัครเมื่อ</dt>
              <dd>{formatThaiDate(customer.createdAt)}</dd>
            </div>
          </dl>
          <p className="mt-4 text-xs text-nb-muted">
            การเข้าสู่ระบบทุกครั้งต้องยืนยันด้วยรหัส OTP 6 หลัก
            และระบบจะบันทึกประวัติการเข้าใช้งานไว้เพื่อความปลอดภัย
          </p>
        </aside>
      </div>
    </div>
  );
}
