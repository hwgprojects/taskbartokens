# TaskbarTokens

Windows tray companion that shows live AI quota usage, inspired by CodexBar.

## Why it exists
- See usage at a glance without opening dashboards.
- Session + weekly bars in the tray, quick panel for details.
- Local-first: prefer CLI data; web/cookie access is optional and opt-in.

## Providers

| Provider | Status | Data Source |
|----------|--------|-------------|
| Codex | Working | Session files (`~/.codex/sessions/`) - shows session %, weekly %, tokens |
| OpenCode | Working | `opencode stats --days 7` - shows tokens, cost, sessions |
| Gemini | Working | `gemini --version` - shows CLI version (no usage API) |
| Copilot | Working | `gh api` - shows auth status (usage requires org API) |

## Quick start (dev)

1. Install Node.js 18+
2. `npm install`
3. `npm run build`
4. Copy to Windows: `cp -r dist /mnt/c/Users/<you>/taskbartokens/`
5. From Windows PowerShell: `cd C:\Users\<you>\taskbartokens && npx electron .`

## Config

Edit `config/settings.json`:
- Enable/disable providers
- Set refresh interval (default: 5 minutes)
- Choose WSL or Windows CLI per provider (`preferWsl: true/false`)

```json
{
  "refreshIntervalMinutes": 5,
  "providers": {
    "codex": { "enabled": true, "source": "cli", "preferWsl": true },
    "gemini": { "enabled": true, "source": "cli", "preferWsl": true },
    "opencode": { "enabled": true, "source": "cli", "preferWsl": true },
    "copilot": { "enabled": true, "source": "cli", "preferWsl": false }
  }
}
```

## Architecture

- **Electron main process**: Tray icon, panel window, scheduler, IPC
- **Panel UI**: Dark-themed popup with provider cards and usage bars
- **Providers**: Modular parsers for each AI tool's CLI output
- **Runners**: WSL (`wsl.exe -e bash`) and native (`spawn`) command execution

## Security & privacy
- No passwords stored
- Reads only local CLI output and session files
- Optional cookies are opt-in only
- Tokens should be stored in Windows Credential Manager

## Roadmap
- [ ] Dual-bar tray icon with error/stale badges
- [ ] Settings UI (enable/disable providers, change interval)
- [ ] Auto-start option (Registry Run key)
- [ ] More providers (Claude Code, Cursor, etc.)

## Status
Phase 1 complete. Core functionality working.
