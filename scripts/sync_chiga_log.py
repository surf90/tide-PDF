"""ちがログ（chiga-log）の処理を使って public/data/ の潮汐・月齢データを作り直す。

潮回りの判定をちがログと一致させるため、月齢の抽出は chiga-log の
scripts/extract_daily_data.py、気象庁テキストの解析は scripts/generate_tide.py を
そのまま呼び出す。このスクリプトは外部へ通信しない。

使い方（PowerShell、tide-PDF 直下）:
    python scripts/sync_chiga_log.py --chiga-log ../chiga-log --jma-txt <気象庁のD8.txt> ...

--jma-txt は chiga-log の tide_data.json に無い年（翌年など）を追加するときだけ指定する。
"""

import argparse
import json
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

OUT_DIR = Path(__file__).resolve().parent.parent / "public" / "data"


def full_moon_dates(nasa: list, year: int, jst: timezone) -> set[str]:
    """NASA の毎時データで輝面比が極大になる時刻の JST 日付（望の日）を返す。"""
    start = datetime(year, 1, 1, tzinfo=timezone.utc)
    dates = set()
    for i in range(1, len(nasa) - 1):
        prev, cur, nxt = (nasa[j]["phase"] for j in (i - 1, i, i + 1))
        # 同じ値が続く極大を取りこぼさないよう、後ろ側だけ「以上」で比べる
        if cur > 90 and cur > prev and cur >= nxt:
            dates.add((start + timedelta(hours=i)).astimezone(jst).strftime("%Y-%m-%d"))
    return dates


def build_moon_year(extract, nasa: list, year: int) -> list[dict]:
    """1年分の日別月齢レコードを作る。抽出できない日があれば例外にする。"""
    full = full_moon_dates(nasa, year, extract.JST)
    records = []
    day = datetime(year, 1, 1, tzinfo=extract.JST)
    while day.year == year:
        result = extract._extract_moon_for_date(nasa, day)
        if result is None:
            raise SystemExit(f"{day.date()} の月齢を抽出できません。")
        record = {k: result[k] for k in ("date", "age", "phase", "lunar_day", "tide_type")}
        if record["lunar_day"] == 1:
            record["moon"] = "new"
        elif record["date"] in full:
            record["moon"] = "full"
        records.append(record)
        day += timedelta(days=1)
    return records


def write_json(path: Path, data: object) -> None:
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chiga-log", type=Path, required=True)
    parser.add_argument("--jma-txt", type=Path, action="append", default=[])
    args = parser.parse_args()

    root = args.chiga_log.resolve()
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(root / "scripts"))
    import extract_daily_data
    import generate_tide

    tide_path = OUT_DIR / "tidedata.json"
    tides = json.loads(tide_path.read_text(encoding="utf-8")) if tide_path.exists() else {}
    tides.update(json.loads((root / "data" / "tide_data.json").read_text(encoding="utf-8")))
    for txt in args.jma_txt:
        parsed = generate_tide.parse_jma_tide_text(txt.read_text(encoding="shift_jis"))
        if len(parsed) < 365 or not all(parsed.values()):
            raise SystemExit(f"{txt}: 1年分の潮汐を解析できません（{len(parsed)}日）。")
        tides.update(parsed)
    write_json(tide_path, dict(sorted(tides.items())))

    for year in sorted({int(key[:4]) for key in tides}):
        nasa_path = root / "data" / f"mooninfo_{year}.json"
        if not nasa_path.exists():
            print(f"[skip] {nasa_path.name} がありません。")
            continue
        nasa = json.loads(nasa_path.read_text(encoding="utf-8"))
        records = build_moon_year(extract_daily_data, nasa, year)
        write_json(OUT_DIR / f"mooninfo_{year}.json", records)
        print(f"[moon] {year}: {len(records)}日")
    print(f"[tide] {len(tides)}日")


if __name__ == "__main__":
    main()
