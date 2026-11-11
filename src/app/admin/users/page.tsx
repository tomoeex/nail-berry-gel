import type { Metadata } from "next";
import { RoleSelector, ToggleUserButton } from "@/components/admin/user-row-actions";
import { UserCardList } from "@/components/admin/user-card-list";
import { formatThaiDate } from "@/lib/datetime";
import { cn } from "@/lib/utils";
import { listUsers } from "@/server/services/accounts";
import { getBalances } from "@/server/services/points";

export const metadata: Metadata = { title: "บัญชีผู้ใช้และสิทธิ์" };

export default async function AdminUsersPage() {
  const [users, balances] = await Promise.all([listUsers(), getBalances()]);
  const suspended = users.filter((user) => !user.isActive).length;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="nb-display text-3xl">บัญชีผู้ใช้และสิทธิ์การเข้าถึง</h1>
        <p className="nb-lead text-sm">
          กำหนดบทบาทตามหลัก Role-Based Access Control ทั้งหมด {users.length} บัญชี
          {suspended > 0 ? ` · ถูกระงับอยู่ ${suspended} บัญชี` : ""}
        </p>
      </header>

      <UserCardList users={users} balances={balances} />

      <div className="nb-table-wrap hidden lg:block">
        <table className="nb-table min-w-[52rem]">
          <thead>
            <tr>
              <th scope="col">ผู้ใช้งาน</th>
              <th scope="col">ติดต่อ</th>
              <th scope="col" className="text-right">
                แต้มสะสม
              </th>
              <th scope="col">สิทธิ์การใช้งาน</th>
              <th scope="col">สถานะบัญชี</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.custId} className={cn(!user.isActive && "bg-nb-red-soft")}>
                <th scope="row" className="font-semibold">
                  {user.name}
                  <span className="block font-mono text-xs font-normal text-nb-muted">
                    @{user.username}
                  </span>
                  <span className="block text-xs font-normal text-nb-muted">
                    สมัคร {formatThaiDate(user.createdAt)}
                  </span>
                </th>
                <td className="text-sm">
                  <span className="block">{user.phone ?? "-"}</span>
                  <span className="block text-nb-muted">{user.email ?? "-"}</span>
                </td>
                <td className="text-right font-semibold whitespace-nowrap">
                  {(balances.get(user.custId) ?? 0).toLocaleString("th-TH")}
                </td>
                <td>
                  <RoleSelector custId={user.custId} role={user.role} />
                </td>
                <td>
                  <div className="flex items-center gap-2 whitespace-nowrap">
                    <span
                      className={cn(
                        "nb-chip",
                        user.isActive
                          ? "border-nb-border bg-nb-soft text-nb-body"
                          : "border-nb-line bg-nb-red text-white",
                      )}
                    >
                      <span aria-hidden="true">{user.isActive ? "✓" : "✕"}</span>
                      {user.isActive ? "ใช้งานได้" : "ถูกระงับ"}
                    </span>
                    <ToggleUserButton custId={user.custId} isActive={user.isActive} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-sm text-nb-muted">
        เปลี่ยนสิทธิ์แล้วกด &quot;บันทึก&quot; ในแถวนั้น ระบบจะบันทึกเหตุการณ์ลงหน้า
        &quot;บันทึกความปลอดภัย&quot; ทุกครั้ง และไม่อนุญาตให้แก้สิทธิ์หรือระงับบัญชีของตัวเอง
      </p>
    </div>
  );
}
