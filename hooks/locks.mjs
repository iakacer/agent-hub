// Build locks for the commands listed in ai/hub.json "locks".
//   node locks.mjs pre   (PreToolUse on Bash/PowerShell): stops the command if another session holds a fresh lock, else takes it
//   node locks.mjs post  (PostToolUse): releases this session's lock, unless the command runs in the background
import fs from "node:fs";
import path from "node:path";
import { addContext, deny, findHub, readConfig, readInput, relPath } from "./lib.mjs";

const mode = process.argv[2];
const input = await readInput();
const cmd = String(input.tool_input?.command || "");
if (!cmd) process.exit(0);
const cwd = input.cwd || process.cwd();
const root = findHub(cwd);
if (!root) process.exit(0);

const cfg = readConfig(root);
const staleMs = (Number(cfg.staleLockMinutes) || 30) * 60_000;
const owner = `session:${input.session_id || "unknown"}`;
const background = input.tool_input?.run_in_background === true;
const here = relPath(root, cwd);

const matching = (cfg.locks || []).filter((l) => {
  if (!l?.name || !l?.match) return false;
  let re;
  try {
    re = new RegExp(l.match);
  } catch {
    return false;
  }
  if (!re.test(cmd)) return false;
  if (!l.dir) return true;
  const dir = String(l.dir).replace(/\\/g, "/").replace(/\/+$/, "");
  // The folder as a whole path part in the command ("cd web", "D:\proj\web\"), so "web" doesn't match "webapp" or
  // "my-web" and "site" doesn't match "sites"
  const part = dir.split("/").map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[\\\\/]");
  const named = new RegExp(`(^|[\\s"'=/\\\\])${part}(?=$|[\\s"'/\\\\;&|)])`).test(cmd);
  return here === dir || here.startsWith(`${dir}/`) || named;
});
if (!matching.length) process.exit(0);

const lockDir = path.join(root, "ai", "locks");
const fileOf = (name) => path.join(lockDir, `${String(name).replace(/[^\w.-]/g, "-")}.lock`);
const read = (f) => {
  try {
    return { text: fs.readFileSync(f, "utf8").trim(), age: Date.now() - fs.statSync(f).mtimeMs };
  } catch {
    return null;
  }
};

if (mode === "pre") {
  for (const l of matching) {
    const held = read(fileOf(l.name));
    if (held && held.age < staleMs && !held.text.startsWith(`${owner} `)) {
      const mins = Math.round(held.age / 60_000);
      deny(`Build lock "${l.name}" is held by another session: ${held.text} (taken ${mins} min ago; stale after ${staleMs / 60_000}). Wait for it or work on something else. Never stop the other session's process. If you are sure it is abandoned, delete ai/locks/${l.name}.lock and say so in your CHANGES entry.`);
      process.exit(0);
    }
  }
  fs.mkdirSync(lockDir, { recursive: true });
  const stale = [];
  for (const l of matching) {
    const f = fileOf(l.name);
    if (read(f) && !read(f).text.startsWith(`${owner} `)) stale.push(l.name);
    fs.writeFileSync(f, `${owner} ${new Date().toISOString()} ${cmd.replace(/\s+/g, " ").slice(0, 200)}\n`);
  }
  if (stale.length) addContext("PreToolUse", `agent-hub took over stale build lock(s): ${stale.join(", ")}. Mention it in your CHANGES entry.`);
} else if (mode === "post") {
  const kept = [];
  for (const l of matching) {
    const f = fileOf(l.name);
    const held = read(f);
    if (!held || !held.text.startsWith(`${owner} `)) continue;
    if (background) kept.push(l.name);
    else fs.rmSync(f, { force: true });
  }
  if (kept.length) addContext("PostToolUse", `Build lock(s) ${kept.join(", ")} stay held while the background command runs. When it finishes, release with: rm ${kept.map((n) => `ai/locks/${n}.lock`).join(" ")}`);
}
