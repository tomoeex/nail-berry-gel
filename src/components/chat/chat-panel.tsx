"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { ImagePicker } from "@/components/ui/image-picker";
import { formatThaiDateTime } from "@/lib/datetime";
import { cn } from "@/lib/utils";
import { pollMessagesAction, sendMessageAction } from "@/server/actions/chat-actions";
import { idleState } from "@/server/actions/types";
import type { MessageRow } from "@/server/db/types";

interface ChatPanelProps {
  custId: string;
  viewer: "CUSTOMER" | "SHOP";
  initialMessages: MessageRow[];
  title: string;
  bookingId?: string | null;
  /** ช่วงเวลาดึงข้อความใหม่ (มิลลิวินาที) */
  pollMs?: number;
}

/**
 * ห้องแชตระหว่างลูกค้ากับร้าน
 * ดึงข้อความใหม่เป็นช่วง ๆ (polling) เพื่อให้ทำงานได้โดยไม่ต้องพึ่ง Realtime server
 * ถ้าเปิดใช้ Supabase Realtime แล้ว สามารถเปลี่ยนมาฟัง channel แทน polling ได้
 */
export function ChatPanel({
  custId,
  viewer,
  initialMessages,
  title,
  bookingId,
  pollMs = 5000,
}: ChatPanelProps) {
  const [messages, setMessages] = useState<MessageRow[]>(initialMessages);
  const [image, setImage] = useState<string | null>(null);
  const [state, formAction] = useActionState(sendMessageAction, idleState);
  const listRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    let active = true;
    const timer = setInterval(async () => {
      const next = await pollMessagesAction(custId);
      if (active) setMessages(next);
    }, pollMs);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [custId, pollMs]);

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      setImage(null);
      void pollMessagesAction(custId).then(setMessages);
    }
  }, [state, custId]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length]);

  return (
    <section className="nb-card flex h-[32rem] flex-col">
      <header className="flex items-center justify-between border-b-2 border-nb-line bg-nb-blue px-4 py-2 text-white">
        <h2 className="text-sm font-semibold">{title}</h2>
        <span className="text-[11px] text-white/75">อัปเดตอัตโนมัติทุก {pollMs / 1000} วินาที</span>
      </header>

      <div ref={listRef} className="nb-scroll flex-1 space-y-3 overflow-y-auto bg-nb-paper p-4">
        {messages.length === 0 ? (
          <p className="py-10 text-center text-sm text-nb-muted">
            ยังไม่มีข้อความ เริ่มทักทายร้านได้เลย
          </p>
        ) : null}

        {messages.map((message) => {
          const mine = message.sender === viewer;
          return (
            <div key={message.messageId} className={cn("flex", mine ? "justify-end" : "justify-start")}>
              <div
                className={cn(
                  "max-w-[85%] border-2 border-nb-line px-3 py-2 text-sm",
                  mine ? "bg-nb-yellow" : "bg-white",
                )}
              >
                {message.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={message.imageUrl}
                    alt="รูปที่ส่งในแชต"
                    className="mb-2 max-h-48 w-full border border-nb-line object-contain"
                  />
                ) : null}
                {message.text ? <p className="whitespace-pre-wrap">{message.text}</p> : null}
                <p className="mt-1 text-[10px] text-nb-muted">
                  {formatThaiDateTime(message.createdAt)}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <form ref={formRef} action={formAction} className="border-t-2 border-nb-line bg-white p-3">
        <input type="hidden" name="custId" value={custId} />
        {bookingId ? <input type="hidden" name="bookingId" value={bookingId} /> : null}
        <input type="hidden" name="imageUrl" value={image ?? ""} />

        {state.error ? (
          <p role="alert" className="mb-2 text-xs font-semibold text-nb-red">
            {state.error}
          </p>
        ) : null}

        <div className="flex gap-2">
          <label className="sr-only" htmlFor="chat-text">
            ข้อความ
          </label>
          <input
            id="chat-text"
            name="text"
            className="nb-input flex-1"
            placeholder="พิมพ์ข้อความถึงอีกฝ่าย..."
            maxLength={1000}
            autoComplete="off"
          />
          <button type="submit" className="nb-btn nb-btn-red px-4">
            ส่ง
          </button>
        </div>

        <details className="mt-2">
          <summary className="cursor-pointer text-xs font-semibold">แนบรูปภาพ</summary>
          <ImagePicker label="รูปที่จะส่ง" onChange={setImage} />
        </details>
      </form>
    </section>
  );
}
