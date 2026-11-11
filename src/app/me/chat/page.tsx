import type { Metadata } from "next";
import { ChatPanel } from "@/components/chat/chat-panel";
import { requireUser } from "@/lib/guard";
import { listMessages, markThreadRead } from "@/server/services/chat";

export const metadata: Metadata = { title: "แชตกับร้าน" };

export default async function CustomerChatPage() {
  const user = await requireUser();
  await markThreadRead(user.id, "CUSTOMER");
  const messages = await listMessages(user.id);

  return (
    <div>
      <h1 className="nb-section-title text-3xl">แชตกับร้าน</h1>
      <div className="nb-rule mt-2 mb-5 w-16" />
      <p className="mb-4 text-sm text-nb-muted">
        สอบถามรายละเอียดลายเล็บ ราคา หรือส่งหลักฐานการโอนเพิ่มเติมได้ที่ห้องนี้
      </p>

      <ChatPanel
        custId={user.id}
        viewer="CUSTOMER"
        initialMessages={messages}
        title={`ห้องแชตของ ${user.name}`}
      />
    </div>
  );
}
