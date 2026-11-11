import { ConsoleShell } from "@/components/layout/console-shell";
import { requireRole } from "@/lib/guard";
import { db } from "@/server/db";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole(["ADMIN"]);
  const pending = await db.booking.count({ status: "PENDING" });

  return (
    <ConsoleShell
      user={user}
      title="Admin Portal"
      subtitle="ผู้ดูแลระบบ"
      groups={[
        {
          items: [{ href: "/admin", label: "แดชบอร์ดสรุปสถิติ" }],
        },
        {
          title: "ข้อมูลหลัก",
          items: [
            { href: "/admin/price-list", label: "รายการราคาบริการ" },
            { href: "/admin/promotions", label: "โปรโมชัน" },
            { href: "/admin/shop", label: "ข้อมูลร้าน" },
          ],
        },
        {
          title: "ข้อมูลการใช้งาน",
          items: [
            { href: "/admin/bookings", label: "รายการจองทั้งหมด", badge: pending },
            { href: "/admin/users", label: "บัญชีผู้ใช้และสิทธิ์" },
            { href: "/admin/security-log", label: "บันทึกความปลอดภัย" },
          ],
        },
      ]}
    >
      {children}
    </ConsoleShell>
  );
}
