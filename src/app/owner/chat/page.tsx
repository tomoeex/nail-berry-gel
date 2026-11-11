import Link from "next/link";
import type { Metadata } from "next";
import { ChatPanel } from "@/components/chat/chat-panel";
import { formatRelative } from "@/lib/datetime";
import { cn } from "@/lib/utils";
import { listMessages, listThreads, markThreadRead } from "@/server/services/chat";

export const metadata: Metadata = { title: "ศูนย์รวมการสนทนา" };

export default async function OwnerChatPage({
  searchParams,
}: {
  searchParams: Promise<{ cust?: string }>;
}) {
  const params = await searchParams;
  const threads = await listThreads();
  const activeId = params.cust ?? threads[0]?.customer.custId;

  if (activeId) await markThreadRead(activeId, "SHOP");
  const messages = activeId ? await listMessages(activeId) : [];
  const active = threads.find((thread) => thread.customer.custId === activeId);

  return (
    <div>
      <h1 className="nb-display text-4xl">ศูนย์รวมการสนทนา</h1>
      <p className="text-sm text-nb-muted">ตอบลูกค้าและตกลงรายละเอียดงานได้ในที่เดียว</p>
      <div className="nb-rule mt-3 mb-5 w-24" />

      <div className="grid gap-4 lg:grid-cols-[18rem_1fr]">
        <aside className="nb-card-flat h-fit">
          <h2 className="border-b-2 border-nb-line px-3 py-2 text-sm font-semibold">
            ห้องสนทนา ({threads.length})
          </h2>
          {threads.length === 0 ? (
            <p className="p-4 text-sm text-nb-muted">ยังไม่มีข้อความจากลูกค้า</p>
          ) : (
            <ul>
              {threads.map((thread) => (
                <li key={thread.customer.custId}>
                  <Link
                    href={`/owner/chat?cust=${thread.customer.custId}`}
                    className={cn(
                      "block border-b border-nb-border px-3 py-3 text-sm hover:bg-nb-paper",
                      thread.customer.custId === activeId && "bg-nb-yellow",
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{thread.customer.name}</span>
                      {thread.unread > 0 ? (
                        <span className="border-2 border-nb-line bg-nb-red px-1 text-[10px] text-white">
                          {thread.unread}
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-1 block truncate text-xs text-nb-muted">
                      {thread.lastMessage?.text ?? "ส่งรูปภาพ"}
                    </span>
                    {thread.lastMessage ? (
                      <span className="text-[10px] text-nb-muted">
                        {formatRelative(thread.lastMessage.createdAt)}
                      </span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </aside>

        {activeId ? (
          <ChatPanel
            key={activeId}
            custId={activeId}
            viewer="SHOP"
            initialMessages={messages}
            title={`คุยกับ ${active?.customer.name ?? "ลูกค้า"}`}
          />
        ) : (
          <p className="nb-card-flat grid place-items-center p-10 text-sm text-nb-muted">
            เลือกห้องสนทนาทางซ้ายเพื่อเริ่มตอบลูกค้า
          </p>
        )}
      </div>
    </div>
  );
}
