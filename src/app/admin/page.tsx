import { RevenueChart } from "@/components/dashboard/revenue-chart";
import { ServiceBarList, StatTile } from "@/components/dashboard/stat-tiles";
import { formatThaiDateLong } from "@/lib/datetime";
import { formatBaht } from "@/lib/utils";
import { dashboardSummary } from "@/server/services/reports";
import { HAS_DATABASE } from "@/server/db";

export default async function AdminDashboardPage() {
  const summary = await dashboardSummary();

  return (
    <div className="space-y-6">
      <header>
        <h1 className="nb-display text-4xl">
          แดชบอร์ดสรุปสถิติ <span className="text-nb-blue">(DASHBOARD)</span>
        </h1>
        <p className="text-sm text-nb-muted">ข้อมูล ณ {formatThaiDateLong(new Date())}</p>
      </header>

      {!HAS_DATABASE ? (
        <p className="border-2 border-nb-yellow bg-nb-yellow/30 px-3 py-2 text-sm">
          ขณะนี้ทำงานในโหมด DEMO (ยังไม่ได้ตั้งค่า DATABASE_URL) ข้อมูลจะรีเซ็ตเมื่อรีสตาร์ทเซิร์ฟเวอร์
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label="รายได้รวม"
          value={formatBaht(summary.totalRevenue)}
          caption={
            summary.growthPercent === null
              ? "ยังไม่มีข้อมูลเดือนก่อนหน้า"
              : `${summary.growthPercent >= 0 ? "+" : ""}${summary.growthPercent}% จากเดือนก่อน`
          }
          tone="blue"
        />
        <StatTile label="จำนวนการนัดหมาย" value={String(summary.totalBookings)} caption="ทุกสถานะ" />
        <StatTile
          label="รอการอนุมัติ"
          value={String(summary.pendingRequests)}
          caption="คำขอจองใหม่"
          tone="yellow"
        />
        <StatTile
          label="ลูกค้าที่ใช้บริการ"
          value={String(summary.activeCustomers)}
          caption={`ปิดงานสำเร็จ ${summary.completionRate}%`}
        />
      </div>

      <section className="nb-card p-4 sm:p-5">
        <h2 className="text-lg font-semibold">รายงานสรุปรายได้รายเดือน</h2>
        <p className="mb-3 text-xs text-nb-muted">
          ใช้ประกอบการวางแผนการตลาดและประเมินจุดคุ้มทุนของร้าน
        </p>
        <RevenueChart data={summary.monthly} />
      </section>

      <section className="nb-card p-4 sm:p-5">
        <h2 className="text-lg font-semibold">รายการบริการที่นิยม</h2>
        <div className="mt-3">
          <ServiceBarList items={summary.popular} />
        </div>
      </section>
    </div>
  );
}
