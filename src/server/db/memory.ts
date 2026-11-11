import type { Backend, FindOptions, Table } from "./index";
import {
  bookingItemsSeed,
  bookingsSeed,
  customersSeed,
  messagesSeed,
  paymentsSeed,
  pointsSeed,
  promotionsSeed,
  reviewsSeed,
  servicesSeed,
  shopProfileSeed,
  staffSeed,
} from "./seed-data";
import { PRIMARY_KEY, type TableName } from "./types";

/**
 * DEMO MODE: เก็บข้อมูลไว้ในหน่วยความจำของเซิร์ฟเวอร์
 * ใช้เมื่อยังไม่ได้ตั้งค่า DATABASE_URL เพื่อให้เปิดดูทุกหน้าจอได้ทันที
 * ข้อมูลจะกลับเป็นค่าตั้งต้นทุกครั้งที่รีสตาร์ทเซิร์ฟเวอร์
 */

function clone<T>(row: T): T {
  if (Array.isArray(row)) return row.map(clone) as unknown as T;
  if (row instanceof Date) return new Date(row.getTime()) as unknown as T;
  if (row && typeof row === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(row as Record<string, unknown>)) out[k] = clone(v);
    return out as T;
  }
  return row;
}

function sameValue(a: unknown, b: unknown): boolean {
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  if (a instanceof Date && typeof b === "string") return a.getTime() === new Date(b).getTime();
  return a === b;
}

function matches<T extends object>(row: T, where?: Partial<T>): boolean {
  if (!where) return true;
  return Object.entries(where).every(([key, value]) =>
    value === undefined ? true : sameValue((row as Record<string, unknown>)[key], value),
  );
}

function applyOptions<T extends object>(rows: T[], options?: FindOptions<T>): T[] {
  let out = rows;
  if (options?.orderBy?.length) {
    out = [...out].sort((a, b) => {
      for (const [field, dir] of options.orderBy!) {
        const av = a[field] as unknown;
        const bv = b[field] as unknown;
        const an = av instanceof Date ? av.getTime() : av;
        const bn = bv instanceof Date ? bv.getTime() : bv;
        if (an === bn) continue;
        if (an === null || an === undefined) return 1;
        if (bn === null || bn === undefined) return -1;
        const cmp = an < bn ? -1 : 1;
        return dir === "asc" ? cmp : -cmp;
      }
      return 0;
    });
  }
  if (options?.take !== undefined) out = out.slice(0, options.take);
  return out;
}

function memoryTable<T extends object>(name: TableName, seed: T[]): Table<T> {
  const pk = PRIMARY_KEY[name] as keyof T;
  const rows: T[] = seed.map(clone);

  const indexOf = (id: string) => rows.findIndex((row) => String(row[pk]) === id);

  return {
    async findMany(where, options) {
      return applyOptions(
        rows.filter((row) => matches(row, where)),
        options,
      ).map(clone);
    },
    async findFirst(where, options) {
      const found = applyOptions(
        rows.filter((row) => matches(row, where)),
        options,
      )[0];
      return found ? clone(found) : null;
    },
    async findById(id) {
      const found = rows[indexOf(id)];
      return found ? clone(found) : null;
    },
    async create(data) {
      const row = clone(data);
      rows.push(row);
      return clone(row);
    },
    async update(id, data) {
      const index = indexOf(id);
      if (index < 0) throw new Error(`[${name}] ไม่พบข้อมูลรหัส ${id}`);
      const next = { ...rows[index], ...clone(data) } as T;
      rows[index] = next;
      return clone(next);
    },
    async remove(id) {
      const index = indexOf(id);
      if (index >= 0) rows.splice(index, 1);
    },
    async count(where) {
      return rows.filter((row) => matches(row, where)).length;
    },
  };
}

export function createMemoryBackend(): Backend {
  return {
    customer: memoryTable("customer", customersSeed),
    booking: memoryTable("booking", bookingsSeed),
    bookingItem: memoryTable("bookingItem", bookingItemsSeed),
    service: memoryTable("service", servicesSeed),
    staff: memoryTable("staff", staffSeed),
    review: memoryTable("review", reviewsSeed),
    promotion: memoryTable("promotion", promotionsSeed),
    payment: memoryTable("payment", paymentsSeed),
    message: memoryTable("message", messagesSeed),
    otpCode: memoryTable("otpCode", []),
    securityLog: memoryTable("securityLog", []),
    pointTransaction: memoryTable("pointTransaction", pointsSeed),
    shopProfile: memoryTable("shopProfile", [shopProfileSeed]),
  };
}
