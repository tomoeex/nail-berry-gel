import { cn, formatBaht } from "@/lib/utils";
import type { ServicePopularity } from "@/server/services/reports";

/**
 * การ์ดตัวเลขสรุป
 * ใช้พื้นขาวเป็นหลักและใส่แถบสีบาง ๆ ด้านซ้ายแทนการถมสีทั้งใบ
 * เพื่อให้หน้าจอหลังร้านที่มีตัวเลขเยอะไม่แสบตาและอ่านง่ายขึ้น
 */
export function StatTile({
  label,
  value,
  caption,
  tone = "plain",
  href,
}: {
  label: string;
  value: string;
  caption?: string;
  tone?: "plain" | "red" | "blue" | "yellow";
  href?: string;
}) {
  const content = (
    <>
      <p className="text-sm font-medium text-nb-muted">{label}</p>
      <p className="nb-display mt-1 text-[1.75rem] text-nb-ink">{value}</p>
      {caption ? <p className="mt-0.5 text-xs text-nb-muted">{caption}</p> : null}
    </>
  );

  const className = cn(
    "block border border-nb-border bg-nb-surface p-5 border-l-4",
    tone === "plain" && "border-l-nb-border",
    tone === "red" && "border-l-nb-red",
    tone === "blue" && "border-l-nb-blue",
    tone === "yellow" && "border-l-nb-yellow",
    href && "transition-colors hover:bg-nb-yellow-soft",
  );

  if (href) {
    return (
      <a href={href} className={className}>
        {content}
      </a>
    );
  }

  return <div className={className}>{content}</div>;
}

/** แถบเปรียบเทียบบริการยอดนิยม (ชุดข้อมูลเดียว ใช้สีเดียวทั้งหมด) */
export function ServiceBarList({ items }: { items: ServicePopularity[] }) {
  const max = Math.max(1, ...items.map((item) => item.bookings));

  if (items.length === 0) {
    return <p className="py-6 text-center text-sm text-nb-muted">ยังไม่มีข้อมูลการใช้บริการ</p>;
  }

  return (
    <ul className="space-y-4">
      {items.map((item) => (
        <li key={item.serviceId}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
            <span className="font-semibold text-nb-ink">{item.serviceName}</span>
            <span className="text-nb-muted">
              {item.bookings} ครั้ง · {formatBaht(item.revenue)}
            </span>
          </div>
          <div className="mt-1.5 h-2.5 w-full rounded-full bg-nb-soft">
            <div
              className="h-2.5 rounded-full bg-nb-blue"
              style={{ width: `${Math.max(6, (item.bookings / max) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
