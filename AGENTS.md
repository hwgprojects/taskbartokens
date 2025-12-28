# AGENTS

## Project Intent
- Windows tray app for AI quota indicators (Codex/Gemini/OpenCode first).
- Electron main process + small panel UI.

## Coding Guidelines
- Use TypeScript for all app code.
- Keep logic in `src/core` and `src/providers`.
- Keep UI in `src/app` and keep it minimal.
- Prefer small, testable functions; avoid global state.
- Keep config in `config/settings.json`; do not store secrets in plaintext.

## Security
- If tokens are required, store them in Windows Credential Manager.
- Browser cookie access is opt-in only.

## Style
- ASCII only; no Unicode in source unless necessary.
- Minimal comments; only explain non-obvious logic.