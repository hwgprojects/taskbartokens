import { ProviderPoller } from "./types";
import { pollCodex } from "./codex";
import { pollGemini } from "./gemini";
import { pollOpenCode } from "./opencode";

export const providers: ProviderPoller[] = [
  { id: "codex", poll: pollCodex },
  { id: "gemini", poll: pollGemini },
  { id: "opencode", poll: pollOpenCode }
];