# TaskbarTokens Plan

## Goals
- Build a Windows taskbar/tray app inspired by CodexBar with a compact panel UI and CodexBar-like panel layout.
- Electron/Node core (option B) with small Windows-native helpers (option A influence).
- Phase 1 providers: Codex, Gemini, OpenCode ("Opencode" in request).
- Keep data collection local-first; web/cookie access is opt-in and clearly surfaced.
 - Default to WSL2 CLIs first; fall back to Windows-native CLI when WSL is unavailable.

## Non-goals (Phase 1)
- Full parity with all CodexBar providers.
- Full analytics dashboards or long-term storage.
- Auto-sign-in flows for providers that require browser login (we will prompt only).

## Provider Parity (CodexBar Reference)
Based on the user-provided CodexBar provider list:
- Codex
- Claude Code
- Cursor
- Gemini
- Antigravity
- Droid Factory
- Copilot
- z.ai

Plan note: Public CodexBar docs emphasize Codex + Claude Code; the rest should be verified against upstream sources. We will treat the above as the parity target list, with Codex/Gemini/OpenCode in Phase 1.

### Data Sources (macOS CodexBar patterns)
- Codex: local CLI status (PTY), optional web dashboard enrichment.
- Claude Code: CLI usage output, OAuth API, or browser cookies.
- Cursor: browser cookies + web endpoints.
- Gemini: CLI OAuth credentials + quota API.
- Antigravity: local language server probe.
- Droid Factory: browser cookies + WorkOS token flow.
- Copilot: GitHub device flow + usage API.
- z.ai: API token via keychain/env.

### Windows/WSL Equivalents (Phase 1)
#### Codex
- WSL2 first: `wsl.exe -e codex /status`.
- Windows fallback: `codex /status` via PTY runner.
- Optional web: reuse browser session cookies to enrich usage if needed.

#### Gemini
- WSL2 first: Gemini CLI with `/stats` command (latest CLI).
- Windows fallback: Gemini CLI OAuth credentials and `/stats`.

#### OpenCode (Opencode)
- WSL2 first: `wsl.exe -e opencode stats` (usage/cost).
- Windows fallback: `opencode stats` if installed.
- Optional: `opencode export` for richer history.
- If no quota endpoint exists, track recent session usage and mark totals as unknown.

## Data Model (Quota)
We normalize all providers into a single snapshot model.

- session window: rolling or fixed usage window
- weekly window: weekly usage
- credits remaining: numeric credits if present
- reset times: ISO8601 if known
- cost / token usage history: time series for last N points
- status flags: ok, stale, offline, error, rate_limited, auth_required

## Polling & Refresh Strategy
- Presets: manual, 1m, 2m, 5m, 15m.
- Default: 5m.
- Backoff on error: 1m -> 2m -> 5m -> 15m.
- Mark stale if lastUpdated exceeds 2x interval.
- Add jitter (+/-10%) per provider.
- Limit concurrency to avoid spikes (2-3 in parallel).

## UI/UX (Tray + Panel)
- Tray icon: dual-bar meter (top = session/credits, bottom = weekly).
- Error/stale overlay badge; dim when offline.
- Tooltip: per-provider one-line status and reset countdown.
- Panel: compact card list with bars, resets, and credits, matching CodexBar layout.
- Context menu: Refresh, Open Dashboard (per provider), Settings, Quit.

## Architecture
- Electron main process:
  - Poll scheduler
  - Provider adapters (CLI / web)
  - Tray icon + context menu
- Electron renderer:
  - Panel UI (small frameless window)
- Windows helpers (option A influence):
  - PowerShell scripts for cookie export (optional)
  - Windows Credential Manager integration for tokens
- WSL bridge:
  - Wrapper runner that calls `wsl.exe -e` and normalizes output

## Project Layout
- docs/plan.md (this file)
- README.md
- AGENTS.md
- src/app (tray + panel)
- src/core (scheduler, state)
- src/model (data model)
- src/providers (codex, gemini, opencode)
- src/runners (native + wsl)
- src/config (defaults)
- config/settings.json

## Implementation Steps
1. Scaffold Electron app + tray with static icon and tooltip.
2. Add core data model + config loader.
3. Add native + WSL runner.
4. Add provider stubs (Codex, Gemini, OpenCode) with parse placeholders.
5. Add scheduler with backoff + jitter.
6. Wire tray updates to provider snapshots.
7. Add small panel UI (frameless window) with provider cards.
8. Add Settings view (enable/disable providers; intervals).
9. Add startup option (auto-start) and tray-only behavior by default.
10. Add cookie export script (optional).
11. Hardening: error badges, auth_required flow, stale handling.

## Testing Notes
- Unit tests for parsers (CLI outputs -> model).
- Manual: verify tray icon updates, refresh command, WSL runner.

## Open Questions
- Confirm sample outputs for `codex /status`, `gemini /stats`, and `opencode stats`.
- Confirm whether a specific WSL distro should be used or just the default.
- Confirm auto-start preference (Registry Run vs Task Scheduler).
