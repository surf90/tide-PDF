# tide-PDF

`chiga-log` の潮汐データ運用を参考に、1か月分の潮汐情報を **A4縦・モノクロ印刷用** に整形して表示するReactアプリです。

ブラウザの印刷機能から、紙への印刷またはPDF保存ができます。

🔗 https://surf90.github.io/tide-PDF/

## 目的

- 潮汐情報を1か月単位で紙にまとめる
- A4一枚で見やすく、バインダー保管しやすい表にする
- `chiga-log` と同じように、静的JSONを読み込んでGitHub Pagesで配信する

## 特徴

- A4縦 `210mm × 297mm`
- 左22mmの綴じ代
- 上下12mm、右12mmの余白
- 白黒印刷向けデザイン
- 日付、曜日、潮回り、満潮、干潮、潮位変化を一覧表示
- SVGによる簡易潮位変化グラフ（横軸は時刻、縦軸は月内で共通）
- `@media print` による印刷最適化
- `lucide-react` の `Printer`, `MapPin`, `Info` を使用
- 時刻は閲覧端末の設定に関係なく日本時間で表示
- URL の `?year=2026&month=10` で年月を指定可能

## データの扱い

- 表示する潮汐はリポジトリに同梱した静的 JSON（`public/data/`）だけです。閲覧中に外部 API へは接続しません。
- 利用者が入力した情報を送信・保存することはありません。
- **データを読み込めなかったとき、または選んだ月のデータがないときは、表を空欄にして画面上部に警告を出します。** 架空の値で表を埋めることはしません（2026-09 以前は仮のサンプル値を表示していました）。

## 参照するデータ形式

### 年間潮汐データ: `public/data/tidedata.json`

`chiga-log` の `data/tidedata.json` と同じ、日付キーごとの配列を想定しています。

```json
{
  "2026-05-01": [
    {
      "time": "2026-05-01T04:50:00+09:00",
      "type": "high",
      "height": 1.37
    },
    {
      "time": "2026-05-01T10:12:00+09:00",
      "type": "low",
      "height": 0.62
    }
  ]
}
```

`height` はメートルで保持し、画面ではcmに変換して表示します。

### 月齢・潮回りデータ: `public/data/mooninfo_YYYY.json`

潮回りと新月・満月は、ちがログと同じ判定結果を日ごとに持ちます。

```json
[
  { "date": "2027-11-28", "age": 0.009, "phase": 0.2, "lunar_day": 1, "tide_type": "大潮", "moon": "new" }
]
```

### データの更新

隣に `chiga-log` を置いた状態で実行します（外部へは通信しません）。

```bash
python scripts/sync_chiga_log.py --chiga-log ../chiga-log
```

ちがログにまだ無い年は、気象庁の潮位表テキスト（湘南港 `D8.txt`）を取得して `--jma-txt` で指定します。

## 年間のPDF出力

```bash
npm run build
node scripts/export_pdfs.mjs 2027
```

`output/pdf/` に月ごとのPDFを12ファイル書き出します（Microsoft Edge を使用）。

## セットアップ

```bash
npm install
npm run dev
```

ブラウザで表示されたURLを開いてください。

## テスト

```bash
npm run typecheck   # TypeScript の型チェック
npm test            # 同梱データと日本時間表示のテスト
npm run build
```

`deploy.yml` はビルドの前に型チェックと `npm test` を実行し、失敗したら公開しません。
変更履歴は [CHANGELOG.md](CHANGELOG.md) を参照してください。

## 印刷・PDF保存

1. 画面上部の「印刷 / PDF保存」をクリック
2. 用紙サイズを `A4` に設定
3. 倍率を `100%` に設定
4. 余白は `なし` を推奨
5. 送信先をプリンタまたはPDF保存に設定

## GitHub Pagesでの公開

公開済みです（https://surf90.github.io/tide-PDF/ ）。
Pages の Source は `GitHub Actions` に設定してあり、`.github/workflows/deploy.yml` が
`main` ブランチへのpush時に自動でビルド・公開します。

`vite.config.ts` の `base` は以下の想定です。

```ts
base: process.env.NODE_ENV === "production" ? "/tide-PDF/" : "/"
```

リポジトリ名を変える場合は、この値も変更してください。

## 注意

本ツールは印刷用レイアウトを生成するためのものです。  
実際の海上活動・入水判断・安全判断には、必ず海上保安庁、気象庁、自治体、現地ライフセーバー等の最新情報を確認してください。

潮汐データは、海上保安庁・気象庁等の公的データを使用・確認することを推奨します。

## 関連

- [ちがログ（chiga-log）](https://surf90.github.io/chiga-log/) — 潮汐データの運用元

## License

MIT License © 2026 ISHIKAWA, Natsuki（[LICENSE](LICENSE)）
