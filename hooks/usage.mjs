// PostToolUse on Read and Skill: counts, per project, how many sessions opened each Markdown file and used each skill.
// Kept outside the project (the plugin's data folder), never in git. /agent-hub:audit reads it to show which
// agent-facing text is actually used, so text that never earns its place can be cut.
import fs from "node:fs";
import path from "node:path";
import { findHub, readInput, readUsage, relPath, writeUsage } from "./lib.mjs";

const input = await readInput();
const ti = input.tool_input || {};
const cwd = input.cwd || process.cwd();
const session = String(input.session_id || "unknown");

let key = null, root = null;
if (input.tool_name === "Skill" && ti.skill) {
  root = findHub(cwd);
  key = `skill:${ti.skill}`;
} else if (ti.file_path && /\.(md|mdx|txt)$/i.test(ti.file_path)) {
  const abs = path.resolve(cwd, ti.file_path);
  root = findHub(path.dirname(abs)) || findHub(cwd);
  if (root) {
    const rel = relPath(root, abs);
    if (!rel.startsWith("../") && fs.existsSync(abs)) key = rel;
  }
}
if (!root || !key) process.exit(0);

const u = readUsage(root);
const e = (u.items[key] ||= { reads: 0, sessions: 0, last: "", lastSession: "" });
e.reads++;
if (e.lastSession !== session) {
  e.sessions++;
  e.lastSession = session;
}
e.last = new Date().toISOString().slice(0, 10);
writeUsage(root, u);
