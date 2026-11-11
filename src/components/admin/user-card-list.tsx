import { RoleSelector, ToggleUserButton } from "./user-row-actions";
import { formatThaiDate } from "@/lib/datetime";
import { cn } from "@/lib/utils";
import type { CustomerRow } from "@/server/db/types";

/**
 * มุมมองการ์ดสำหรับจอเล็ก
 * ตารางผู้ใช้มี 5 คอลัมน์ ถ้าบีบลงมือถือจะอ่านไม่ออกและต้องเลื่อนซ้ายขวาตลอด
 * จึงสลับเป็นการ์ดหนึ่งใบต่อหนึ่งบัญชีแทน
 */
export function UserCardList({
  users,
  balances,
}: {
  users: CustomerRow[];
  balances: Map<string, number>;
}) {
  return (
    <ul className="space-y-3 lg:hidden">
      {users.map((user) => (
        <li
          key={user.custId}
          className={cn("nb-card-flat p-4", !user.isActive && "bg-nb-red-soft")}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-semibold text-nb-ink">{user.name}</p>
              <p className="font-mono text-xs text-nb-muted">@{user.username}</p>
            </div>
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
          </div>

          <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
            <div className="col-span-2">
              <dt className="inline text-nb-muted">ติดต่อ: </dt>
              <dd className="inline">{user.phone ?? "-"}</dd>
            </div>
            <div>
              <dt className="inline text-nb-muted">แต้มสะสม: </dt>
              <dd className="inline font-semibold">
                {(balances.get(user.custId) ?? 0).toLocaleString("th-TH")}
              </dd>
            </div>
            <div>
              <dt className="inline text-nb-muted">สมัคร: </dt>
              <dd className="inline">{formatThaiDate(user.createdAt)}</dd>
            </div>
          </dl>

          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-nb-border pt-3">
            <RoleSelector custId={user.custId} role={user.role} />
            <ToggleUserButton custId={user.custId} isActive={user.isActive} />
          </div>
        </li>
      ))}
    </ul>
  );
}
