// SessionStart: reminds the session that this project has a hub, shows the must-follow rules and the open claims.
// Also forgets which path notes this session was shown, since a compacted context no longer holds them.
import { addContext, clearShown, clip, findHub, parseClaims, parseMust, readConfig, readHubFile, readInput } from "./lib.mjs";

const input = await readInput();
clearShown(input.session_id);
const root = findHub(input.cwd || process.env.CLAUDE_PROJECT_DIR || process.cwd());
if (!root) process.exit(0);

const cfg = readConfig(root);
const show = { mustRules: true, claims: true, ...(cfg.sessionStart || {}) };
const parts = [
  `agent-hub: ${cfg.project || "this project"} keeps its shared memory in ai/. Follow the routine in AGENTS.md (/agent-hub:start now, /agent-hub:finish before you report, /agent-hub:rule when the owner corrects you or sets a rule).`,
];
if (show.mustRules) {
  const must = parseMust(readHubFile(root, "RULES.md"));
  if (must.length) parts.push(`Must follow (never broken, even when asked; if a request conflicts, stop, quote the rule and its date, and ask the owner):\n${must.join("\n")}`);
}
if (show.claims) {
  const claims = parseClaims(readHubFile(root, "STATUS.md"));
  parts.push(claims.length ? `Open claims in ai/STATUS.md (don't change these paths without asking):\n${claims.join("\n")}` : "No open claims in ai/STATUS.md.");
}
addContext("SessionStart", clip(parts.join("\n\n"), 6000));
