import Link from "next/link";
import type { Metadata } from "next";
import { formatThaiDate } from "@/lib/datetime";
import { requireUser } from "@/lib/guard";
import { cn, formatBaht } from "@/lib/utils";
import { getShopProfile } from "@/server/services/catalog";
import {
  POINT_TYPE_LABEL,
  getBalance,
  getPointSettings,
  listTransactions,
} from "@/server/services/points";

export const metadata: Metadata = { title: "แต้มสะสม" };

export default async function MyPointsPage() {
  const user = await requireUser();
  const [balance, transactions, settings, shop] = await Promise.all([
    getBalance(user.id),
    listTransactions(user.id),
    getPointSettings(),
    getShopProfile(),
  ]);

  const earned = transactions
    .filter((row) => row.points > 0)
    .reduce((sum, row) => sum + row.points, 0);
  const used = transactions
    .filter((row) => row.points < 0)
    .reduce((sum, row) => sum + Math.abs(row.points), 0);

  return (
    <div>
      <h1 className="nb-section-title">แต้มสะสม</h1>
      <div className="nb-rule mt-2 mb-5" />

      <section className="nb-card bg-nb-blue p-6 text-white">
        <p className="text-sm text-white/85">แต้มคงเหลือของคุณ</p>
        <p className="nb-display mt-1 text-5xl">{balance.toLocaleString("th-TH")}</p>
        <p className="mt-1 text-sm text-white/85">
          แลกเป็นส่วนลดได้ {formatBaht(balance * settings.pointValueBaht)}
        </p>

        <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-white/30 pt-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-white/80">ได้รับสะสม</dt>
            <dd className="text-lg font-semibold">{earned.toLocaleString("th-TH")} แต้ม</dd>
          </div>
          <div>
            <dt className="text-white/80">ใช้ไปแล้ว</dt>
            <dd className="text-lg font-semibold">{used.toLocaleString("th-TH")} แต้ม</dd>
          </div>
          <div>
            <dt className="text-white/80">อัตราการรับแต้ม</dt>
            <dd className="text-lg font-semibold">ทุก {settings.bahtPerPoint} บาท = 1 แต้ม</dd>
          </div>
        </dl>

        <Link href="/booking" className="nb-btn nb-btn-yellow mt-5">
          จองคิวและใช้แต้ม
        </Link>
      </section>

      <section className="mt-6">
        <h2 className="text-lg font-semibold">ประวัติแต้ม</h2>
        <div className="nb-rule mt-2 mb-3 w-16" />

        {transactions.length === 0 ? (
          <p className="nb-card-flat p-6 text-center text-sm text-nb-muted">
            ยังไม่มีรายการแต้ม เริ่มสะสมได้จากการใช้บริการครั้งแรก
          </p>
        ) : (
          <div className="nb-table-wrap">
            <table className="nb-table min-w-[30rem]">
              <thead>
                <tr>
                  <th scope="col">วันที่</th>
                  <th scope="col">รายการ</th>
                  <th scope="col">รายละเอียด</th>
                  <th scope="col" className="text-right">
                    แต้ม
                  </th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((row) => (
                  <tr key={row.id}>
                    <th scope="row" className="whitespace-nowrap">
                      {formatThaiDate(row.createdAt)}
                    </th>
                    <td>
                      <span
                        className={cn(
                          "nb-chip",
                          row.points > 0
                            ? "border-nb-line bg-nb-blue text-white"
                            : "border-nb-border bg-nb-soft text-nb-body",
                        )}
                      >
                        {POINT_TYPE_LABEL[row.type]}
                      </span>
                    </td>
                    <td className="text-sm">{row.note ?? "-"}</td>
                    <td
                      className={cn(
                        "text-right font-semibold whitespace-nowrap",
                        row.points > 0 ? "text-nb-blue-dark" : "text-nb-red",
                      )}
                    >
                      {row.points > 0 ? "+" : ""}
                      {row.points.toLocaleString("th-TH")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="mt-5 text-sm text-nb-muted">
        แต้มสะสมนี้ย้ายมาจากบัตรสะสมแต้มทาง LINE ของร้าน
        หากมีแต้มเดิมที่ยังไม่ถูกย้ายเข้าระบบ แจ้งทางร้านได้ที่หน้าแชต
        {shop.lineUrl ? " หรือทางไลน์ของร้าน" : ""}
      </p>
    </div>
  );
}
