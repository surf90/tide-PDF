import { useEffect, useMemo, useState } from "react";
import TideMonthlyA4 from "./TideMonthlyA4";
import {
  buildMonthlyDays,
  getDaysInMonth,
  pad2,
} from "./tideUtils";
import type {
  MoonInfoRecord,
  SourceAnnualTideData,
} from "./types";

// "error": 潮汐データを 1 件も読み込めなかった。架空のサンプル値で表を埋めない
// （印刷物が実際の潮汐と誤読されるのを防ぐ）。
type LoadState = "loading" | "loaded" | "error";

async function fetchJson<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(path, { cache: "no-store" });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

function useQueryMonth() {
  const now = new Date();
  const params = new URLSearchParams(window.location.search);

  const yearParam = Number(params.get("year"));
  const monthParam = Number(params.get("month"));

  const year = Number.isInteger(yearParam) && yearParam >= 2000 ? yearParam : now.getFullYear();
  const month =
    Number.isInteger(monthParam) && monthParam >= 1 && monthParam <= 12
      ? monthParam
      : now.getMonth() + 1;

  return { year, month };
}

export default function App() {
  const initial = useQueryMonth();

  const [year, setYear] = useState(initial.year);
  const [month, setMonth] = useState(initial.month);

  const [annualData, setAnnualData] = useState<SourceAnnualTideData | null>(null);
  const [moonInfo, setMoonInfo] = useState<MoonInfoRecord[] | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoadState("loading");

      const [annual, moon] = await Promise.all([
        fetchJson<SourceAnnualTideData>("./data/tidedata.json"),
        fetchJson<MoonInfoRecord[]>(`./data/mooninfo_${year}.json`),
      ]);

      if (cancelled) return;

      setAnnualData(annual);
      setMoonInfo(moon);
      setLoadState(annual ? "loaded" : "error");
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [year]);

  // 再読み込みで同じ月が開くようにし、PDF保存時の既定ファイル名も年月入りにする。
  useEffect(() => {
    window.history.replaceState(null, "", `?year=${year}&month=${month}`);
    document.title = `${year}-${pad2(month)}-tide-table`;
  }, [year, month]);

  const days = useMemo(
    () => buildMonthlyDays({ year, month, annualData, moonInfo }),
    [year, month, annualData, moonInfo]
  );

  const hasEvents = days.some((day) => day.allEvents.length > 0);
  const missingMoon = days.some((day) => day.tideName === "—");

  const sourceLabel =
    loadState === "loading"
      ? "読み込み中"
      : loadState === "error"
        ? "潮汐データを読み込めませんでした"
        : hasEvents
          ? "出典：気象庁 潮位表（湘南港）"
          : "この月の潮汐データがありません";

  const problem =
    loadState === "error"
      ? "潮汐データを読み込めませんでした。表は空欄です。時間をおいて再読み込みしてください。"
      : loadState === "loaded" && !hasEvents
        ? `${year}年${month}月の潮汐データがありません。表は空欄です。`
        : loadState === "loaded" && missingMoon
          ? `${year}年の月齢データがありません。潮回りの欄は「—」です。`
          : "";

  return (
    <>
      <div className="no-print mx-auto mt-4 flex w-[210mm] flex-wrap items-center justify-between gap-2 rounded border border-neutral-300 bg-white p-3 text-sm shadow-sm">
        <div className="font-bold">tide-PDF</div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1">
            年
            <input
              type="number"
              value={year}
              min={2000}
              max={2100}
              onChange={(e) => setYear(Number(e.target.value))}
              className="w-24 rounded border border-neutral-300 px-2 py-1 font-mono"
            />
          </label>

          <label className="flex items-center gap-1">
            月
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="rounded border border-neutral-300 px-2 py-1"
            >
              {Array.from({ length: 12 }, (_, index) => index + 1).map((m) => (
                <option key={m} value={m}>
                  {pad2(m)}
                </option>
              ))}
            </select>
          </label>

          <span className="text-neutral-600">{getDaysInMonth(year, month)}日分</span>
          <span className="rounded bg-neutral-100 px-2 py-1 text-xs text-neutral-700">
            {sourceLabel}
          </span>
        </div>
      </div>

      {problem && (
        <p
          role="alert"
          className="no-print mx-auto mt-2 w-[210mm] rounded border border-neutral-800 bg-white p-3 text-sm font-bold"
        >
          {problem}
        </p>
      )}

      <TideMonthlyA4
        year={year}
        month={month}
        location="湘南港（茅ヶ崎周辺の目安）"
        datumNote="基準面：潮位表基準面／単位：cm／●新月 ○満月"
        sourceLabel={sourceLabel}
        days={days}
        ready={loadState === "loaded" && hasEvents && !missingMoon}
      />
    </>
  );
}
