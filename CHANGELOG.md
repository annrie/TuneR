# Changelog


## v0.3.5

[compare changes](https://github.com/annrie/TuneR/compare/v0.3.4...v0.3.5)

### 🐛 バグ修正

- **deps:** Bump cookie to 0.18.4 (GHSA-8wcq-xq25-7fhm) ([9610b28](https://github.com/annrie/TuneR/commit/9610b28))
- **player:** 🐛 鳴らし続けるとメモリが増え続ける問題を直す / Fix memory growth during continuous playback ([3e16f85](https://github.com/annrie/TuneR/commit/3e16f85))
- **player:** 🐛 ミニプレイヤーで長く聴いたあとの一時停止から再開できない問題を直す / Fix resuming with media keys after a long mini player session ([4d8fa94](https://github.com/annrie/TuneR/commit/4d8fa94))

### 📖 ドキュメント

- **readme:** 📖 入れ方と初回の起動の案内を追加 / Add installation and first-launch instructions ([f33ec7f](https://github.com/annrie/TuneR/commit/f33ec7f))

### 📦 ビルド

- **deps:** 🔒 semver を 7.8.6 に上げ、ReDoS の指摘を解消 / Bump semver to 7.8.6 to clear a ReDoS advisory ([8ca1c60](https://github.com/annrie/TuneR/commit/8ca1c60))
- **deps:** 🔒 vue-i18n を 11.7.3 に上げ、翻訳文の脆弱性 3 件の修正を取り込む / Bump vue-i18n to 11.7.3 to pick up three security fixes ([8b0db52](https://github.com/annrie/TuneR/commit/8b0db52))

### 🧹 ビルドプロセスまたは補助ツールの変更

- 🔥 使っていないビルドログ xcode.txt を削除 / Remove unused build log xcode.txt ([af3ec2b](https://github.com/annrie/TuneR/commit/af3ec2b))

### ❤️ Contributors

- Annrie ([@annrie](https://github.com/annrie))
- Claude <noreply@anthropic.com>

## v0.3.4

[compare changes](https://github.com/annrie/TuneR/compare/v0.3.3...v0.3.4)

### 📦 ビルド

- **deps:** 🔧 iOS・mobile の ACL スキーマを tauri 2.12.5 に合わせて再生成 / Regenerate iOS and mobile ACL schemas for tauri 2.12.5 ([ef0eeba](https://github.com/annrie/TuneR/commit/ef0eeba))
- **ios:** 📱 iOS の最小 OS を 14.0 から 15.0 に上げる / Raise iOS minimum deployment target from 14.0 to 15.0 ([9c03804](https://github.com/annrie/TuneR/commit/9c03804))
- **ios:** 🔏 実機用 IPA の再署名スクリプトを追加 / Add re-signing script for on-device IPAs ([b1e0fc1](https://github.com/annrie/TuneR/commit/b1e0fc1))

### ❤️ Contributors

- Annrie ([@annrie](https://github.com/annrie))

## v0.3.3

[compare changes](https://github.com/annrie/TuneR/compare/v0.3.2...v0.3.3)

### 🐛 バグ修正

- 🔏 macOSビルドをadhoc署名するよう設定 / Sign macOS builds with adhoc identity ([222148c](https://github.com/annrie/TuneR/commit/222148c))
- 🐛 iOSアプリアイコンをTauriデフォルトからラジオアイコンへ同期 / Sync iOS app icon from Tauri default to the radio icon ([6425767](https://github.com/annrie/TuneR/commit/6425767))

### 📖 ドキュメント

- 📸 READMEにメイン画面のスクリーンショットを追加 / Add main screen screenshot to README ([5966283](https://github.com/annrie/TuneR/commit/5966283))

### 📦 ビルド

- **deps:** ⬆️ vite 8.3.5 ほかで Snyk の High を解消 / Bump vite to 8.3.5 and others to clear Snyk High issues ([0f62c74](https://github.com/annrie/TuneR/commit/0f62c74))
- **deps:** ⬆️ tauri 2.12.5(セキュリティ修正)・vue 3.5.44 ほか minor/patch 一括更新 / Bump tauri to 2.12.5 (security fix), vue and other minor/patch deps ([82181fa](https://github.com/annrie/TuneR/commit/82181fa))

### ❤️ Contributors

- Annrie ([@annrie](https://github.com/annrie))

## v0.3.2

[compare changes](https://github.com/annrie/TuneR/compare/v0.3.1...v0.3.2)

### 🐛 バグ修正

- Roll back tagging failures and accept CRLF lockfiles ([975624c](https://github.com/annrie/TuneR/commit/975624c))

### 📖 ドキュメント

- **ios:** 📝 プラットフォーム消失によるビルド失敗と再署名の待機知見を追記 ([d247e3c](https://github.com/annrie/TuneR/commit/d247e3c))

### 📦 ビルド

- Add release script that syncs every version field ([b731041](https://github.com/annrie/TuneR/commit/b731041))
- Allow extra version fields with an expected match count ([f011557](https://github.com/annrie/TuneR/commit/f011557))
- **deps:** ⬆️ tauri 2.11.6(セキュリティ修正)・vite 8.3.1・vue 3.5.43 ほか minor/patch 一括更新 / Bump tauri to 2.11.6 (security fix), vite, vue and other minor/patch deps ([96de41c](https://github.com/annrie/TuneR/commit/96de41c))

### 🧹 ビルドプロセスまたは補助ツールの変更

- **ios:** 🔧 gen/appleのInfo.plist版数を0.3.1へ同期 ([b18c6c4](https://github.com/annrie/TuneR/commit/b18c6c4))
- Align Cargo.toml version with app version ([cfd797b](https://github.com/annrie/TuneR/commit/cfd797b))
- **ios:** Align project.yml CFBundleVersion with app version ([11125de](https://github.com/annrie/TuneR/commit/11125de))
- 🔧 Codex アプリのプロジェクト設定を追跡 / Track Codex app project settings (.codex) ([4ced4f0](https://github.com/annrie/TuneR/commit/4ced4f0))

### ❤️ Contributors

- Annrie ([@annrie](https://github.com/annrie))

## v0.3.1

[compare changes](https://github.com/annrie/TuneR/compare/v0.3.0...v0.3.1)

### 🐛 バグ修正

- **player:** 🐛 ミニ窓運用中の再接続凍結を無音キープアライブ+復帰時キックで解消 ([a431d0b](https://github.com/annrie/TuneR/commit/a431d0b))

### ❤️ Contributors

- Annrie ([@annrie](https://github.com/annrie))

## v0.3.0

[compare changes](https://github.com/annrie/TuneR/compare/v0.2.1...v0.3.0)

### 🚀 新機能

- **stations:** 🚀 再生不可局を除外せず「非対応」バッジで明示する方式へ転換 ([656c33c](https://github.com/annrie/TuneR/commit/656c33c))

### 🐛 バグ修正

- **stations:** 🐛 Oggライブストリーム非対応を静的初期値+実再生成功で解除する判定へ ([a56cf10](https://github.com/annrie/TuneR/commit/a56cf10))

### ♻️ リファクタリング

- **player:** ♻️ コーデック除外を静的リストからcanPlayType実行時判定へ ([1581c63](https://github.com/annrie/TuneR/commit/1581c63))

### 📦 ビルド

- **deps:** ⬆️ Snyk指摘のesbuild/nanoid/postcssを更新しminor/patch一括適用 ([b6e3c55](https://github.com/annrie/TuneR/commit/b6e3c55))

### ❤️ Contributors

- Annrie ([@annrie](https://github.com/annrie))

## v0.2.1

[compare changes](https://github.com/annrie/TuneR/compare/v0.2.0...v0.2.1)

### 🐛 バグ修正

- **ios:** 🔧 実機release再署名に伴うXcodeプロジェクト設定を同期 ([c432e47](https://github.com/annrie/TuneR/commit/c432e47))
- **ios:** 🐛 スクリプトサンドボックスを無効化しiOSビルドを復旧 ([7b40858](https://github.com/annrie/TuneR/commit/7b40858))
- **player:** 🐛 再生断を検知してバックオフ付き自動再接続する ([a979097](https://github.com/annrie/TuneR/commit/a979097))
- **player:** 🐛 復旧判定を再生位置の実前進に限定しgive-up不達を防ぐ ([3a1f038](https://github.com/annrie/TuneR/commit/3a1f038))
- **csp:** 🐛 非標準ポートのストリーム局が本番で再生できない問題を修正 ([60c6f67](https://github.com/annrie/TuneR/commit/60c6f67))
- **player:** 🐛 停止後の再開失敗を修正し再生不可コーデックの局を除外 ([ef8cff7](https://github.com/annrie/TuneR/commit/ef8cff7))

### 📖 ドキュメント

- **ios:** 📝 旧iOS実機デプロイにios-deploy手順を追記 ([38f5454](https://github.com/annrie/TuneR/commit/38f5454))

### 🧹 ビルドプロセスまたは補助ツールの変更

- 📛 MITライセンスを追加しREADMEにステータスバッジを追加 ([c749c0f](https://github.com/annrie/TuneR/commit/c749c0f))

### ❤️ Contributors

- Annrie ([@annrie](https://github.com/annrie))

## v0.2.0

[compare changes](https://github.com/annrie/TuneR/compare/v0.1.1...v0.2.0)

### 🐛 バグ修正

- **ios:** 🐛 署名チームを設定しiOSビルドの署名エラーを解消 ([736e926](https://github.com/annrie/TuneR/commit/736e926))
- **ios:** 🐛 Externalsをリンク専用にしlibapp.aの重複コピーを解消 ([0bd93f1](https://github.com/annrie/TuneR/commit/0bd93f1))

### 📦 ビルド

- **deps:** ⬆️ vite 8世代へメジャー移行 ([db58c54](https://github.com/annrie/TuneR/commit/db58c54))
- **deps:** 🔧 obug@2.1.4をminimumReleaseAgeExcludeに追加 ([c0e19be](https://github.com/annrie/TuneR/commit/c0e19be))

### ❤️ Contributors

- Annrie ([@annrie](https://github.com/annrie))

## v0.1.1

[compare changes](https://github.com/annrie/TuneR/compare/v0.1.0...v0.1.1)

### 🐛 バグ修正

- 旧WebKit(iOS 15)対応とXcode GUIビルド・実機HMRの修正 ([3ab9edf](https://github.com/annrie/TuneR/commit/3ab9edf))

### 📖 ドキュメント

- READMEを日英併記に変更 ([accb0a5](https://github.com/annrie/TuneR/commit/accb0a5))
- IOS 15実機対応で得た知見をトラブルシューティング表に追記 ([d181ff2](https://github.com/annrie/TuneR/commit/d181ff2))

### 📦 ビルド

- **deps:** ⬆️ tauri 2.11.5ほかminor/patch一括更新 ([bdafb37](https://github.com/annrie/TuneR/commit/bdafb37))
- **release:** 🔧 changelogenによるリリースフローを導入 ([b05c915](https://github.com/annrie/TuneR/commit/b05c915))

### ❤️ Contributors

- Annrie ([@annrie](https://github.com/annrie))

