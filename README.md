# TaskbarTokens

Windows taskbar/tray indicator for AI coding quotas inspired by CodexBar.

## Goals
- Tiny tray icon with session + weekly usage bars.
- Compact panel UI with reset timers.
- Phase 1 providers: Codex, Gemini, OpenCode.

## Requirements
- Node.js 18+ (for Electron tooling)
- Provider CLIs installed if you want CLI polling

## Dev (planned)
- `npm install`
- `npm run dev`

## Config
`config/settings.json` controls providers and polling intervals.

## Notes
- Cookie access is opt-in and will be handled via optional scripts.
- Tokens should be stored in Windows Credential Manager.