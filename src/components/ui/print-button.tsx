"use client";

export function PrintButton({ children = "พิมพ์ใบเสร็จ" }: { children?: React.ReactNode }) {
  return (
    <button type="button" className="nb-btn nb-btn-red" onClick={() => window.print()}>
      {children}
    </button>
  );
}
