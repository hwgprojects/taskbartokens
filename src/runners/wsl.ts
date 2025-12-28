import { runNative } from "./native";

export async function runWsl(cmd: string, args: string[], timeoutMs = 8000) {
  return runNative("wsl.exe", ["-e", cmd, ...args], timeoutMs);
}