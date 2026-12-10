// CLI that adds or removes the Start menu shortcut of Claude Code Parallel: `tsx Tray/ShortcutInstaller.ts install|uninstall`.
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildIconIco } from "./IconBuilder.ts";

const ROOT_PATH = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const LAUNCHER_PATH = path.join(ROOT_PATH, "Tray", "Launch.vbs");
const ICON_DIRECTORY = path.join(ROOT_PATH, "Data");
const SHORTCUT_PATH = path.join(process.env.APPDATA ?? "", "Microsoft", "Windows", "Start Menu", "Programs", "Claude Code Parallel.lnk");

/** Quotes a string for a PowerShell single-quoted literal. */
function quotePowerShell(text: string): string {
  return `'${text.replaceAll("'", "''")}'`;
}

/** Deletes every generated icon file (AppIcon*.ico). */
function removeIconFiles(): void {
  if (!fs.existsSync(ICON_DIRECTORY)) return;
  for (const name of fs.readdirSync(ICON_DIRECTORY)) {
    if (/^AppIcon.*\.ico$/.test(name)) fs.rmSync(path.join(ICON_DIRECTORY, name), { force: true });
  }
}

/** Creates the Start menu shortcut, which runs Launch.vbs with the generated icon. */
export function installShortcut(): void {
  const icon = buildIconIco();
  // the file name carries a content hash, because Windows caches shortcut icons by path
  const iconPath = path.join(ICON_DIRECTORY, `AppIcon-${crypto.createHash("sha256").update(icon).digest("hex").slice(0, 8)}.ico`);
  removeIconFiles();
  fs.mkdirSync(ICON_DIRECTORY, { recursive: true });
  fs.writeFileSync(iconPath, icon);
  const script = [`$shortcut = (New-Object -ComObject WScript.Shell).CreateShortcut(${quotePowerShell(SHORTCUT_PATH)})`, `$shortcut.TargetPath = 'wscript.exe'`, `$shortcut.Arguments = ${quotePowerShell(`"${LAUNCHER_PATH}"`)}`, `$shortcut.WorkingDirectory = ${quotePowerShell(ROOT_PATH)}`, `$shortcut.IconLocation = ${quotePowerShell(iconPath)}`, `$shortcut.Description = 'Claude Code Parallel'`, "$shortcut.Save()"].join("; ");
  execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script], { stdio: "inherit" });
}

/** Removes the Start menu shortcut and its icon. */
export function uninstallShortcut(): void {
  fs.rmSync(SHORTCUT_PATH, { force: true });
  removeIconFiles();
}

const command = process.argv[2];
if (command === "install") {
  installShortcut();
  console.log(`Created: ${SHORTCUT_PATH}`);
} else if (command === "uninstall") {
  uninstallShortcut();
  console.log(`Removed: ${SHORTCUT_PATH}`);
} else {
  console.error("Usage: tsx Tray/ShortcutInstaller.ts install|uninstall");
  process.exitCode = 1;
}
