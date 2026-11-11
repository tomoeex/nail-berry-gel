import { PrismaClient } from "@prisma/client";
import type { Backend, FindOptions, Table } from "./index";
import { PRIMARY_KEY, type TableName } from "./types";

/**
 * โหมดใช้งานจริง: PostgreSQL (Supabase) ผ่าน Prisma
 * ใช้เมื่อมีการตั้งค่า DATABASE_URL
 */

const globalForPrisma = globalThis as unknown as { __prisma?: PrismaClient };

/** สร้าง PrismaClient แบบ lazy เพื่อไม่ให้โหมด DEMO (ไม่มี DATABASE_URL) ล้ม */
export function getPrisma(): PrismaClient {
  if (!globalForPrisma.__prisma) {
    globalForPrisma.__prisma = new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
    });
  }
  return globalForPrisma.__prisma;
}

type Delegate = {
  findMany(args?: unknown): Promise<unknown[]>;
  findFirst(args?: unknown): Promise<unknown>;
  findUnique(args: unknown): Promise<unknown>;
  create(args: unknown): Promise<unknown>;
  update(args: unknown): Promise<unknown>;
  delete(args: unknown): Promise<unknown>;
  count(args?: unknown): Promise<number>;
};

function cleanWhere<T extends object>(where?: Partial<T>) {
  if (!where) return undefined;
  const entries = Object.entries(where).filter(([, value]) => value !== undefined);
  return entries.length ? Object.fromEntries(entries) : undefined;
}

function toOrderBy<T extends object>(options?: FindOptions<T>) {
  if (!options?.orderBy?.length) return undefined;
  return options.orderBy.map(([field, dir]) => ({ [field as string]: dir }));
}

function prismaTable<T extends object>(name: TableName): Table<T> {
  const pk = PRIMARY_KEY[name];
  const delegate = () => (getPrisma() as unknown as Record<string, Delegate>)[name];

  return {
    async findMany(where, options) {
      return (await delegate().findMany({
        where: cleanWhere(where),
        orderBy: toOrderBy(options),
        take: options?.take,
      })) as T[];
    },
    async findFirst(where, options) {
      return (await delegate().findFirst({
        where: cleanWhere(where),
        orderBy: toOrderBy(options),
      })) as T | null;
    },
    async findById(id) {
      return (await delegate().findUnique({ where: { [pk]: id } })) as T | null;
    },
    async create(data) {
      return (await delegate().create({ data })) as T;
    },
    async update(id, data) {
      return (await delegate().update({ where: { [pk]: id }, data })) as T;
    },
    async remove(id) {
      await delegate().delete({ where: { [pk]: id } });
    },
    async count(where) {
      return delegate().count({ where: cleanWhere(where) });
    },
  };
}

export function createPrismaBackend(): Backend {
  return {
    customer: prismaTable("customer"),
    booking: prismaTable("booking"),
    bookingItem: prismaTable("bookingItem"),
    service: prismaTable("service"),
    staff: prismaTable("staff"),
    review: prismaTable("review"),
    promotion: prismaTable("promotion"),
    payment: prismaTable("payment"),
    message: prismaTable("message"),
    otpCode: prismaTable("otpCode"),
    securityLog: prismaTable("securityLog"),
    pointTransaction: prismaTable("pointTransaction"),
    shopProfile: prismaTable("shopProfile"),
  };
}
