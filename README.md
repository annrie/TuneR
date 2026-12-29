<p align="center">
  <img src="src-tauri/icons/128x128.png" alt="TuneR logo" width="128" height="128" />
</p>

<h1 align="center">TuneR</h1>

<p align="center">
  An internet radio app for macOS / iOS built with Tauri v2 + Vue 3<br>
  Tauri v2 + Vue 3 で作られた、macOS / iOS 向けインターネットラジオアプリ<br>
  <sub>The capital "R" stands for Radio / 大文字の R は Radio の R</sub>
</p>

<p align="center">
  <!-- License -->
  <a href="LICENSE">
    <img src="https://img.shields.io/github/license/annrie/TuneR.svg" alt="License">
  </a>
  <!-- Latest release -->
  <a href="https://github.com/annrie/TuneR/releases/latest">
    <img src="https://img.shields.io/github/v/release/annrie/TuneR.svg" alt="Latest release">
  </a>
  <!-- Downloads total -->
  <a href="https://github.com/annrie/TuneR/releases">
    <img src="https://img.shields.io/github/downloads/annrie/TuneR/total.svg" alt="Total downloads">
  </a>
  <!-- Downloads latest release -->
  <a href="https://github.com/annrie/TuneR/releases/latest">
    <img src="https://img.shields.io/github/downloads/annrie/TuneR/latest/total.svg" alt="Latest release downloads">
  </a>
  <!-- Stars -->
  <a href="https://github.com/annrie/TuneR/stargazers">
    <img src="https://img.shields.io/github/stars/annrie/TuneR.svg" alt="Stars">
  </a>
</p>

<p align="center">
  <a href="#english">English</a> | <a href="#日本語">日本語</a>
</p>

<p align="center">
  <img src="docs/images/main.png" alt="TuneR main screen" width="760" />
</p>

---

## English

### Installation (macOS)

1. Download the `.dmg` file from the [latest release](https://github.com/annrie/TuneR/releases/latest) (Intel and Apple Silicon).
2. Open it and drag TuneR into your Applications folder.
3. Follow "First launch" below to open it.

### First launch

TuneR is not notarized by Apple, so macOS blocks it the first time you open it. Close the warning, then follow the steps below. After that, it opens normally.

- **macOS 15 or later:** Open System Settings > Privacy & Security, scroll down to Security, and click "Open Anyway". Click "Open Anyway" again in the confirmation window, then enter your login password. The button in System Settings is available for about an hour after you try to open the app.
- **macOS 14 or earlier:** Right-click the app and choose "Open".

### Features

- 🌍 **Radio stations from all over the world** — search by country or keyword via the [Radio Browser API](https://www.radio-browser.info/)
- 🎵 **Now-playing song titles** — real-time ICY metadata (with a Rust-side fallback for stations without CORS support)
- 🔒 **Lock screen / Control Center integration** — shows song title, station name, and logo via the Media Session API, with playback controls
- 🪟 **Mini player** — a compact always-on-top remote window (macOS, `⌘⇧M`)
- ⭐ **Favorites** — one-click bookmarking with a paginated list
- 🌗 **Dark mode** — follows the system or toggle manually
- 🌐 **8 languages** — Japanese, English, German, Spanish, French, Korean, Portuguese (Brazil), Traditional Chinese
- 📱 **iPhone / iPad support** — background playback, keeps playing while locked

### Tech Stack

| Area | Technology |
|------|------------|
| Framework | [Tauri v2](https://tauri.app/) (Rust) + [Vue 3](https://vuejs.org/) (Composition API) |
| Build | Vite 7 + TypeScript |
| State | Pinia |
| UI | Tailwind CSS v4 + Headless UI + unplugin-icons (Heroicons) |
| i18n | vue-i18n |
| Audio | HTML5 Audio + IcecastMetadataPlayer + Rust (reqwest) fallback |

### Development

```bash
pnpm install

# Desktop (macOS)
pnpm tauri dev

# iOS simulator / device
pnpm tauri ios dev --host
```

### Build

```bash
# macOS universal binary (Intel + Apple Silicon)
pnpm tauri build --target universal-apple-darwin

# iOS (requires Apple Developer signing)
pnpm tauri ios build
```

### Rust Unit Tests

```bash
cd src-tauri && cargo test --lib
```

---

## 日本語

### インストール（macOS）

1. [最新版のページ](https://github.com/annrie/TuneR/releases/latest)から、`.dmg` のファイルをダウンロードします（Intel / Apple Silicon 共通）。
2. 開いて、TuneR を「アプリケーション」フォルダに入れます。
3. 下の「初回の起動」のとおりに開きます。

### 初回の起動

TuneR は Apple の公証を受けていないため、最初に開くと macOS に止められます。警告を閉じてから、次のとおりに開いてください。2 回目からは普通に開けます。

- **macOS 15 以降:** 「システム設定」→「プライバシーとセキュリティ」を開き、下のほうの「セキュリティ」で「このまま開く」を押します。確認の画面でもう一度「このまま開く」を押し、ログインパスワードを入力します。設定にボタンが出るのは、アプリを開こうとしてから約 1 時間です。
- **macOS 14 以前:** アプリを右クリックして「開く」を選びます。

### 特徴

- 🌍 **世界中のラジオ局** — [Radio Browser API](https://www.radio-browser.info/) から国別・キーワードで検索
- 🎵 **今流れている曲名を表示** — ICY メタデータをリアルタイム取得（CORS 非対応局は Rust 側でフォールバック取得）
- 🔒 **ロック画面 / コントロールセンター対応** — Media Session 連携で曲名・局名・ロゴを表示、再生操作も可能
- 🪟 **ミニプレイヤー** — 常に手前に表示されるコンパクトなリモコンウィンドウ（macOS、`⌘⇧M`）
- ⭐ **お気に入り** — ワンクリックで登録、ページネーション付き一覧
- 🌗 **ダークモード** — システム連動 / 手動切替
- 🌐 **8言語対応** — 日本語・英語・ドイツ語・スペイン語・フランス語・韓国語・ポルトガル語(ブラジル)・中国語(繁体)
- 📱 **iPhone / iPad 対応** — バックグラウンド再生・ロック中の再生継続

### 技術スタック

| 分野 | 技術 |
|------|------|
| フレームワーク | [Tauri v2](https://tauri.app/) (Rust) + [Vue 3](https://vuejs.org/) (Composition API) |
| ビルド | Vite 7 + TypeScript |
| 状態管理 | Pinia |
| UI | Tailwind CSS v4 + Headless UI + unplugin-icons (Heroicons) |
| 国際化 | vue-i18n |
| 音声 | HTML5 Audio + IcecastMetadataPlayer + Rust (reqwest) フォールバック |

### 開発

```bash
pnpm install

# デスクトップ (macOS)
pnpm tauri dev

# iOS シミュレータ / 実機
pnpm tauri ios dev --host
```

### ビルド

```bash
# macOS ユニバーサルバイナリ (Intel + Apple Silicon)
pnpm tauri build --target universal-apple-darwin

# iOS (要 Apple Developer 署名)
pnpm tauri ios build
```

### Rust ユニットテスト

```bash
cd src-tauri && cargo test --lib
```
