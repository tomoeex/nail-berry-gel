"use client";

import { useMemo, useRef, useState } from "react";
import { formatBaht } from "@/lib/utils";
import type { MonthlyRevenuePoint } from "@/server/services/reports";

const WIDTH = 720;
const HEIGHT = 260;
const PAD = { top: 24, right: 24, bottom: 36, left: 64 };

/**
 * กราฟเส้นสรุปรายได้รายเดือน (ชุดข้อมูลเดียว จึงไม่ต้องมี legend)
 * เส้นหนา 2px, จุด 8px, เส้นกริดจาง, มี crosshair + tooltip และตารางข้อมูลสำรอง
 */
export function RevenueChart({ data }: { data: MonthlyRevenuePoint[] }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);

  const geometry = useMemo(() => {
    const innerW = WIDTH - PAD.left - PAD.right;
    const innerH = HEIGHT - PAD.top - PAD.bottom;
    // ปัดเพดานแกน Y ขึ้นเป็นเลขกลม ๆ ตามขนาดของข้อมูลจริง ไม่ยึดติดที่หลักพัน
    const max = Math.max(100, ...data.map((point) => point.revenue));
    const magnitude = 10 ** Math.floor(Math.log10(max));
    const niceMax = Math.ceil(max / (magnitude / 2)) * (magnitude / 2);

    const points = data.map((point, index) => ({
      ...point,
      x: PAD.left + (data.length === 1 ? innerW / 2 : (innerW * index) / (data.length - 1)),
      y: PAD.top + innerH - (innerH * point.revenue) / niceMax,
    }));

    const ticks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
      value: Math.round(niceMax * ratio),
      y: PAD.top + innerH - innerH * ratio,
    }));

    return { points, ticks, niceMax, innerW, innerH };
  }, [data]);

  const path = geometry.points
    .map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)},${point.y.toFixed(1)}`)
    .join(" ");

  const areaPath = `${path} L${geometry.points.at(-1)?.x ?? PAD.left},${HEIGHT - PAD.bottom} L${PAD.left},${HEIGHT - PAD.bottom} Z`;

  function handleMove(event: React.PointerEvent<SVGSVGElement>) {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * WIDTH;
    let nearest = 0;
    let best = Number.POSITIVE_INFINITY;
    geometry.points.forEach((point, index) => {
      const distance = Math.abs(point.x - x);
      if (distance < best) {
        best = distance;
        nearest = index;
      }
    });
    setHover(nearest);
  }

  const active = hover === null ? null : geometry.points[hover];

  return (
    <figure className="m-0">
      <div className="relative">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label="กราฟเส้นแสดงรายได้รายเดือนย้อนหลัง"
          onPointerMove={handleMove}
          onPointerLeave={() => setHover(null)}
          className="nb-chart touch-none"
        >
          {geometry.ticks.map((tick) => (
            <g key={tick.value}>
              <line
                x1={PAD.left}
                x2={WIDTH - PAD.right}
                y1={tick.y}
                y2={tick.y}
                stroke="#101014"
                strokeOpacity={0.12}
                strokeWidth={1}
              />
              <text
                x={PAD.left - 10}
                y={tick.y + 4}
                textAnchor="end"
                fontSize={11}
                fill="#62626e"
              >
                {tick.value.toLocaleString("th-TH")}
              </text>
            </g>
          ))}

          <path d={areaPath} fill="#1b2bc9" fillOpacity={0.08} />
          <path
            d={path}
            fill="none"
            stroke="#1b2bc9"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {geometry.points.map((point, index) => (
            <g key={point.key}>
              <circle
                cx={point.x}
                cy={point.y}
                r={index === hover ? 6 : 4}
                fill="#1b2bc9"
                stroke="#ffffff"
                strokeWidth={2}
              />
              <text
                x={point.x}
                y={HEIGHT - PAD.bottom + 18}
                textAnchor="middle"
                fontSize={11}
                fill="#62626e"
              >
                {point.label}
              </text>
            </g>
          ))}

          {active ? (
            <line
              x1={active.x}
              x2={active.x}
              y1={PAD.top}
              y2={HEIGHT - PAD.bottom}
              stroke="#101014"
              strokeOpacity={0.35}
              strokeDasharray="4 4"
            />
          ) : null}

          {/* จุดล่าสุดมี direct label เสมอ */}
          {geometry.points.length > 0 ? (
            <text
              x={geometry.points.at(-1)!.x}
              y={geometry.points.at(-1)!.y - 12}
              textAnchor="end"
              fontSize={12}
              fontWeight={700}
              fill="#101014"
            >
              {formatBaht(geometry.points.at(-1)!.revenue)}
            </text>
          ) : null}
        </svg>

        {active ? (
          <div
            className="pointer-events-none absolute z-10 border-2 border-nb-line bg-white px-2 py-1 text-xs shadow"
            style={{
              left: `${(active.x / WIDTH) * 100}%`,
              top: `${(active.y / HEIGHT) * 100}%`,
              transform: "translate(-50%, -130%)",
            }}
          >
            <p className="font-semibold">{active.label}</p>
            <p>{formatBaht(active.revenue)}</p>
            <p className="text-nb-muted">{active.bookings} รายการ</p>
          </div>
        ) : null}
      </div>

      <details className="mt-3">
        <summary className="cursor-pointer text-xs font-semibold">ดูข้อมูลเป็นตาราง</summary>
        <table className="nb-table mt-2">
          <thead>
            <tr>
              <th scope="col" >
                เดือน
              </th>
              <th scope="col" className="text-right">
                รายได้
              </th>
              <th scope="col" className="text-right">
                จำนวนคิว
              </th>
            </tr>
          </thead>
          <tbody>
            {data.map((point) => (
              <tr key={point.key}>
                <th scope="row" >
                  {point.label}
                </th>
                <td className="text-right">
                  {formatBaht(point.revenue)}
                </td>
                <td className="text-right">{point.bookings}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
