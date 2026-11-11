import { ConsoleShell } from "@/components/layout/console-shell";
import { requireRole, STAFF_ROLES } from "@/lib/guard";
import { db } from "@/server/db";
import { unreadForShop } from "@/server/services/chat";

export default async function OwnerLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole(STAFF_ROLES);
  const [pending, unread] = await Promise.all([
    db.booking.count({ status: "PENDING" }),
    unreadForShop(),
  ]);

  return (
    <ConsoleShell
      user={user}
      title="ระบบหลังร้าน"
      subtitle="เจ้าของร้าน / ช่าง"
      groups={[
        {
          items: [{ href: "/owner", label: "แดชบอร์ดภาพรวม" }],
        },
        {
          title: "งานประจำวัน",
          items: [
            { href: "/owner/requests", label: "คำขอจองใหม่", badge: pending },
            { href: "/owner/calendar", label: "ปฏิทินงานนัดหมาย" },
            { href: "/owner/chat", label: "แชตลูกค้า", badge: unread },
            { href: "/owner/payments", label: "รับเงินและตรวจสลิป" },
          ],
        },
        {
          title: "ข้อมูลร้าน",
          items: [
            { href: "/owner/promotions", label: "โปรโมชัน" },
            { href: "/owner/members", label: "สมาชิกและแต้มสะสม" },
            { href: "/owner/staff", label: "ช่างและตารางงาน" },
          ],
        },
      ]}
    >
      {children}
    </ConsoleShell>
  );
}
