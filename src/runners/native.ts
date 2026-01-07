import { spawn } from "child_process";

export async function runNative(cmd: string, args: string[], timeoutMs = 8000): Promise<{ stdout: string; stderr: string; code: number }> {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, {
      windowsHide: true,
      stdio: ["pipe", "pipe", "pipe"],
      env: {
        ...process.env,
        // Some CLIs check for CI/non-interactive mode
        CI: "true",
        TERM: "dumb"
      }
    });
    
    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk) => (stdout += chunk.toString("utf8")));
    child.stderr.on("data", (chunk) => (stderr += chunk.toString("utf8")));

    const timer = setTimeout(() => {
      child.kill();
      resolve({ stdout, stderr, code: -1 });
    }, timeoutMs);
    
    child.on("error", (err) => {
      clearTimeout(timer);
      resolve({ stdout, stderr: err.message, code: -1 });
    });
    
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ stdout, stderr, code: code ?? -1 });
    });
  });
}
