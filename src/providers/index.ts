import { ProviderPoller } from "./types";
import { pollCodex } from "./codex";
import { pollGemini } from "./gemini";
import { pollOpenCode } from "./opencode";
import { pollCopilot } from "./copilot";

export const providers: ProviderPoller[] = [
  { id: "codex", poll: pollCodex },
  { id: "gemini", poll: pollGemini },
  { id: "opencode", poll: pollOpenCode },
  { id: "copilot", poll: pollCopilot }
];
