// Runs every hook against a throwaway project and checks what it prints. `node scripts/selftest.mjs`; exits 1 on a failure.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const hooks = path.join(here, "..", "hooks");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "agent-hub-test-"));
const data = fs.mkdtempSync(path.join(os.tmpdir(), "agent-hub-data-"));
const proj = path.join(tmp, "proj");
const ai = path.join(proj, "ai");
fs.mkdirSync(path.join(proj, "web", "src", "Header"), { recursive: true });
fs.mkdirSync(ai, { recursive: true });
fs.writeFileSync(path.join(ai, "hub.json"), JSON.stringify({ version: 1, project: "Test", staleLockMinutes: 30, locks: [{ name: "web-build", match: "npm run (build|check)", dir: "web" }] }));
fs.writeFileSync(path.join(ai, "RULES.md"), "# Rules\n## Must follow\n```\n- [MUST] example in a fence, ignored\n```\n- [MUST] Never send email to customers (owner, 2026-01-01). Why: the owner sends.\n");
fs.writeFileSync(path.join(ai, "STATUS.md"), "# Status\n## Claims\n- [~] web-1 · header · paths: web/src/Header/ · since 2026-01-01 10:00\n## To do\n- [~] not a claim\n");
fs.writeFileSync(path.join(ai, "NOTES.md"), "# Notes\n```\n## web/**\n- fenced example, ignored\n```\n## web/src/Header/**, web/src/Logo.tsx\n- 2026-01-02 · Logo size is opt-in (C-0002).\n## docs/\n- 2026-01-03 · Docs only.\n");

const run = (script, input, args = []) => {
  const r = spawnSync(process.execPath, [path.join(hooks, script), ...args], { input: JSON.stringify(input), encoding: "utf8", env: { ...process.env, CLAUDE_PLUGIN_DATA: data } });
  return { code: r.status, out: r.stdout ? JSON.parse(r.stdout) : null, err: r.stderr };
};
let failed = 0;
const check = (name, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `\n      ${detail}`}`);
  if (!ok) failed++;
};
const ctx = (r) => r.out?.hookSpecificOutput?.additionalContext || "";

// Session start
let r = run("session-start.mjs", { session_id: "s1", cwd: path.join(proj, "web") });
check("session start shows the must-follow rule", ctx(r).includes("[MUST] Never send email"), JSON.stringify(r));
check("session start ignores fenced examples", !ctx(r).includes("ignored"), ctx(r));
check("session start shows open claims only", ctx(r).includes("web-1 · header") && !ctx(r).includes("not a claim"), ctx(r));
r = run("session-start.mjs", { session_id: "s1", cwd: tmp });
check("no hub above: session start prints nothing", r.code === 0 && !r.out, JSON.stringify(r));

// Path notes
r = run("path-notes.mjs", { session_id: "s1", cwd: proj, tool_input: { file_path: path.join(proj, "web", "src", "Header", "Header.tsx") } });
check("edit under a noted path shows the note", ctx(r).includes("Logo size is opt-in"), JSON.stringify(r));
check("only the matching heading", !ctx(r).includes("Docs only") && !ctx(r).includes("fenced example"), ctx(r));
r = run("path-notes.mjs", { session_id: "s1", cwd: proj, tool_input: { file_path: "web/src/Logo.tsx" } });
check("same heading is shown once per session", !r.out, JSON.stringify(r));
r = run("path-notes.mjs", { session_id: "s2", cwd: proj, tool_input: { file_path: "web/src/Logo.tsx" } });
check("relative path and second pattern match (new session)", ctx(r).includes("Logo size is opt-in"), JSON.stringify(r));
r = run("path-notes.mjs", { session_id: "s2", cwd: proj, tool_input: { file_path: path.join(proj, "docs", "a", "b.md") } });
check("folder pattern ending in / matches deep files", ctx(r).includes("Docs only"), JSON.stringify(r));
r = run("path-notes.mjs", { session_id: "s2", cwd: proj, tool_input: { file_path: path.join(proj, "ai", "NOTES.md") } });
check("edits inside ai/ show nothing", !r.out, JSON.stringify(r));
run("session-start.mjs", { session_id: "s1", cwd: proj });
r = run("path-notes.mjs", { session_id: "s1", cwd: proj, tool_input: { file_path: "web/src/Logo.tsx" } });
check("after a new start or compact the note shows again", ctx(r).includes("Logo size is opt-in"), JSON.stringify(r));

// Locks
const lock = path.join(ai, "locks", "web-build.lock");
r = run("locks.mjs", { session_id: "a", cwd: path.join(proj, "web"), tool_input: { command: "npm run build" } }, ["pre"]);
check("matching command takes the lock", fs.existsSync(lock) && fs.readFileSync(lock, "utf8").startsWith("session:a "), JSON.stringify(r));
r = run("locks.mjs", { session_id: "b", cwd: proj, tool_input: { command: "cd web && npm run check" } }, ["pre"]);
check("another session is stopped while it is held", r.out?.hookSpecificOutput?.permissionDecision === "deny", JSON.stringify(r));
r = run("locks.mjs", { session_id: "b", cwd: proj, tool_input: { command: "npm run build" } }, ["pre"]);
check("command outside the lock's dir is not touched", !r.out, JSON.stringify(r));
r = run("locks.mjs", { session_id: "b", cwd: proj, tool_input: { command: 'cd "/x/my-web" && npm run build; cd webapp && npm run check' } }, ["pre"]);
check("a folder whose name only contains the dir is not touched", !r.out, JSON.stringify(r));
r = run("locks.mjs", { session_id: "b", cwd: proj, tool_input: { command: 'cd "D:\\proj\\web" && npm run build' } }, ["pre"]);
check("a Windows path to the dir counts", r.out?.hookSpecificOutput?.permissionDecision === "deny", JSON.stringify(r));
r = run("locks.mjs", { session_id: "b", cwd: path.join(proj, "web"), tool_input: { command: "npm run build" } }, ["post"]);
check("another session's post doesn't release it", fs.existsSync(lock), "lock gone");
r = run("locks.mjs", { session_id: "a", cwd: path.join(proj, "web"), tool_input: { command: "npm run build" } }, ["post"]);
check("the owner's post releases it", !fs.existsSync(lock), "lock still there");
run("locks.mjs", { session_id: "a", cwd: path.join(proj, "web"), tool_input: { command: "npm run build", run_in_background: true } }, ["pre"]);
r = run("locks.mjs", { session_id: "a", cwd: path.join(proj, "web"), tool_input: { command: "npm run build", run_in_background: true } }, ["post"]);
check("a background command keeps its lock and says how to release it", fs.existsSync(lock) && ctx(r).includes("rm ai/locks/web-build.lock"), JSON.stringify(r));
const old = new Date(Date.now() - 31 * 60_000);
fs.utimesSync(lock, old, old);
r = run("locks.mjs", { session_id: "c", cwd: path.join(proj, "web"), tool_input: { command: "npm run build" } }, ["pre"]);
check("a stale lock is taken over, with a note", fs.readFileSync(lock, "utf8").startsWith("session:c ") && ctx(r).includes("stale"), JSON.stringify(r));
r = run("locks.mjs", { session_id: "c", cwd: path.join(proj, "web"), tool_input: { command: "git status" } }, ["pre"]);
check("other commands are not touched", !r.out, JSON.stringify(r));

fs.rmSync(tmp, { recursive: true, force: true });
fs.rmSync(data, { recursive: true, force: true });
console.log(failed ? `\n${failed} failed` : "\nAll passed");
process.exit(failed ? 1 : 0);
