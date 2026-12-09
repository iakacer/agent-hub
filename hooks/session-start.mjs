// SessionStart: reminds the session that this project has a hub, shows the must-follow rules and the open claims.
// Also forgets which path notes this session was shown, since a compacted context no longer holds them.
import { addContext, budgets, clearShown, clip, countDone, countEntries, findHub, parseClaims, parseMust, readConfig, readHubFile, readInput, readUsage, writeUsage } from "./lib.mjs";

const input = await readInput();
clearShown(input.session_id);
const root = findHub(input.cwd || process.env.CLAUDE_PROJECT_DIR || process.cwd());
if (!root) process.exit(0);

const cfg = readConfig(root);
// A new session (not a resume or compaction) counts towards the usage figures /agent-hub:audit shows
if (input.source === "startup" || input.source === "clear") {
  const u = readUsage(root);
  u.sessions++;
  writeUsage(root, u);
}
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
// Over budget: every session pays for the extra text, so say so (the fix is /agent-hub:audit, which archives)
const b = budgets(cfg), over = [];
const entries = countEntries(readHubFile(root, "CHANGES.md")), done = countDone(readHubFile(root, "STATUS.md"));
if (entries > b.changesEntries) over.push(`ai/CHANGES.md has ${entries} entries (budget ${b.changesEntries})`);
if (done > b.statusDone) over.push(`ai/STATUS.md has ${done} done lines (budget ${b.statusDone})`);
if (over.length) parts.push(`Over budget: ${over.join("; ")}. Read only the top as usual; tell the owner /agent-hub:audit can archive the rest.`);
addContext("SessionStart", clip(parts.join("\n\n"), 6000));
