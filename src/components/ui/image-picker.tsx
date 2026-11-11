"use client";

import { useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const MAX_BYTES = 3 * 1024 * 1024;

interface ImagePickerProps {
  /** ถ้าไม่ระบุ จะไม่สร้าง hidden input (ใช้คู่กับ onChange แทน) */
  name?: string;
  label: string;
  hint?: string;
  className?: string;
  aspect?: "square" | "wide" | "tall";
  onChange?: (dataUrl: string | null) => void;
}

/**
 * เลือกรูปจากเครื่อง แสดงตัวอย่าง แล้วส่งเป็น data URL ไปกับฟอร์ม
 * (ฝั่งเซิร์ฟเวอร์จะอัปโหลดต่อไปยัง Supabase Storage ถ้ามีการตั้งค่าไว้)
 */
export function ImagePicker({
  name,
  label,
  hint,
  className,
  aspect = "wide",
  onChange,
}: ImagePickerProps) {
  const inputId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleFile(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("รองรับเฉพาะไฟล์รูปภาพ");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("ไฟล์ใหญ่เกิน 3 MB");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result);
      setPreview(result);
      setError(null);
      onChange?.(result);
    };
    reader.readAsDataURL(file);
  }

  function clear() {
    setPreview(null);
    setError(null);
    if (fileRef.current) fileRef.current.value = "";
    onChange?.(null);
  }

  return (
    <div className={className}>
      <label className="nb-label" htmlFor={inputId}>
        {label}
      </label>

      <div
        className={cn(
          "relative grid place-items-center border-2 border-dashed border-nb-line bg-white",
          aspect === "square" && "aspect-square",
          aspect === "wide" && "min-h-36",
          aspect === "tall" && "min-h-56",
        )}
      >
        {preview ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="ตัวอย่างรูปที่เลือก" className="max-h-64 w-full object-contain" />
            <button
              type="button"
              onClick={clear}
              className="absolute top-2 right-2 border-2 border-nb-line bg-white px-2 py-1 text-xs font-semibold"
            >
              ลบรูป
            </button>
          </>
        ) : (
          <p className="px-4 py-8 text-center text-sm text-nb-muted">
            {hint ?? "กดเพื่อเลือกรูปจากเครื่อง (ไม่เกิน 3 MB)"}
          </p>
        )}
      </div>

      <input
        ref={fileRef}
        id={inputId}
        type="file"
        accept="image/*"
        className="mt-2 block w-full text-sm file:mr-3 file:border-2 file:border-nb-line file:bg-nb-yellow file:px-3 file:py-2 file:text-sm file:font-semibold"
        onChange={(event) => handleFile(event.target.files?.[0])}
        aria-describedby={error ? `${inputId}-error` : undefined}
        aria-invalid={error ? true : undefined}
      />
      {name ? <input type="hidden" name={name} value={preview ?? ""} /> : null}

      {error ? (
        <p id={`${inputId}-error`} role="alert" className="mt-1 text-xs font-semibold text-nb-red">
          {error}
        </p>
      ) : null}
    </div>
  );
}
