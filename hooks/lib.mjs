// Shared helpers for the agent-hub hooks. No dependencies: Node 18 or newer.
// Every hook is a no-op unless it finds a hub: a folder with ai/hub.json, at or above the path it starts from.
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export async function readInput() {
  let s = "";
  for await (const chunk of process.stdin) s += chunk;
  try {
    return JSON.parse(s || "{}");
  } catch {
    return {};
  }
}

// The project root that holds ai/hub.json, walking up from `start`; null when there is none.
export function findHub(start) {
  if (!start) return null;
  let dir = path.resolve(start);
  for (;;) {
    if (fs.existsSync(path.join(dir, "ai", "hub.json"))) return dir;
    const up = path.dirname(dir);
    if (up === dir) return null;
    dir = up;
  }
}

export function readConfig(root) {
  try {
    return JSON.parse(fs.readFileSync(path.join(root, "ai", "hub.json"), "utf8"));
  } catch {
    return {};
  }
}

export function readHubFile(root, name) {
  try {
    return fs.readFileSync(path.join(root, "ai", name), "utf8");
  } catch {
    return "";
  }
}

// Path relative to the root, with forward slashes ("../x" when outside it).
export const relPath = (root, p) => path.relative(root, path.resolve(root, p)).split(path.sep).join("/");

// A path glob as a regular expression: * within one folder, ** across folders, ? one character.
// A pattern ending in "/" means everything under that folder. Case-insensitive (Windows paths).
export function globToRegex(glob) {
  let g = glob.trim().replace(/^`|`$/g, "").replace(/^\.\//, "");
  if (g.endsWith("/")) g += "**";
  let re = "";
  for (let i = 0; i < g.length; i++) {
    const c = g[i];
    if (c === "*") {
      if (g[i + 1] === "*") {
        i++;
        if (g[i + 1] === "/") {
          i++;
          re += "(?:.*/)?";
        } else re += ".*";
      } else re += "[^/]*";
    } else if (c === "?") re += "[^/]";
    else re += c.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${re}$`, "i");
}

// Lines outside ``` fences, so examples in a file are never read as data.
function liveLines(text) {
  const out = [];
  let fenced = false;
  for (const line of text.split(/\r?\n/)) {
    if (/^\s*```/.test(line)) {
      fenced = !fenced;
      continue;
    }
    if (!fenced) out.push(line);
  }
  return out;
}

// ai/NOTES.md: "## <glob>, <glob>" headings, each followed by "- " bullets.
export function parseNotes(text) {
  const sections = [];
  let cur = null;
  for (const line of liveLines(text)) {
    const h = line.match(/^##\s+(.+?)\s*$/);
    if (h) {
      const patterns = h[1].split(",").map((p) => p.trim()).filter(Boolean);
      cur = { heading: h[1], patterns, regexes: patterns.map(globToRegex), notes: [] };
      sections.push(cur);
    } else if (cur && /^\s*-\s+\S/.test(line)) cur.notes.push(line.trim());
  }
  return sections.filter((s) => s.notes.length);
}

// "- [MUST] ..." lines anywhere in ai/RULES.md (outside fences).
export const parseMust = (text) => liveLines(text).filter((l) => /^\s*-\s*\[MUST\]/i.test(l)).map((l) => l.trim());

// "- [~] ..." lines under the "## Claims" heading of ai/STATUS.md.
export function parseClaims(text) {
  const out = [];
  let inClaims = false;
  for (const line of liveLines(text)) {
    if (/^##\s/.test(line)) inClaims = /^##\s+Claims/i.test(line);
    else if (inClaims && /^\s*-\s*\[~\]/.test(line)) out.push(line.trim());
  }
  return out;
}

// What this session has already been shown (path-note headings), so a note appears once per session.
const stateDir = () => process.env.CLAUDE_PLUGIN_DATA || path.join(os.tmpdir(), "agent-hub");
const stateFile = (session) => path.join(stateDir(), `shown-${String(session || "none").replace(/[^\w-]/g, "")}.json`);
export function readShown(session) {
  try {
    return new Set(JSON.parse(fs.readFileSync(stateFile(session), "utf8")));
  } catch {
    return new Set();
  }
}
export function writeShown(session, set) {
  try {
    fs.mkdirSync(stateDir(), { recursive: true });
    fs.writeFileSync(stateFile(session), JSON.stringify([...set]));
  } catch {}
}
export function clearShown(session) {
  try {
    fs.rmSync(stateFile(session), { force: true });
  } catch {}
}

// Context for Claude without blocking anything.
export function addContext(event, text) {
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: event, additionalContext: text } }));
}

export function deny(reason) {
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason } }));
}

export const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

// Usage counts per project (hooks/usage.mjs), in the plugin's data folder: { since, sessions, items: { key: {...} } }
const usageFile = (root) => path.join(stateDir(), `usage-${crypto.createHash("sha1").update(path.resolve(root).toLowerCase()).digest("hex").slice(0, 12)}.json`);
export function readUsage(root) {
  try {
    const u = JSON.parse(fs.readFileSync(usageFile(root), "utf8"));
    return { since: u.since, sessions: u.sessions || 0, items: u.items || {} };
  } catch {
    return { since: new Date().toISOString().slice(0, 10), sessions: 0, items: {} };
  }
}
export function writeUsage(root, u) {
  try {
    fs.mkdirSync(stateDir(), { recursive: true });
    const f = usageFile(root), tmp = `${f}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(u));
    fs.renameSync(tmp, f);
  } catch {}
}

// Size budgets (ai/hub.json "budgets"), so the files every session reads stay small
export const budgets = (cfg) => ({ changesEntries: 30, statusDone: 20, ...(cfg.budgets || {}) });
export const countEntries = (text) => liveLines(text).filter((l) => /^##\s+C-\d+/.test(l)).length;
export const countDone = (text) => liveLines(text).filter((l) => /^\s*-\s*\[x\]/i.test(l)).length;
