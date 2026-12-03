# Changelog

このプロジェクトの主な変更を記録します。形式は [Keep a Changelog](https://keepachangelog.com/ja/1.1.0/)、
バージョンは [Semantic Versioning](https://semver.org/lang/ja/) に従います。
過去の履歴は、この CHANGELOG を作成した時点で Git の履歴からまとめ直したものです（依存パッケージの更新は省略）。

## [Unreleased]

### Fixed

- 潮回り・新月・満月がちがログと食い違っていた問題（2026年は365日中147日で潮回りが相違）。ちがログの判定結果をそのまま使う
- 日本以外のタイムゾーンの端末で時刻がずれる問題
- 紙面の綴じ代表記を実寸（22mm）に修正
- 年間データを読み込めないときに仮のサンプル値（`tide_data.json`）を使う処理を廃止

- 潮汐データを読み込めないとき、架空のサンプル値で表を埋めていた問題。失敗時・該当月のデータがないときは表を空欄にし、画面に警告を出す

### Added

- 2027年の潮汐・月齢データと、月間潮汐表PDF 12ファイル
- データ生成 `scripts/sync_chiga_log.py` と年間PDF出力 `scripts/export_pdfs.mjs`
- 潮位グラフを時刻軸・月内共通の目盛りに変更、選んだ年月をURLと保存ファイル名に反映
- デプロイ前に `npm test` を実行
- 型定義（`@types/react`・`@types/react-dom`・`vite/client`）と `npm run typecheck` を追加し、デプロイ前に型チェック
- README にデータの扱い・テスト手順・関連を追記

## [0.1.0] - 2026-05-04

- 初回公開：1 か月分の潮汐を A4 縦・モノクロ印刷用に整形
