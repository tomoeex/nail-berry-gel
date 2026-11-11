import type { Metadata } from "next";
import { PointAdjustForm } from "@/components/owner/point-adjust-form";
import { StatTile } from "@/components/dashboard/stat-tiles";
import { formatThaiDate } from "@/lib/datetime";
import { formatBaht } from "@/lib/utils";
import { listUsers } from "@/server/services/accounts";
import { listBookings } from "@/server/services/bookings";
import { getPointSettings, getBalances } from "@/server/services/points";

export const metadata: Metadata = { title: "สมาชิกและแต้มสะสม" };

export default async function OwnerMembersPage() {
  const [users, balances, bookings, settings] = await Promise.all([
    listUsers(),
    getBalances(),
    listBookings(),
    getPointSettings(),
  ]);

  const customers = users.filter((user) => user.role === "CUSTOMER");
  const spentByCustomer = new Map<string, number>();
  for (const booking of bookings) {
    if (booking.status !== "COMPLETED") continue;
    spentByCustomer.set(
      booking.custId,
      (spentByCustomer.get(booking.custId) ?? 0) + booking.totalPrice,
    );
  }

  const totalPoints = [...balances.values()].reduce((sum, value) => sum + value, 0);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="nb-display text-3xl">สมาชิกและแต้มสะสม</h1>
        <p className="text-sm text-nb-muted">
          ระบบสะสมแต้มในเว็บ ใช้แทนบัตรสะสมแต้มทาง LINE เดิม
          แต้มเดิมของลูกค้าย้ายเข้าระบบได้ด้วยปุ่ม &quot;ปรับแต้ม&quot;
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile label="สมาชิกทั้งหมด" value={String(customers.length)} caption="คน" tone="blue" />
        <StatTile
          label="แต้มคงเหลือรวม"
          value={totalPoints.toLocaleString("th-TH")}
          caption={`คิดเป็นส่วนลด ${formatBaht(totalPoints * settings.pointValueBaht)}`}
          tone="yellow"
        />
        <StatTile
          label="กติกาปัจจุบัน"
          value={`${settings.bahtPerPoint} บาท = 1 แต้ม`}
          caption={`1 แต้ม = ส่วนลด ${formatBaht(settings.pointValueBaht)}`}
        />
      </div>

      {/* จอเล็กแสดงเป็นการ์ด อ่านง่ายกว่าตาราง 6 คอลัมน์ */}
      <ul className="space-y-3 lg:hidden">
        {customers.map((customer) => (
          <li key={customer.custId} className="nb-card-flat p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold text-nb-ink">{customer.name}</p>
                <p className="font-mono text-xs text-nb-muted">@{customer.username}</p>
              </div>
              <p className="text-right">
                <span className="nb-display text-xl">
                  {(balances.get(customer.custId) ?? 0).toLocaleString("th-TH")}
                </span>
                <span className="ml-1 text-sm text-nb-muted">แต้ม</span>
              </p>
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
              <div>
                <dt className="inline text-nb-muted">เบอร์: </dt>
                <dd className="inline">{customer.phone ?? "-"}</dd>
              </div>
              <div>
                <dt className="inline text-nb-muted">ใช้จ่าย: </dt>
                <dd className="inline">{formatBaht(spentByCustomer.get(customer.custId) ?? 0)}</dd>
              </div>
            </dl>
            <div className="mt-3 border-t border-nb-border pt-3">
              <PointAdjustForm custId={customer.custId} name={customer.name} />
            </div>
          </li>
        ))}
      </ul>

      <div className="nb-table-wrap hidden lg:block">
        <table className="nb-table min-w-[44rem]">
          <thead>
            <tr>
              <th scope="col">สมาชิก</th>
              <th scope="col">ติดต่อ</th>
              <th scope="col">สมัครเมื่อ</th>
              <th scope="col" className="text-right">
                ยอดใช้จ่าย
              </th>
              <th scope="col" className="text-right">
                แต้มคงเหลือ
              </th>
              <th scope="col" className="text-right">
                จัดการ
              </th>
            </tr>
          </thead>
          <tbody>
            {customers.map((customer) => (
              <tr key={customer.custId}>
                <th scope="row" className="font-semibold">
                  {customer.name}
                  <span className="block font-mono text-xs font-normal text-nb-muted">
                    @{customer.username}
                  </span>
                </th>
                <td className="text-sm">{customer.phone ?? "-"}</td>
                <td className="text-sm whitespace-nowrap">{formatThaiDate(customer.createdAt)}</td>
                <td className="text-right whitespace-nowrap">
                  {formatBaht(spentByCustomer.get(customer.custId) ?? 0)}
                </td>
                <td className="text-right font-semibold whitespace-nowrap">
                  {(balances.get(customer.custId) ?? 0).toLocaleString("th-TH")} แต้ม
                </td>
                <td>
                  <div className="flex flex-col items-end">
                    <PointAdjustForm custId={customer.custId} name={customer.name} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
