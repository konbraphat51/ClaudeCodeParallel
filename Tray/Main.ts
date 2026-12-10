// Entry point of the system tray launcher: start/stop the dashboard server and open it from the tray menu.
import { spawn } from "node:child_process";
import SysTrayModule, { type MenuItem } from "systray2";
import { buildIconBase64 } from "./IconBuilder.ts";
import { ServerProcess } from "./ServerProcess.ts";

const URL = `http://127.0.0.1:${process.env.PORT || 4310}`;
const ICON = buildIconBase64();
const IS_JAPANESE = Intl.DateTimeFormat().resolvedOptions().locale.startsWith("ja");
const TEXT = IS_JAPANESE ? { start: "起動", stop: "停止", open: "ブラウザで開く", quit: "終了", running: "実行中", stopped: "停止中" } : { start: "Start", stop: "Stop", open: "Open in browser", quit: "Quit", running: "Running", stopped: "Stopped" };

// systray2 is CommonJS, so under ESM the class may sit on `.default`
const SysTray = (SysTrayModule as unknown as { default?: typeof SysTrayModule }).default ?? SysTrayModule;

const menuItem = (title: string, enabled = true): MenuItem => ({ title, tooltip: title, enabled });
const items = {
  status: menuItem(TEXT.stopped, false),
  start: menuItem(TEXT.start),
  stop: menuItem(TEXT.stop, false),
  open: menuItem(TEXT.open, false),
  quit: menuItem(TEXT.quit),
};

const tray = new SysTray({
  menu: {
    icon: ICON,
    title: "",
    tooltip: "Claude Code Parallel",
    items: [items.status, SysTray.separator, items.start, items.stop, items.open, SysTray.separator, items.quit],
  },
});

/** Reflects the server state on the menu items. */
function refreshMenu(): void {
  const isRunning = server.isRunning;
  items.status.title = isRunning ? TEXT.running : TEXT.stopped;
  items.start.enabled = !isRunning;
  items.stop.enabled = isRunning;
  items.open.enabled = isRunning;
  for (const item of [items.status, items.start, items.stop, items.open]) {
    void tray.sendAction({ type: "update-item", item });
  }
}

const server = new ServerProcess(refreshMenu);

void tray.onClick((event) => {
  if (event.item.title === TEXT.start) server.start();
  else if (event.item.title === TEXT.stop) server.stop();
  else if (event.item.title === TEXT.open) spawn("cmd", ["/c", "start", "", URL], { stdio: "ignore", windowsHide: true });
  else if (event.item.title === TEXT.quit) {
    server.stop();
    void tray.kill();
    return;
  }
  refreshMenu();
});
