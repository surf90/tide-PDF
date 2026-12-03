export type TideKind = "high" | "low";

export type SourceTideEvent = {
  time: string;
  type: TideKind;
  height: number; // chiga-log: meters
};

export type SourceAnnualTideData = Record<string, SourceTideEvent[]>;

export type TideName = "大潮" | "中潮" | "小潮" | "長潮" | "若潮" | "—";

export type MoonMark = "new" | "full" | undefined;

/** public/data/mooninfo_YYYY.json の1日分（scripts/sync_chiga_log.py が生成） */
export type MoonInfoRecord = {
  date: string;
  age: number;
  phase: number;
  lunar_day: number;
  tide_type: TideName;
  moon?: MoonMark;
};

export type TideEvent = {
  time: string;
  level: number; // centimeters
  rawTime: string;
};

export type TideDay = {
  dateKey: string;
  day: number;
  weekday: string;
  tideName: TideName;
  low1?: TideEvent;
  low2?: TideEvent;
  high1?: TideEvent;
  high2?: TideEvent;
  allEvents: Array<TideEvent & { type: TideKind }>;
  moon?: MoonMark;
};
