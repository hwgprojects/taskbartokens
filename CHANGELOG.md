# Changelog

## [0.2.0] - 2026-01-07

### Added
- **Copilot provider**: New provider using `gh` CLI for GitHub Copilot status
- **Panel UI**: Dark-themed popup panel with provider cards, usage bars, and hints
- **Preload script**: Secure IPC bridge for renderer process
- **Programmatic tray icon**: Color-coded circle based on provider status (green/yellow/red)

### Changed
- **Codex provider**: Now reads session files from `~/.codex/sessions/` to extract rate limits (session %, weekly %, reset times, token counts)
- **OpenCode provider**: Parses `opencode stats --days 7` table output for tokens, cost, sessions
- **Gemini provider**: Shows CLI version info (no usage API available)
- **WSL runner**: Fixed PATH/nvm sourcing; handles `sh -c` commands without double-wrapping
- **Native runner**: Added environment variables for non-interactive mode (CI=true, TERM=dumb)
- **Timeouts**: Increased OpenCode timeout to 30s (stats can be slow)

### Fixed
- WSL runner now correctly sources nvm for Node-based CLIs (gemini, etc.)
- Codex session parsing works via shell command instead of Node fs (WSL compatibility)

## [0.1.0] - 2026-01-05

### Added
- Initial Electron scaffold with tray icon
- Provider stubs for Codex, Gemini, OpenCode
- WSL and native command runners
- Scheduler with backoff and jitter
- Basic data model for quota snapshots
- Config loader from `config/settings.json`
