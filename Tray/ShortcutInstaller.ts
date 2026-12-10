// CLI that adds or removes the Start menu shortcut of Claude Code Parallel: `tsx Tray/ShortcutInstaller.ts install|uninstall`.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildIconIco } from "./IconBuilder.ts";

const ROOT_PATH = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const LAUNCHER_PATH = path.join(ROOT_PATH, "Tray", "Launch.vbs");
const ICON_PATH = path.join(ROOT_PATH, "Data", "AppIcon.ico");
const SHORTCUT_PATH = path.join(process.env.APPDATA ?? "", "Microsoft", "Windows", "Start Menu", "Programs", "Claude Code Parallel.lnk");

/** Quotes a string for a PowerShell single-quoted literal. */
function quotePowerShell(text: string): string {
  return `'${text.replaceAll("'", "''")}'`;
}

/** Creates the Start menu shortcut, which runs Launch.vbs with the generated icon. */
export function installShortcut(): void {
  fs.mkdirSync(path.dirname(ICON_PATH), { recursive: true });
  fs.writeFileSync(ICON_PATH, buildIconIco());
  const script = [`$shortcut = (New-Object -ComObject WScript.Shell).CreateShortcut(${quotePowerShell(SHORTCUT_PATH)})`, `$shortcut.TargetPath = 'wscript.exe'`, `$shortcut.Arguments = ${quotePowerShell(`"${LAUNCHER_PATH}"`)}`, `$shortcut.WorkingDirectory = ${quotePowerShell(ROOT_PATH)}`, `$shortcut.IconLocation = ${quotePowerShell(ICON_PATH)}`, `$shortcut.Description = 'Claude Code Parallel'`, "$shortcut.Save()"].join("; ");
  execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script], { stdio: "inherit" });
}

/** Removes the Start menu shortcut and its icon. */
export function uninstallShortcut(): void {
  fs.rmSync(SHORTCUT_PATH, { force: true });
  fs.rmSync(ICON_PATH, { force: true });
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
