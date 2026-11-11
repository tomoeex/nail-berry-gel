import { newId } from "@/lib/utils";
import { db } from "@/server/db";
import type { CustomerRow, MessageRow, MessageSender } from "@/server/db/types";

/** ระบบแชตภายใน (ขอบเขตเชิงเทคนิคข้อ 5) — 1 ห้องต่อลูกค้า 1 คน */

export interface ChatThread {
  customer: CustomerRow;
  lastMessage: MessageRow | null;
  unread: number;
}

export async function listMessages(custId: string): Promise<MessageRow[]> {
  return db.message.findMany({ custId }, { orderBy: [["createdAt", "asc"]] });
}

export async function sendMessage(input: {
  custId: string;
  sender: MessageSender;
  text?: string | null;
  imageUrl?: string | null;
  bookingId?: string | null;
}): Promise<MessageRow> {
  return db.message.create({
    messageId: newId("msg"),
    custId: input.custId,
    bookingId: input.bookingId ?? null,
    sender: input.sender,
    text: input.text?.trim() || null,
    imageUrl: input.imageUrl ?? null,
    readAt: null,
    createdAt: new Date(),
  });
}

/** ศูนย์รวมการสนทนาของเจ้าของร้าน (Chat Center) */
export async function listThreads(): Promise<ChatThread[]> {
  const [messages, customers] = await Promise.all([
    db.message.findMany(undefined, { orderBy: [["createdAt", "asc"]] }),
    db.customer.findMany({ role: "CUSTOMER" }),
  ]);

  return customers
    .map((customer) => {
      const thread = messages.filter((message) => message.custId === customer.custId);
      return {
        customer,
        lastMessage: thread.at(-1) ?? null,
        unread: thread.filter((message) => message.sender === "CUSTOMER" && !message.readAt).length,
      };
    })
    .filter((thread) => thread.lastMessage !== null)
    .sort(
      (a, b) =>
        (b.lastMessage?.createdAt.getTime() ?? 0) - (a.lastMessage?.createdAt.getTime() ?? 0),
    );
}

/** ทำเครื่องหมายว่าอ่านแล้วสำหรับข้อความที่อีกฝ่ายส่งมา */
export async function markThreadRead(custId: string, reader: MessageSender): Promise<void> {
  const opposite: MessageSender = reader === "SHOP" ? "CUSTOMER" : "SHOP";
  const messages = await db.message.findMany({ custId, sender: opposite });
  await Promise.all(
    messages
      .filter((message) => !message.readAt)
      .map((message) => db.message.update(message.messageId, { readAt: new Date() })),
  );
}

export async function unreadForShop(): Promise<number> {
  const threads = await listThreads();
  return threads.reduce((sum, thread) => sum + thread.unread, 0);
}
