import { createMemoryBackend } from "./memory";
import { createPrismaBackend } from "./prisma-backend";
import type {
  BookingItemRow,
  BookingRow,
  CustomerRow,
  MessageRow,
  OtpCodeRow,
  PaymentRow,
  PointTransactionRow,
  PromotionRow,
  ReviewRow,
  SecurityLogRow,
  ServiceRow,
  ShopProfileRow,
  StaffRow,
} from "./types";

export type OrderBy<T> = [keyof T, "asc" | "desc"][];

export interface FindOptions<T> {
  orderBy?: OrderBy<T>;
  take?: number;
}

export interface Table<T> {
  findMany(where?: Partial<T>, options?: FindOptions<T>): Promise<T[]>;
  findFirst(where: Partial<T>, options?: FindOptions<T>): Promise<T | null>;
  findById(id: string): Promise<T | null>;
  create(data: T): Promise<T>;
  update(id: string, data: Partial<T>): Promise<T>;
  remove(id: string): Promise<void>;
  count(where?: Partial<T>): Promise<number>;
}

export interface Backend {
  customer: Table<CustomerRow>;
  booking: Table<BookingRow>;
  bookingItem: Table<BookingItemRow>;
  service: Table<ServiceRow>;
  staff: Table<StaffRow>;
  review: Table<ReviewRow>;
  promotion: Table<PromotionRow>;
  payment: Table<PaymentRow>;
  message: Table<MessageRow>;
  otpCode: Table<OtpCodeRow>;
  securityLog: Table<SecurityLogRow>;
  pointTransaction: Table<PointTransactionRow>;
  shopProfile: Table<ShopProfileRow>;
}

/**
 * มีค่า DATABASE_URL = ใช้ PostgreSQL ผ่าน Prisma (ขอบเขตเชิงเทคนิคข้อ 3)
 * ไม่มีค่า              = DEMO MODE เก็บข้อมูลในหน่วยความจำ เพื่อให้เปิดดูหน้าจอได้ทันที
 */
export const HAS_DATABASE = Boolean(process.env.DATABASE_URL);

const globalForDb = globalThis as unknown as { __nailBerryDb?: Backend };

export const db: Backend =
  globalForDb.__nailBerryDb ??
  (globalForDb.__nailBerryDb = HAS_DATABASE ? createPrismaBackend() : createMemoryBackend());

export * from "./types";
