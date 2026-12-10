// Starts and stops the dashboard server (Server/Main.ts) as a child process.
import { spawn, type ChildProcess } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const MAIN_PATH = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "Server", "Main.ts");

/** Manages the lifecycle of one dashboard server process. */
export class ServerProcess {
  private child: ChildProcess | null = null;

  /** @param onExit Called when the server process ends, whether stopped or crashed. */
  constructor(private readonly onExit: () => void) {}

  /** Whether the server process is currently running. */
  get isRunning(): boolean {
    return this.child !== null;
  }

  /** Starts the server; does nothing if already running. */
  start(): void {
    if (this.child) return;
    const child = spawn(process.execPath, ["--import", "tsx", MAIN_PATH], { stdio: "ignore", windowsHide: true });
    child.once("exit", () => {
      if (this.child === child) this.child = null;
      this.onExit();
    });
    this.child = child;
  }

  /** Stops the server; does nothing if not running. */
  stop(): void {
    this.child?.kill();
  }
}
