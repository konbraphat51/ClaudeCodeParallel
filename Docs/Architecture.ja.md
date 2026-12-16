# アーキテクチャ

English: [Architecture.md](Architecture.md)

## データソース（読み取り専用）

| ソース                                   | 用途                                                      |
| ---------------------------------------- | --------------------------------------------------------- |
| `~/.claude/sessions/<pid>.json`          | 稼働中セッション一覧：名前、cwd、`busy`/`idle` 状態       |
| `~/.claude/projects/*/<sessionId>.jsonl` | トランスクリプト：タイトル、直近の指示/返答、実行中ツール |

レジストリのエントリは `pid` のプロセスが生きている場合のみ稼働中とみなします。トランスクリプトが無い（開いただけで未指示の）セッションは表示しません。これらはClaude Codeの内部ファイル（非公開仕様）のため、バージョンにより変わる可能性があります。

## 構成

クラス図・シーケンス図は [Architecture.md](Architecture.md) を参照してください（図は言語非依存）。

- `Server/Main.ts`: HTTPサーバー（`GET /api/sessions`、`POST /api/open`、`POST /api/hide`、`dist/` 配信）
- `Server/SessionReader.ts`: レジストリ読み取りとステータス判定
- `Server/TranscriptReader.ts`: トランスクリプト末尾の要約（mtime/サイズでキャッシュ）
- `src/App.vue`: 2秒ごとにポーリングしてカードを表示

## デスクトップアプリ（トレイ）

スタートメニューのショートカット（`Tray/ShortcutInstaller.ts` が作成）は `Tray/Launch.vbs` を実行し、コンソール窓なしで `Tray/Main.ts` を起動します。ポートで既にサーバーが応答していればページを開くだけで終了します。そうでなければ `Server/Main.ts` を子プロセスとして起動し（`Tray/ServerProcess.ts`）、準備ができたらページを開き、[systray2](https://www.npmjs.com/package/systray2) のトレイアイコン（**ページを開く** / **終了**）を表示します。「終了」でサーバーを停止し、サーバーが終了するとアプリも終了します。アイコンは `Tray/IconBuilder.ts` がメモリ上で描画し、インストーラーがショートカット用に `Data/AppIcon-<hash>.ico` へ書き出します。ブラウザのタブアイコン `public/Favicon.svg` は同じデザインなので、変更時は両方を更新してください。

シーケンス図は [Architecture.md](Architecture.md#desktop-app-tray) を参照してください。

## ステータス

- `busy` / `idle`: レジストリの値。
- バックグラウンド処理: `Server/BackgroundTaskTracker.ts` がトランスクリプトを差分スキャンし、起動結果から終了通知（completed/failed/stopped/killed）までを稼働中とみなします。セッションのプロセス起動前に始まったものは無視します。
- 非表示: VSCodeでチャットを閉じてもプロセスが残るため、レジストリでは開いているものと区別できません。`POST /api/hide` がセッションIDと当時の `statusUpdatedAt` を `Data/HiddenSessions.json` に保存し、ステータスが変わるとカードが再表示されます。ヘッダーの「非表示を解除」ボタンが `POST /api/hide/reset` を呼び、保存内容を消去します。
- `attention`（承認待ちの可能性）: レジストリが `busy` で、最後のメッセージが未応答の `tool_use` で、10秒間書き込みがない場合。ヒューリスティックのため、長時間実行中のツールも該当します。

## セキュリティ

サーバーは `127.0.0.1` のみで待ち受け、ローカル以外の `Origin` を拒否します。`/api/open` は自身が検出したセッションIDのみ受け付けます。
