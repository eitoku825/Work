# フロントエンド ドキュメント

## 概要

フロントエンドは単一のJavaScriptファイル `static/js/timer.js` で実装されています。ファイルは以下の2つのセクションで構成されています。

1. **`PomodoroUtils`** — ピュア関数モジュール（テスト・Node.js 対応）
2. **ブラウザ実行セクション** — DOM 操作・イベント処理（ブラウザ専用）

---

## PomodoroUtils モジュール

IIFE（即時実行関数式）パターンで定義されたピュア関数の集合です。Node.js からは `require()` でインポートできます。

### 公開 API

#### 定数

| 名前 | 値 | 説明 |
|------|-----|------|
| `WORK_MINUTES` | `25` | 作業時間（分） |
| `BREAK_MINUTES` | `5` | 休憩時間（分） |
| `WORK_SECONDS` | `1500` | 作業時間（秒） |
| `BREAK_SECONDS` | `300` | 休憩時間（秒） |
| `CIRCUMFERENCE` | `≈ 552.92` | SVG 円の円周（`2π × 88`） |

#### 関数

##### `formatTime(totalSeconds: number): string`

秒数を `MM:SS` 形式の文字列に変換します。

```js
PomodoroUtils.formatTime(1500); // "25:00"
PomodoroUtils.formatTime(90);   // "01:30"
PomodoroUtils.formatTime(9);    // "00:09"
```

---

##### `calculateProgressOffset(timeLeft: number, totalSeconds: number): number`

SVG プログレスリングの `stroke-dashoffset` 値を計算します。

- `timeLeft === totalSeconds` のとき → `0`（リング全体が表示）
- `timeLeft === 0` のとき → `CIRCUMFERENCE`（リングが非表示）

```js
PomodoroUtils.calculateProgressOffset(1500, 1500); // ≈ 0
PomodoroUtils.calculateProgressOffset(0, 1500);    // ≈ 552.92
PomodoroUtils.calculateProgressOffset(750, 1500);  // ≈ 276.46
```

---

##### `formatTotalTime(totalMinutes: number): string`

分数を人間が読みやすい形式に変換します。

```js
PomodoroUtils.formatTotalTime(25);  // "25分"
PomodoroUtils.formatTotalTime(60);  // "1時間"
PomodoroUtils.formatTotalTime(75);  // "1時間15分"
PomodoroUtils.formatTotalTime(120); // "2時間"
```

---

##### `getTodayKey(): string`

現在の日付を `YYYY-MM-DD` 形式で返します。localStorage のキーとして利用します。

```js
PomodoroUtils.getTodayKey(); // "2026-04-17"
```

---

##### `parseStats(raw: string | null, todayKey: string): { sessions: number, totalMinutes: number }`

localStorage の生文字列を解析して統計オブジェクトを返します。

- `raw` が `null`、空文字、不正な JSON、または日付が異なる場合は `{ sessions: 0, totalMinutes: 0 }` を返します。

```js
const raw = JSON.stringify({ date: "2026-04-17", sessions: 4, totalMinutes: 100 });
PomodoroUtils.parseStats(raw, "2026-04-17");
// { sessions: 4, totalMinutes: 100 }

PomodoroUtils.parseStats(null, "2026-04-17");
// { sessions: 0, totalMinutes: 0 }
```

---

##### `buildUpdatedStats(currentStats: object, workMinutes: number, todayKey: string): object`

現在の統計にセッション完了を加算した新しいオブジェクトを返します（元のオブジェクトは変更しません）。

```js
PomodoroUtils.buildUpdatedStats({ sessions: 3, totalMinutes: 75 }, 25, "2026-04-17");
// { date: "2026-04-17", sessions: 4, totalMinutes: 100 }
```

---

##### `getModeConfig(mode: string): object`

モード名に対応する設定オブジェクトを返します。

```js
PomodoroUtils.getModeConfig('work');
// { timeLeft: 1500, totalSeconds: 1500, statusText: "作業中", strokeColor: "#5B4DC7" }

PomodoroUtils.getModeConfig('break');
// { timeLeft: 300, totalSeconds: 300, statusText: "休憩中", strokeColor: "#10B981" }
```

---

## ブラウザ実行セクション

`document.getElementById('timerDisplay')` が存在する場合のみ実行されます（ブラウザ環境判定）。

### DOM 要素

| ID | 要素 | 役割 |
|----|------|------|
| `timerDisplay` | `<div>` | タイマーの残り時間（`MM:SS` 形式） |
| `status` | `<p>` | 現在のモードテキスト（`作業中` / `休憩中`） |
| `startBtn` | `<button>` | 開始/停止ボタン |
| `resetBtn` | `<button>` | リセットボタン |
| `progress` | `<circle>` | SVG プログレスリング |
| `sessionCount` | `<span>` | 本日の完了セッション数 |
| `totalTime` | `<span>` | 本日の累計集中時間 |

### タイマー動作フロー

```
開始ボタン押下
  └─ startTimer() → setInterval(tick, 1000) 開始
       └─ tick() 毎秒実行
            ├─ timeLeft-- → updateDisplay() / updateProgress()
            └─ timeLeft < 0 → onTimerComplete()
                  ├─ [作業モード完了] updateStats() → localStorage 保存
                  │                   sendNotification() / playSound('work-done')
                  │                   switchMode('break')
                  └─ [休憩モード完了] sendNotification() / playSound('break-done')
                                      switchMode('work')
                  └─ startTimer() (自動開始)
```

### 通知・サウンド

#### ブラウザ通知

`Notification API` を使用します。初回起動時に通知許可を要求します。

- **作業完了時**: タイトル `作業完了！`、本文 `休憩を始めましょう 🎉`
- **休憩完了時**: タイトル `休憩終了！`、本文 `作業を再開しましょう 💪`

アイコンパス: `/static/favicon.ico`

#### サウンド通知

`Web Audio API`（`AudioContext`）を使用してビープ音を生成します。

| タイプ | 周波数 | 発音パターン |
|--------|--------|------------|
| `work-done` | 880Hz → 1100Hz → 880Hz | 3回ビープ（各0.15秒） |
| `break-done` | 660Hz | 1回ビープ（0.3秒） |

---

## CSS コンポーネント

### カラーパレット

| 色 | コード | 用途 |
|----|--------|------|
| パープル | `#5B4DC7` | 作業モード、ボタン、テキスト |
| グリーン | `#10B981` | 休憩モードのプログレスリング |
| ダーク | `#1a1a2e` | タイトル、タイマー数字 |
| グレー | `#6B7280` | 統計ラベル |
| ライトグレー | `#E5E7EB` | プログレスリング背景 |

### 主要コンポーネント

| クラス | 説明 |
|--------|------|
| `.container` | 最大幅400px のレイアウト制御 |
| `.card` | 白背景・角丸・シャドウのカード |
| `.timer-wrapper` | SVG リングと時刻表示の重ね合わせコンテナ |
| `.timer-progress` | SVG プログレスリング（`stroke-dashoffset` でアニメーション） |
| `.btn-primary` | 塗りつぶしボタン（開始/停止） |
| `.btn-outline` | 枠線ボタン（リセット） |
| `.stats` | 本日の進捗表示エリア |

### レスポンシブ対応

`@media (max-width: 480px)` で以下を調整します。

- タイマーリングのサイズ: `200px` → `170px`
- タイマー数字のフォントサイズ: `3rem` → `2.4rem`
- ボタンのパディング・フォントサイズを縮小
- カードの余白を縮小
