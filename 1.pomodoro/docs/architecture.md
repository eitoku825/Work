# アーキテクチャ概要

## 全体構成

ポモドーロタイマーはシンプルなシングルページWebアプリケーションです。

```
┌─────────────────────────────────────────┐
│              ブラウザ                    │
│  ┌────────────────────────────────────┐ │
│  │  HTML (index.html)                 │ │
│  │  CSS  (style.css)                  │ │
│  │  JS   (timer.js / PomodoroUtils)   │ │
│  └────────────────────────────────────┘ │
└───────────────────┬─────────────────────┘
                    │ HTTP GET /
┌───────────────────▼─────────────────────┐
│         Flask サーバー (app.py)          │
│  ルート: GET /  → index.html をレンダリング│
└─────────────────────────────────────────┘
```

## 技術スタック

| レイヤー | 技術 |
|----------|------|
| バックエンド | Python / Flask |
| フロントエンド | バニラ JavaScript (ES5+) |
| スタイリング | CSS3 (Flexbox, SVG アニメーション) |
| データ永続化 | ブラウザ localStorage |
| テスト (Python) | pytest |
| テスト (JS) | Jest |

## ファイル構成

```
1.pomodoro/
├── app.py                  # Flask アプリケーション本体
├── templates/
│   └── index.html          # メインページテンプレート
├── static/
│   ├── css/
│   │   └── style.css       # スタイルシート
│   └── js/
│       └── timer.js        # タイマーロジック（PomodoroUtils + DOM制御）
├── tests/
│   ├── test_app.py         # Flask ルートの pytest テスト
│   └── test_timer.test.js  # PomodoroUtils の Jest テスト
├── package.json
└── pytest.ini
```

## 設計方針

- **関心の分離**: `timer.js` 内でピュア関数（`PomodoroUtils`）と DOM 操作コードを明確に分離
- **テスト容易性**: ピュア関数は Node.js 環境でも `require()` によりテスト可能
- **サーバーレスロジック**: タイマー動作・統計管理はすべてクライアントサイドで完結し、サーバーへの通信は不要
