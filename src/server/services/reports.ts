import { dayjs, isSameDay } from "@/lib/datetime";
import { listBookings, type BookingDetail } from "./bookings";
import { paidAmount } from "./payments";

/** 5.0 ข้อมูลรายงานสรุปและสถิติ (แดชบอร์ด) */

const COUNTED_STATUSES = ["CONFIRMED", "RESCHEDULED", "COMPLETED"] as const;

export interface MonthlyRevenuePoint {
  key: string; // YYYY-MM
  label: string; // ม.ค. 68
  revenue: number;
  bookings: number;
}

export interface ServicePopularity {
  serviceId: string;
  serviceName: string;
  bookings: number;
  revenue: number;
}

export interface DashboardSummary {
  totalRevenue: number;
  totalBookings: number;
  pendingRequests: number;
  activeCustomers: number;
  completionRate: number;
  monthly: MonthlyRevenuePoint[];
  popular: ServicePopularity[];
  today: {
    bookings: number;
    pending: number;
    received: number;
    expected: number;
  };
  growthPercent: number | null;
}

function countsTowardRevenue(booking: BookingDetail): boolean {
  return (COUNTED_STATUSES as readonly string[]).includes(booking.status);
}

export function monthlyRevenue(bookings: BookingDetail[], months = 6): MonthlyRevenuePoint[] {
  const points: MonthlyRevenuePoint[] = [];

  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const cursor = dayjs().subtract(offset, "month");
    const key = cursor.format("YYYY-MM");
    const monthBookings = bookings.filter(
      (booking) => dayjs(booking.bookingDate).format("YYYY-MM") === key && countsTowardRevenue(booking),
    );

    points.push({
      key,
      label: cursor.format("MMM BB"),
      revenue: monthBookings.reduce((sum, booking) => sum + booking.totalPrice, 0),
      bookings: monthBookings.length,
    });
  }

  return points;
}

export function popularServices(bookings: BookingDetail[], take = 5): ServicePopularity[] {
  const map = new Map<string, ServicePopularity>();

  for (const booking of bookings) {
    if (!countsTowardRevenue(booking)) continue;

    // หนึ่งคิวมีได้หลายบริการ จึงนับจากรายการย่อยเพื่อให้สถิติครบทุกบริการ
    const items = booking.items.length
      ? booking.items
      : booking.service
        ? [
            {
              serviceId: booking.serviceId,
              serviceName: booking.service.serviceName,
              unitPrice: booking.totalPrice,
            },
          ]
        : [];

    for (const item of items) {
      const current = map.get(item.serviceId) ?? {
        serviceId: item.serviceId,
        serviceName: item.serviceName,
        bookings: 0,
        revenue: 0,
      };
      current.bookings += 1;
      current.revenue += item.unitPrice;
      map.set(item.serviceId, current);
    }
  }

  return [...map.values()].sort((a, b) => b.bookings - a.bookings).slice(0, take);
}

export async function dashboardSummary(): Promise<DashboardSummary> {
  const bookings = await listBookings();
  const counted = bookings.filter(countsTowardRevenue);
  const monthly = monthlyRevenue(bookings);
  const todayBookings = bookings.filter((booking) => isSameDay(booking.bookingDate, new Date()));

  const thisMonth = monthly.at(-1)?.revenue ?? 0;
  const lastMonth = monthly.at(-2)?.revenue ?? 0;
  const growthPercent =
    lastMonth > 0 ? Math.round(((thisMonth - lastMonth) / lastMonth) * 100) : null;

  return {
    totalRevenue: counted.reduce((sum, booking) => sum + booking.totalPrice, 0),
    totalBookings: bookings.length,
    pendingRequests: bookings.filter((booking) => booking.status === "PENDING").length,
    activeCustomers: new Set(bookings.map((booking) => booking.custId)).size,
    completionRate: bookings.length
      ? Math.round(
          (bookings.filter((booking) => booking.status === "COMPLETED").length / bookings.length) *
            100,
        )
      : 0,
    monthly,
    popular: popularServices(bookings),
    today: {
      bookings: todayBookings.length,
      pending: todayBookings.filter((booking) => booking.status === "PENDING").length,
      received: todayBookings.reduce((sum, booking) => sum + paidAmount(booking), 0),
      expected: todayBookings
        .filter((booking) => booking.status !== "REJECTED" && booking.status !== "CANCELLED")
        .reduce((sum, booking) => sum + booking.totalPrice, 0),
    },
    growthPercent,
  };
}
