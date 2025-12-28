# TaskbarTokens

Windows tray companion that shows live AI quota usage, inspired by CodexBar.

## Why it exists
- See usage at a glance without opening dashboards.
- Session + weekly bars in the tray, quick panel for details.
- Local-first: prefer CLI data; web/cookie access is optional and opt-in.

## Phase 1 scope
- Providers: Codex, Gemini, OpenCode.
- Windows tray only (no taskbar window), compact popover panel.
- WSL-first polling with Windows fallback.

## Quick start (dev)
1. Install Node.js 18+.
2. `npm install`
3. `npm run dev`

## Config
Edit `config/settings.json`:
- Enable/disable providers.
- Set refresh interval.
- Choose WSL or Windows CLI per provider.

## Security & privacy
- No passwords stored.
- Optional cookies are opt-in only.
- Tokens should be stored in Windows Credential Manager.

## Roadmap
- Real parsers for Codex/Gemini/OpenCode outputs.
- Dual-bar tray icon with error/stale badges.
- CodexBar-style panel UI.
- Auto-start option (user-configurable).

## Status
Early scaffold. Expect breaking changes.
