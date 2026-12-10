// Entry point of the desktop app: runs the dashboard server, opens the page, and keeps a tray icon (Open page / Quit) while running.
import { spawn } from "node:child_process";
import SysTrayModule, { type MenuItem } from "systray2";
import { buildIconIco } from "./IconBuilder.ts";
import { ServerProcess } from "./ServerProcess.ts";

const URL = `http://127.0.0.1:${process.env.PORT || 4310}`;
const READY_TIMEOUT_MS = 20000;
const IS_JAPANESE = Intl.DateTimeFormat().resolvedOptions().locale.startsWith("ja");
const TEXT = IS_JAPANESE ? { open: "ページを開く", quit: "終了" } : { open: "Open page", quit: "Quit" };

// systray2 is CommonJS, so under ESM the class may sit on `.default`
const SysTray = (SysTrayModule as unknown as { default?: typeof SysTrayModule }).default ?? SysTrayModule;

/** Opens the dashboard in the default browser. */
function openPage(): void {
  spawn("cmd", ["/c", "start", "", URL], { stdio: "ignore", windowsHide: true });
}

/** Whether a dashboard server already answers on the URL. */
async function isServerResponding(): Promise<boolean> {
  try {
    return (await fetch(`${URL}/api/sessions`)).ok;
  } catch {
    return false;
  }
}

/** Waits until the server answers, or gives up after READY_TIMEOUT_MS. */
async function waitForServer(): Promise<boolean> {
  for (const startedAt = Date.now(); Date.now() - startedAt < READY_TIMEOUT_MS;) {
    if (await isServerResponding()) return true;
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  return false;
}

/** Runs the server and the tray icon until the user quits or the server ends. */
async function runApp(): Promise<void> {
  const menuItem = (title: string): MenuItem => ({ title, tooltip: title, enabled: true });
  const tray = new SysTray({
    menu: {
      icon: buildIconIco().toString("base64"),
      title: "",
      tooltip: "Claude Code Parallel",
      items: [menuItem(TEXT.open), SysTray.separator, menuItem(TEXT.quit)],
    },
  });
  const server = new ServerProcess(() => void tray.kill());
  server.start();

  void tray.onClick((event) => {
    if (event.item.title === TEXT.open) openPage();
    else if (event.item.title === TEXT.quit) server.stop();
  });

  if (await waitForServer()) openPage();
}

// a second launch (e.g. from the Start menu) just opens the page of the running instance
if (await isServerResponding()) openPage();
else await runApp();
