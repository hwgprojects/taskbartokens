import { runNative } from "./native";

export async function runWsl(cmd: string, args: string[], timeoutMs = 12000) {
  // Source nvm and common profile locations, then run the command
  
  // If the command is already a shell (sh/bash) with -c, just run the script directly
  // to avoid double-wrapping issues
  let fullCommand: string;
  if ((cmd === "sh" || cmd === "bash") && args[0] === "-c" && args.length === 2) {
    fullCommand = args[1];
  } else {
    const escapedArgs = args.map(a => `"${a.replace(/"/g, '\\"')}"`).join(" ");
    fullCommand = `${cmd} ${escapedArgs}`.trim();
  }
  
  // Build a command that sources common profile files to get PATH set up
  const shellScript = [
    'export NVM_DIR="$HOME/.nvm"',
    '[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"',
    'export PATH="$HOME/.local/bin:$HOME/.opencode/bin:$PATH"',
    fullCommand
  ].join("; ");
  
  return runNative("wsl.exe", [
    "-e", "bash", "-c", shellScript
  ], timeoutMs);
}
