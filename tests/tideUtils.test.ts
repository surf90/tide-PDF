import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildMonthlyDays, formatHHMM } from "../src/tideUtils.ts";

const readData = (name: string) =>
  JSON.parse(readFileSync(new URL(`../public/data/${name}`, import.meta.url), "utf-8"));

// 端末のタイムゾーンに関係なく日本時間になる
assert.equal(formatHHMM("2026-12-31T19:08:00Z"), "04:08");
assert.equal(formatHHMM("2027-01-01T00:05:00+09:00"), "00:05");
assert.equal(formatHHMM("不正な値"), "—");

const annualData = readData("tidedata.json");
let checked = 0;
for (const year of [2026, 2027]) {
  const moonInfo = readData(`mooninfo_${year}.json`);
  for (let month = 1; month <= 12; month += 1) {
    for (const day of buildMonthlyDays({ year, month, annualData, moonInfo })) {
      assert.ok(day.allEvents.length > 0, `${day.dateKey} の潮汐がありません`);
      assert.notEqual(day.tideName, "—", `${day.dateKey} の潮回りがありません`);
      checked += 1;
    }
  }
}
assert.equal(checked, 730);

// ちがログと同じ判定: 朔が JST 正午の直後の 2027-11-28 は旧暦1日（大潮・新月）
const november = buildMonthlyDays({
  year: 2027,
  month: 11,
  annualData,
  moonInfo: readData("mooninfo_2027.json"),
});
assert.equal(november[27].tideName, "大潮");
assert.equal(november[27].moon, "new");

// データがない月は値を作らない
const empty = buildMonthlyDays({ year: 2030, month: 1, annualData, moonInfo: null });
assert.ok(empty.every((day) => day.allEvents.length === 0 && day.tideName === "—"));

console.log(`潮汐・潮回りのデータ ${checked} 日分を検証しました。`);
