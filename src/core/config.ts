import fs from "fs";
import path from "path";
import { defaultSettings, Settings } from "../config/defaults";

const CONFIG_PATH = path.resolve(process.cwd(), "config", "settings.json");

export function loadSettings(): Settings {
  try {
    const raw = fs.readFileSync(CONFIG_PATH, "utf8");
    const parsed = JSON.parse(raw) as Settings;
    return { ...defaultSettings, ...parsed, providers: { ...defaultSettings.providers, ...parsed.providers } };
  } catch {
    return defaultSettings;
  }
}

export function getConfigPath(): string {
  return CONFIG_PATH;
}