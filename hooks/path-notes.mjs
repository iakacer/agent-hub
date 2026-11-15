// PreToolUse on Edit, Write, MultiEdit, NotebookEdit: shows the ai/NOTES.md notes whose path pattern matches the file,
// once per heading per session. Never blocks.
import path from "node:path";
import { addContext, clip, findHub, parseNotes, readHubFile, readInput, readShown, relPath, writeShown } from "./lib.mjs";

const input = await readInput();
const ti = input.tool_input || {};
const file = ti.file_path || ti.notebook_path || ti.path;
if (!file) process.exit(0);

const abs = path.resolve(input.cwd || process.cwd(), file);
const root = findHub(path.dirname(abs)) || findHub(input.cwd);
if (!root) process.exit(0);
const rel = relPath(root, abs);
if (rel.startsWith("../") || rel.startsWith("ai/")) process.exit(0);

const sections = parseNotes(readHubFile(root, "NOTES.md")).filter((s) => s.regexes.some((r) => r.test(rel)));
if (!sections.length) process.exit(0);
const shown = readShown(input.session_id);
const fresh = sections.filter((s) => !shown.has(s.heading));
if (!fresh.length) process.exit(0);
for (const s of fresh) shown.add(s.heading);
writeShown(input.session_id, shown);

const body = fresh.map((s) => `## ${s.heading}\n${s.notes.join("\n")}`).join("\n\n");
addContext("PreToolUse", clip(`Notes from ai/NOTES.md for ${rel} (read before you change it; if you go against one, say why in your CHANGES entry):\n\n${body}`, 4000));
