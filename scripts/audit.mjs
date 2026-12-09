// What the agent-facing text in a hub project costs and whether it is used. Read-only unless --archive.
//   node scripts/audit.mjs [project root] [--archive]
// Prints: every instruction file (size, rough tokens, sessions that opened it), budgets, path notes that match no
// file, guards and generated files configured. --archive moves CHANGES entries past the budget into
// ai/archive/CHANGES-YYYY-MM.md (newest first) and touches nothing else.
import fs from "node:fs";
import path from "node:path";
import { budgets, countDone, countEntries, findHub, globToRegex, parseNotes, readConfig, readHubFile, readUsage, relPath } from "../hooks/lib.mjs";

const args = process.argv.slice(2);
const archive = args.includes("--archive");
const root = findHub(args.find((a) => !a.startsWith("--")) || process.cwd());
if (!root) {
  console.error("No ai/hub.json at or above this folder.");
  process.exit(1);
}
const cfg = readConfig(root), b = budgets(cfg), usage = readUsage(root);
const SKIP = new Set(["node_modules", "dist", "build", "out", "coverage", ...(cfg.auditSkip || [])]);

// Every file under the root, as relative paths (skips dot folders and the SKIP names)
function walk(dir, out = []) {
  let ents = [];
  try {
    ents = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of ents) {
    if (e.name.startsWith(".") && e.name !== ".claude") continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (!SKIP.has(e.name)) walk(p, out);
    } else out.push(relPath(root, p));
  }
  return out;
}
const files = walk(root);

// Agent-facing text: instruction files anywhere, the hub, docs INDEX points at, project skills
const index = readHubFile(root, "INDEX.md");
const indexed = new Set([...index.matchAll(/`([^`\s]+\.(?:md|mdx|txt))`/g)].map((m) => m[1].replace(/^\.\//, "")));
const isAgentText = (f) =>
  /(^|\/)(AGENTS|CLAUDE|GEMINI)\.md$/i.test(f) ||
  (/^ai\/[^/]+\.md$/.test(f)) ||
  /(^|\/)\.claude\/skills\/[^/]+\/SKILL\.md$/.test(f) ||
  /(^|\/)\.cursor\/rules\//.test(f) ||
  indexed.has(f);
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
const rows = files.filter(isAgentText).map((f) => {
  const bytes = fs.statSync(path.join(root, f)).size;
  const u = usage.items[f];
  return { f, bytes, opened: u ? u.sessions : 0, last: u?.last || "" };
}).sort((a, b2) => b2.bytes - a.bytes);

const total = rows.reduce((s, r) => s + r.bytes, 0);
console.log(`agent-hub audit: ${root}`);
console.log(`Usage counted since ${usage.since || "(no data yet)"} over ${usage.sessions} new sessions (hooks/usage.mjs).\n`);
console.log(`Agent-facing text: ${rows.length} files, ${kb(total)}, about ${Math.round(total / 4 / 1000)}k tokens if all read.`);
console.log("size      ~tokens  sessions  last opened  file");
for (const r of rows) console.log(`${kb(r.bytes).padStart(8)}  ${String(Math.round(r.bytes / 4)).padStart(7)}  ${String(r.opened).padStart(8)}  ${(r.last || "never").padEnd(11)}  ${r.f}`);

const skills = Object.entries(usage.items).filter(([k]) => k.startsWith("skill:"));
if (skills.length) console.log(`\nSkills used (sessions): ${skills.map(([k, v]) => `${k.slice(6)} ${v.sessions}`).join(", ")}`);
const projectSkills = files.filter((f) => /\.claude\/skills\/[^/]+\/SKILL\.md$/.test(f)).map((f) => f.split("/").slice(-2, -1)[0]);
const unusedSkills = projectSkills.filter((s) => !usage.items[`skill:${s}`]);
if (usage.sessions && unusedSkills.length) console.log(`Project skills never used since ${usage.since}: ${unusedSkills.join(", ")}`);

console.log("\nBudgets (ai/hub.json \"budgets\"):");
const changes = readHubFile(root, "CHANGES.md"), status = readHubFile(root, "STATUS.md");
const entries = countEntries(changes), done = countDone(status);
console.log(`  CHANGES entries ${entries} / ${b.changesEntries}${entries > b.changesEntries ? "  OVER: --archive moves the rest to ai/archive/" : ""}`);
console.log(`  STATUS done lines ${done} / ${b.statusDone}${done > b.statusDone ? "  OVER: move old Done lines to ai/archive/ by hand" : ""}`);

const dead = parseNotes(readHubFile(root, "NOTES.md")).flatMap((s) => s.patterns.filter((p, i) => !files.some((f) => s.regexes[i].test(f))).map((p) => `${p} (under "## ${s.heading}")`));
console.log(`\nPath notes whose pattern matches no file: ${dead.length ? `\n  ${dead.join("\n  ")}` : "none"}`);
const guards = cfg.guards || [], generated = cfg.generated || [];
console.log(`\nEnforced by the plugin: ${guards.length} command guards, ${generated.length} generated-file globs.`);
for (const g of generated) if (!files.some((f) => globToRegex(g.glob).test(f))) console.log(`  generated glob matches no file: ${g.glob}`);

if (archive && entries > b.changesEntries) {
  // Split CHANGES into head (up to and including the first "---" line after the format block) and entries
  const lines = changes.split(/\r?\n/);
  let fenced = false, starts = [];
  lines.forEach((l, i) => {
    if (/^\s*```/.test(l)) fenced = !fenced;
    else if (!fenced && /^##\s+C-\d+/.test(l)) starts.push(i);
  });
  const cut = starts[b.changesEntries];
  const keep = lines.slice(0, cut).join("\n").replace(/\s*$/, "\n");
  const moved = [];
  for (let k = b.changesEntries; k < starts.length; k++) moved.push(lines.slice(starts[k], starts[k + 1] ?? lines.length).join("\n").replace(/\s*$/, ""));
  const byMonth = new Map();
  for (const e of moved) {
    const month = (e.match(/\b(\d{4}-\d{2})-\d{2}\b/) || [, "undated"])[1];
    byMonth.set(month, [...(byMonth.get(month) || []), e]);
  }
  fs.mkdirSync(path.join(root, "ai", "archive"), { recursive: true });
  for (const [month, es] of byMonth) {
    const f = path.join(root, "ai", "archive", `CHANGES-${month}.md`);
    const head = `# Changes archived from ai/CHANGES.md, ${month}\n\nNewest first. Moved by /agent-hub:audit; search here for an old C- number.\n`;
    const old = fs.existsSync(f) ? fs.readFileSync(f, "utf8").replace(/^[\s\S]*?\n(?=## C-)/, "") : "";
    fs.writeFileSync(f, `${head}\n${es.join("\n\n")}\n${old ? `\n${old.replace(/\s*$/, "\n")}` : ""}`);
  }
  fs.writeFileSync(path.join(root, "ai", "CHANGES.md"), keep);
  console.log(`\nArchived ${moved.length} entries into ${[...byMonth.keys()].map((m) => `ai/archive/CHANGES-${m}.md`).join(", ")}; ai/CHANGES.md keeps ${b.changesEntries}.`);
}
