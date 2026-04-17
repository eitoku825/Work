# API リファレンス

## エンドポイント一覧

本アプリケーションが提供する HTTP エンドポイントは以下の通りです。

---

### `GET /`

メインページを返します。

#### レスポンス

| ステータスコード | 内容 |
|-----------------|------|
| `200 OK` | `index.html` をレンダリングした HTML |
| `404 Not Found` | 存在しないパスへのアクセス時 |

#### レスポンス例

```
HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8
```

HTML ボディには以下が含まれます。

- `id="timerDisplay"` — タイマー表示要素（初期値: `25:00`）
- `id="status"` — 現在の状態テキスト（初期値: `作業中`）
- `id="startBtn"` — 開始/停止ボタン
- `id="resetBtn"` — リセットボタン
- `id="sessionCount"` — 完了セッション数
- `id="totalTime"` — 本日の集中時間合計
- `id="progress"` — SVG プログレスリング

---

### 静的ファイル

Flask の標準静的ファイル配信機能により以下が提供されます。

| パス | 内容 | Content-Type |
|------|------|-------------|
| `GET /static/css/style.css` | スタイルシート | `text/css` |
| `GET /static/js/timer.js` | タイマースクリプト | `application/javascript` |

---

## 備考

- REST API エンドポイント（`/api/...`）は実装されていません。すべてのデータ管理はブラウザの `localStorage` で行われます。
- サーバーサイドでのセッション管理やデータ保存は行いません。
