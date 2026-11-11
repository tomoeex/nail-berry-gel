import { createClient } from "@supabase/supabase-js";
import { newId } from "@/lib/utils";

/**
 * ที่เก็บไฟล์รูป (ลายเล็บ / สลิปโอนมัดจำ)
 * - ตั้งค่า Supabase Storage ครบ  -> อัปโหลดขึ้น bucket แล้วคืน public URL
 * - ยังไม่ตั้งค่า (โหมด DEMO)     -> คืนค่า data URL กลับไปตรง ๆ
 *   (ใช้ได้เฉพาะตอนพัฒนา เพราะเปลืองพื้นที่ฐานข้อมูล)
 */

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BUCKET = process.env.SUPABASE_BUCKET ?? "nail-uploads";

export const MAX_UPLOAD_BYTES = 3 * 1024 * 1024; // 3 MB

export interface UploadResult {
  ok: boolean;
  url?: string;
  error?: string;
}

function parseDataUrl(dataUrl: string): { mime: string; buffer: Buffer } | null {
  const match = /^data:([\w/+.-]+);base64,(.+)$/s.exec(dataUrl);
  if (!match) return null;
  return { mime: match[1], buffer: Buffer.from(match[2], "base64") };
}

export async function saveUpload(dataUrl: string, folder: string): Promise<UploadResult> {
  if (!dataUrl) return { ok: false, error: "ไม่พบไฟล์" };

  const parsed = parseDataUrl(dataUrl);
  if (!parsed) return { ok: false, error: "รูปแบบไฟล์ไม่ถูกต้อง" };
  if (!parsed.mime.startsWith("image/")) return { ok: false, error: "รองรับเฉพาะไฟล์รูปภาพ" };
  if (parsed.buffer.byteLength > MAX_UPLOAD_BYTES) {
    return { ok: false, error: "ไฟล์ใหญ่เกิน 3 MB" };
  }

  if (!SUPABASE_URL || !SERVICE_KEY) {
    return { ok: true, url: dataUrl };
  }

  const extension = parsed.mime.split("/")[1]?.replace("jpeg", "jpg") ?? "png";
  const path = `${folder}/${newId("img")}.${extension}`;
  const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false },
  });

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, parsed.buffer, { contentType: parsed.mime, upsert: false });

  if (error) return { ok: false, error: `อัปโหลดไม่สำเร็จ: ${error.message}` };

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return { ok: true, url: data.publicUrl };
}
