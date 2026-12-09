// PreToolUse guards from ai/hub.json, so rules that a machine can check are checked instead of only written down:
//   "guards":    [{ "match": "<regex>", "reason": "..." }]  a shell command (Bash/PowerShell) matching it is stopped
//   "generated": [{ "glob": "<path glob>", "by": "<command>" }]  a hand edit (Edit/Write/...) to a matching file is stopped
// A stopped call gets the reason; the agent then does it the right way, or asks the owner to do it themselves.
import path from "node:path";
import { deny, findHub, globToRegex, readConfig, readInput, relPath } from "./lib.mjs";

const input = await readInput();
const ti = input.tool_input || {};
const cwd = input.cwd || process.cwd();

const cmd = typeof ti.command === "string" ? ti.command : "";
if (cmd) {
  const root = findHub(cwd);
  if (!root) process.exit(0);
  for (const g of readConfig(root).guards || []) {
    let re;
    try {
      re = new RegExp(g.match, "i");
    } catch {
      continue;
    }
    if (re.test(cmd)) {
      deny(`agent-hub guard (ai/hub.json): ${g.reason || `commands matching /${g.match}/ are not allowed here`} If the owner explicitly wants it anyway, ask them to run it themselves.`);
      process.exit(0);
    }
  }
  process.exit(0);
}

const file = ti.file_path || ti.notebook_path || ti.path;
if (!file) process.exit(0);
const abs = path.resolve(cwd, file);
const root = findHub(path.dirname(abs)) || findHub(cwd);
if (!root) process.exit(0);
const rel = relPath(root, abs);
if (rel.startsWith("../")) process.exit(0);
for (const g of readConfig(root).generated || []) {
  if (g?.glob && globToRegex(g.glob).test(rel)) {
    deny(`agent-hub: ${rel} is generated${g.by ? ` by \`${g.by}\`` : ""} (ai/hub.json "generated"). Change its source and re-run that, don't edit it by hand.`);
    process.exit(0);
  }
}
