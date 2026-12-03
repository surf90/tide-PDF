import type {
  MoonInfoRecord,
  SourceAnnualTideData,
  SourceTideEvent,
  TideDay,
  TideEvent,
  TideKind,
} from "./types";

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

export function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function toDateKey(year: number, month: number, day: number): string {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

// 閲覧端末のタイムゾーンに左右されないよう、常に日本時間で表示する。
export function formatHHMM(value: string): string {
  const time = Date.parse(value);
  if (Number.isNaN(time)) return "—";
  return new Date(time + JST_OFFSET_MS).toISOString().slice(11, 16);
}

export function metersToCentimeters(heightMeters: number): number {
  return Math.round(heightMeters * 100);
}

export function normalizeEvent(event: SourceTideEvent): TideEvent & { type: TideKind } {
  return {
    type: event.type,
    time: formatHHMM(event.time),
    level: metersToCentimeters(event.height),
    rawTime: event.time,
  };
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function buildMonthlyDays({
  year,
  month,
  annualData,
  moonInfo,
}: {
  year: number;
  month: number;
  annualData: SourceAnnualTideData | null;
  moonInfo: MoonInfoRecord[] | null;
}): TideDay[] {
  const moonByDate = new Map(
    (Array.isArray(moonInfo) ? moonInfo : []).map((record) => [record.date, record])
  );

  return Array.from({ length: getDaysInMonth(year, month) }, (_, index) => {
    const day = index + 1;
    const dateKey = toDateKey(year, month, day);
    const allEvents = (annualData?.[dateKey] ?? [])
      .slice()
      .sort((a, b) => Date.parse(a.time) - Date.parse(b.time))
      .map(normalizeEvent);
    const lows = allEvents.filter((event) => event.type === "low");
    const highs = allEvents.filter((event) => event.type === "high");
    // 潮回りと朔望はちがログの判定結果をそのまま使う（端末側で再計算しない）。
    const moon = moonByDate.get(dateKey);

    return {
      dateKey,
      day,
      weekday: WEEKDAYS[new Date(year, month - 1, day).getDay()],
      tideName: moon?.tide_type ?? "—",
      low1: lows[0],
      low2: lows[1],
      high1: highs[0],
      high2: highs[1],
      allEvents,
      moon: moon?.moon,
    };
  });
}
