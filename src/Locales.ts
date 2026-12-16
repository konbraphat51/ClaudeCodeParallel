// UI texts per language. English is the default; Japanese is the localization.
export const messages = {
  en: {
    title: "Claude Code Parallel",
    busy: "Working",
    attention: "Maybe waiting for approval",
    idle: "Idle",
    background: "Background",
    backgroundRunning: "Background tasks running: {n}",
    unknown: "Unknown",
    since: "since",
    ago: "ago",
    lastPrompt: "Last prompt",
    lastReply: "Last reply",
    currentTool: "Current tool",
    open: "Open window",
    hide: "Hide",
    hideHint: "Hide this card until the session becomes active again",
    resetHide: "Reset hide",
    resetHideHint: "Show all cards you have hidden",
    empty: "No live Claude Code sessions found.",
    offline: "Cannot reach the server.",
    sec: "s",
    min: "m",
    hour: "h",
    day: "d",
    justNow: "just now",
  },
  ja: {
    title: "Claude Code Parallel",
    busy: "作業中",
    attention: "承認待ちの可能性",
    idle: "待機中",
    background: "バックグラウンド",
    backgroundRunning: "バックグラウンド処理が稼働中: {n}件",
    unknown: "不明",
    since: "",
    ago: "前",
    lastPrompt: "直近の指示",
    lastReply: "直近の返答",
    currentTool: "実行中のツール",
    open: "ウィンドウを開く",
    hide: "非表示",
    hideHint: "セッションが再び動くまでこのカードを隠します",
    resetHide: "非表示を解除",
    resetHideHint: "非表示にしたカードをすべて再表示します",
    empty: "稼働中のClaude Codeセッションが見つかりません。",
    offline: "サーバーに接続できません。",
    sec: "秒",
    min: "分",
    hour: "時間",
    day: "日",
    justNow: "たった今",
  },
} satisfies Record<string, Record<string, string>>;

/** Supported UI languages. */
export type Language = keyof typeof messages;

/** Shape of one language's UI texts. */
export type Messages = Record<keyof (typeof messages)["en"], string>;

/** Picks the initial language from storage, then the browser. */
export function detectLanguage(): Language {
  const stored = localStorage.getItem("language");
  if (stored !== null && stored in messages) return stored as Language;
  return navigator.language.startsWith("ja") ? "ja" : "en";
}
