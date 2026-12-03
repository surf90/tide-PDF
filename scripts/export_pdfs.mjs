// 指定年の月間潮汐表を、実際の画面を印刷して output/pdf/ に月ごとの PDF として書き出す。
// 使い方: npm run build のあと  node scripts/export_pdfs.mjs 2027
// Edge 以外を使うときは環境変数 BROWSER_PATH に Chromium 系ブラウザの実行ファイルを指定する。
import { execFile } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { promisify } from "node:util";
import { preview } from "vite";

const year = Number(process.argv[2]);
if (!Number.isInteger(year)) throw new Error("年を指定してください（例: 2027）");

const browser =
  process.env.BROWSER_PATH ?? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const run = promisify(execFile);
const outDir = resolve("output/pdf");
mkdirSync(outDir, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), "tide-pdf-"));

// base は build 時と同じ値を指定する
const server = await preview({ base: "/tide-PDF/", preview: { port: 4179 } });
const url = server.resolvedUrls.local[0];
const flags = [
  "--headless=new",
  "--disable-gpu",
  `--user-data-dir=${profile}`,
  "--virtual-time-budget=10000",
];

try {
  for (let month = 1; month <= 12; month += 1) {
    const name = `${year}-${String(month).padStart(2, "0")}-tide-table.pdf`;
    const page = `${url}?year=${year}&month=${month}`;

    // データが欠けた画面を PDF にしないよう、先に描画結果を確かめる
    const { stdout } = await run(browser, [...flags, "--dump-dom", page], {
      maxBuffer: 16 * 1024 * 1024,
      timeout: 60000,
    });
    if (!stdout.includes('data-ready="true"')) {
      throw new Error(`${name}: 潮汐または月齢のデータがそろっていません`);
    }

    const file = join(outDir, name);
    await run(browser, [...flags, "--no-pdf-header-footer", `--print-to-pdf=${file}`, page], {
      timeout: 60000,
    });
    console.log(`${name} ${statSync(file).size} bytes`);
  }
} finally {
  await new Promise((done) => server.httpServer.close(done));
  // 一時プロファイルだけを片付ける
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
}
