import { MapPin, Printer } from "lucide-react";
import type { TideDay, TideEvent } from "./types";

type TideMonthlyA4Props = {
  year: number;
  month: number;
  location: string;
  datumNote: string;
  sourceLabel: string;
  days: TideDay[];
  /** 潮汐と潮回りがそろい、印刷してよい状態か */
  ready: boolean;
};

function formatEvent(event?: TideEvent) {
  if (!event) return "—";
  return `${event.time} (${event.level})`;
}

// 横軸は時刻（0〜24時）、縦軸は月内の最低〜最高潮位。日どうしを比べられる。
function TideWave({ day, min, max }: { day: TideDay; min: number; max: number }) {
  const range = Math.max(max - min, 1);

  const points = day.allEvents.map((event) => {
    const [hour, minute] = event.time.split(":").map(Number);
    const x = 2 + ((hour * 60 + minute) / 1440) * 56;
    const y = 26 - ((event.level - min) / range) * 20;
    return `${x},${y}`;
  });

  return (
    <svg
      viewBox="0 0 60 30"
      className="h-[7.5mm] w-full"
      aria-label={`${day.day}日の潮位変化`}
      role="img"
    >
      <line x1="0" y1="26" x2="60" y2="26" stroke="#d4d4d4" strokeWidth="0.6" />
      <line x1="0" y1="16" x2="60" y2="16" stroke="#e5e5e5" strokeWidth="0.5" />
      <line x1="0" y1="6" x2="60" y2="6" stroke="#e5e5e5" strokeWidth="0.5" />

      {points.length >= 2 && (
        <polyline
          points={points.join(" ")}
          fill="none"
          stroke="#111"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {points.map((point, index) => {
        const [x, y] = point.split(",").map(Number);
        return <circle key={index} cx={x} cy={y} r="1.35" fill="#111" />;
      })}
    </svg>
  );
}

export default function TideMonthlyA4({
  year,
  month,
  location,
  datumNote,
  sourceLabel,
  days,
  ready,
}: TideMonthlyA4Props) {
  const levels = days.flatMap((day) => day.allEvents.map((event) => event.level));
  const min = levels.length ? Math.min(...levels) : 0;
  const max = levels.length ? Math.max(...levels) : 160;

  return (
    <main data-ready={ready} className="min-h-screen bg-neutral-200 p-4 print:bg-white print:p-0">
      <section
        className="
          print-page mx-auto box-border bg-white text-black shadow-xl
          print:mx-0 print:shadow-none
          w-[210mm] min-h-[297mm]
          pl-[22mm] pr-[12mm] pt-[12mm] pb-[12mm]
          font-sans
        "
      >
        <div className="no-print mb-3 flex items-center justify-between gap-3">
          <div className="text-xs text-neutral-600">
            ブラウザの印刷設定で「用紙: A4」「倍率: 100%」「余白: なし」を推奨
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded border border-neutral-900 px-3 py-1.5 text-sm hover:bg-neutral-100"
          >
            <Printer size={16} />
            印刷 / PDF保存
          </button>
        </div>

        <header className="mb-[2.5mm] border-b border-black pb-[2mm]">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h1 className="text-[20pt] font-bold leading-none tracking-tight">
                {year}年 {String(month).padStart(2, "0")}月 潮汐表
              </h1>
              <div className="mt-[2mm] flex flex-wrap items-center gap-x-[3mm] gap-y-[0.8mm] text-[8pt]">
                <span className="inline-flex items-center gap-1">
                  <MapPin size={13} />
                  観測地点：{location}
                </span>
                <span>{datumNote}</span>
              </div>
            </div>

            <div className="text-right text-[6.8pt] leading-snug text-neutral-700">
              A4縦・モノクロ印刷用
              <br />
              左22mm綴じ代
              <br />
              {sourceLabel}
            </div>
          </div>
        </header>

        <table className="w-full table-fixed border-collapse text-[10.5pt] leading-tight">
          <colgroup>
            <col className="w-[7mm]" />
            <col className="w-[7mm]" />
            <col className="w-[12mm]" />
            <col className="w-[30mm]" />
            <col className="w-[30mm]" />
            <col className="w-[30mm]" />
            <col className="w-[30mm]" />
            <col className="w-auto" />
          </colgroup>

          <thead>
            <tr className="border-y border-black bg-neutral-100">
              <th className="border-r border-neutral-400 py-[1.4mm] text-center text-[9pt] font-bold">日</th>
              <th className="border-r border-neutral-400 py-[1.4mm] text-center text-[9pt] font-bold">曜</th>
              <th className="border-r border-neutral-400 py-[1.4mm] text-center text-[9pt] font-bold">潮</th>
              <th className="border-r border-neutral-400 py-[1.4mm] text-center text-[9pt] font-bold">満潮 1</th>
              <th className="border-r border-neutral-400 py-[1.4mm] text-center text-[9pt] font-bold">満潮 2</th>
              <th className="border-r border-neutral-400 bg-neutral-200 py-[1.4mm] text-center text-[9pt] font-bold">干潮 1</th>
              <th className="border-r border-neutral-400 bg-neutral-200 py-[1.4mm] text-center text-[9pt] font-bold">干潮 2</th>
              <th className="py-[1.4mm] text-center text-[9pt] font-bold">潮位変化</th>
            </tr>
          </thead>

          <tbody>
            {days.map((d) => {
              const isSunday = d.weekday === "日";
              const isSaturday = d.weekday === "土";
              const isWeekend = isSunday || isSaturday;

              return (
                <tr
                  key={d.dateKey}
                  className={`h-[7.7mm] border-b border-neutral-400 ${isWeekend ? "font-bold" : ""} ${
                    isSunday ? "bg-neutral-100" : d.day % 2 === 0 ? "bg-neutral-50" : "bg-white"
                  }`}
                >
                  <td className="border-r border-neutral-300 text-center font-mono font-bold">
                    {d.day}
                  </td>

                  <td className="border-r border-neutral-300 text-center font-bold">
                    {d.weekday}
                  </td>

                  <td className="border-r border-neutral-300 text-center text-[9pt]">
                    <span className="inline-flex items-center gap-[0.8mm]">
                      {d.moon === "new" && <span className="font-bold">●</span>}
                      {d.moon === "full" && <span className="font-bold">○</span>}
                      {d.tideName}
                    </span>
                  </td>

                  <td className="border-r border-neutral-300 px-[0.6mm] text-center font-mono">
                    {formatEvent(d.high1)}
                  </td>

                  <td className="border-r border-neutral-300 px-[0.6mm] text-center font-mono">
                    {formatEvent(d.high2)}
                  </td>

                  <td className="border-r border-neutral-300 bg-neutral-200/60 px-[0.6mm] text-center font-mono">
                    {formatEvent(d.low1)}
                  </td>

                  <td className="border-r border-neutral-300 bg-neutral-200/60 px-[0.6mm] text-center font-mono">
                    {formatEvent(d.low2)}
                  </td>

                  <td className="px-[1mm]">
                    <TideWave day={d} min={min} max={max} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </main>
  );
}
