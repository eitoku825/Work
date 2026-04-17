# データモデル仕様

## 概要

本アプリケーションはデータベースを持たず、すべての状態をブラウザの **`localStorage`** および **JavaScript メモリ内** で管理します。

---

## localStorage スキーマ

### `pomodoro_stats`

本日の作業統計を保存するキー。

```json
{
  "date": "YYYY-MM-DD",
  "sessions": 4,
  "totalMinutes": 100
}
```

| フィールド | 型 | 説明 |
|-----------|-----|------|
| `date` | `string` | 統計の対象日（ISO 8601 形式: `YYYY-MM-DD`） |
| `sessions` | `number` | 当日に完了したポモドーロセッション数 |
| `totalMinutes` | `number` | 当日の累計作業時間（分） |

#### 動作仕様

- アプリ起動時に `parseStats()` で読み込みます
- `date` が今日の日付と異なる場合、統計はリセットされ `sessions: 0, totalMinutes: 0` が返されます
- 作業セッション（25分）完了ごとに `buildUpdatedStats()` で更新・保存されます

---

## JavaScript 実行時状態

タイマー動作中はメモリ内に以下の状態が保持されます。

| 変数 | 型 | 初期値 | 説明 |
|------|----|--------|------|
| `timeLeft` | `number` | `1500` | 残り時間（秒） |
| `totalSeconds` | `number` | `1500` | 現在モードの総秒数 |
| `isRunning` | `boolean` | `false` | タイマー動作中フラグ |
| `intervalId` | `number \| null` | `null` | `setInterval` の戻り値 |
| `mode` | `string` | `'work'` | 現在のモード（`'work'` または `'break'`） |

---

## モード設定

`getModeConfig(mode)` が返すモードごとの設定値。

| モード | `timeLeft` | `totalSeconds` | `statusText` | `strokeColor` |
|--------|-----------|----------------|-------------|--------------|
| `'work'` | `1500` | `1500` | `作業中` | `#5B4DC7` |
| `'break'` | `300` | `300` | `休憩中` | `#10B981` |

> `'work'` 以外の値が渡された場合は `'break'` と同じ設定が返されます。

---

## 定数

`PomodoroUtils` が公開する定数。

| 定数 | 値 | 説明 |
|------|-----|------|
| `WORK_MINUTES` | `25` | 作業時間（分） |
| `BREAK_MINUTES` | `5` | 休憩時間（分） |
| `WORK_SECONDS` | `1500` | 作業時間（秒） |
| `BREAK_SECONDS` | `300` | 休憩時間（秒） |
| `CIRCUMFERENCE` | `≈ 552.92` | SVG プログレスリングの円周（`2π × 88`） |
