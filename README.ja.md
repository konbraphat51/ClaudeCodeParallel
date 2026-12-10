# Claude Code Parallel

複数のVSCodeウィンドウで動かしているClaude Codeセッションの状況を、1つのウィンドウでまとめて確認できるダッシュボードです（マルチバイブコーディング向け）。

<img width="918" height="858" alt="image" src="https://github.com/user-attachments/assets/69fb2b2e-196e-411c-8adf-192e44539c7f" />

稼働中のセッションごとにカードを表示します：プロジェクト、セッションタイトル、作業中/待機中、バックグラウンド処理（background Bash・Monitor・非同期エージェント）の稼働表示、実行中のツール、直近の指示と返答。ツール呼び出しが10秒以上応答待ちのセッションは「承認待ちの可能性」として強調されます。「ウィンドウを開く」で該当フォルダのVSCodeウィンドウを前面に出せます。

English: [README.md](README.md)

## セットアップ

```sh
git clone <このリポジトリ>
cd ClaudeCodeParallel
pnpm install
pnpm start   # フロントをビルドし http://127.0.0.1:4310 で配信
```

## 2回目以降の起動

```sh
pnpm start
```

ブラウザで http://127.0.0.1:4310 を開きます（ブラウザのメニューからアプリとしてインストールすると専用ウィンドウになります）。

## デスクトップアプリとして実行（Windows）

```sh
pnpm build              # 初回と、フロントエンド更新後
pnpm shortcut:install   # 初回のみ: スタートメニューに「Claude Code Parallel」を追加
```

スタートメニューから「Claude Code Parallel」を起動すると、サーバーがバックグラウンドで起動してダッシュボードが開き、通知領域（システムトレイ）にアイコンが表示されます。アイコンを右クリックすると **ページを開く** / **終了**（サーバーも停止）を選べます。起動中にもう一度起動すると、ページを開くだけです。`pnpm shortcut:uninstall` でショートカットを削除します。

## 主なCLI

| コマンド                  | 説明                                               |
| ------------------------- | -------------------------------------------------- |
| `pnpm start`              | ビルドして配信                                     |
| `pnpm serve`              | ビルド済みダッシュボードを配信                     |
| `pnpm app`                | デスクトップアプリとして実行（サーバー + トレイ）  |
| `pnpm shortcut:install`   | スタートメニューに追加                             |
| `pnpm shortcut:uninstall` | スタートメニューから削除                           |
| `pnpm dev`                | 開発用（サーバー + Vite、ホットリロード）          |
| `pnpm test`               | ユニットテスト                                     |
| `pnpm typecheck`          | サーバー・フロントエンドの型チェック（TypeScript） |

## 設定

`.env.example` を `.env` にコピーするのは任意です。環境変数 `PORT`（既定 4310）と `CLAUDE_HOME`（既定 `~/.claude`）を指定できます。

## 仕組み

[Docs/Architecture.ja.md](Docs/Architecture.ja.md) を参照してください。サーバーは `127.0.0.1` のみで待ち受け、Claude Codeのローカルファイルを読み取り専用で参照します。
