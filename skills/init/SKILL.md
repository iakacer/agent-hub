---
name: init
description: Set up the agent-hub shared memory in a project (AGENTS.md, CLAUDE.md, ai/ with STATUS, CHANGES, RULES, MAP, INDEX, NOTES, locks, hub.json), or upgrade an existing ai/ hub to the current format without losing anything. Use when the owner says /agent-hub:init, "set up the hub", "add agent-hub to this project", or starts a project several agent sessions will work on.
---

# Set up or upgrade the hub

The templates are in this plugin's `templates/` folder: two levels up from this skill's base directory (`<base>/../../templates`). Read each one before you write it.

## 1. Look before you write

- Find the project root: the folder the owner means, usually the working directory. If the project holds several repos, the root is the folder above them (the hub lives outside the repos).
- Check what exists: `AGENTS.md`, `CLAUDE.md`, `ai/` and each file in it.
- **Never overwrite an existing file.** If one exists, go to "Upgrade" for it.

## 2. Ask the owner, in one question round

Use what you can see first (folders, repos, `git remote -v`, package files, any README) to propose answers, then ask only what you can't infer. Keep it to one round:

1. Project name and a one-paragraph summary (what it is, who it's for).
2. The language to talk to the owner in.
3. Areas: the parts separate sessions will work on (for example `web`, `api`, `content`), each with its paths. Propose them from the folders.
4. Must-follow rules: offer these defaults and let the owner pick or add: "Ask before anything hard to undo or that leaves the project (deleting, repos, DNS, payments, messages to customers)", "Never ask for or print secrets", "Never invent facts in anything published". Only what the owner confirms becomes `[MUST]`.
5. Build commands that write shared folders (for locks), if any.

## 3. Write the files (new hub)

Copy each template, filling the placeholders:

| Template | Target | Placeholders |
| --- | --- | --- |
| `AGENTS.md` | `<root>/AGENTS.md` | `{{PROJECT}}` |
| `CLAUDE.md` | `<root>/CLAUDE.md` | none |
| `ai/STATUS.md`, `ai/CHANGES.md` | same paths | `{{DATE}}` (today, YYYY-MM-DD) |
| `ai/RULES.md` | same | `{{DATE}}`, `{{LANGUAGE}}`, `{{MUST_RULES}}` (one `- [MUST] ... (owner, date). Why: ...` line each, or "None yet.") |
| `ai/MAP.md` | same | `{{DATE}}`, `{{SUMMARY}}`, `{{HUB_GIT}}` ("not in git" unless the root is a repo), `{{FOLDERS}}` and `{{AREAS}}` (table rows) |
| `ai/INDEX.md` | same | `{{DATE}}`, `{{AREA_TABLES}}` (a `## Area \`name\`` heading and an empty `| File | Read when |` table per area) |
| `ai/NOTES.md`, `ai/locks/README.md` | same | none |
| `ai/hub.json` | same | `{{PROJECT}}`; fill `locks` from answer 5: `{ "name": "<area>-build", "match": "<regex>", "dir": "<folder>" }` |

If the root is a git repo, ask the owner whether `ai/locks/*.lock` should go in `.gitignore` (it should).

## 4. Upgrade an existing hub

For a project that already has `ai/` (an older hub, or one made by hand), keep every word that is there and add only what's missing:

- `ai/hub.json`: create it (the hooks stay off without it). On an existing one, add `"guards"` and `"budgets"` from the template if missing, and list the generated files from `ai/MAP.md` under `"generated"` (`{ "glob": "...", "by": "<command>" }`). Show the owner the guards; run `/agent-hub:audit` once afterwards. Copy existing lock names from `ai/locks/README.md` into `locks` only if you can write a safe `match` for each; otherwise leave `locks` empty and say so.
- `ai/NOTES.md`: create it from the template. Offer to move path-specific watch-outs from RULES or docs into it, but don't move anything without the owner's yes.
- `ai/CHANGES.md`: add the `Ruled out:` line to the format block at the top. Old entries stay as they are.
- `ai/RULES.md`: add the `## Must follow` block at the top with its instructions. Ask the owner which existing rules, if any, become `[MUST]`; mark none on your own.
- `AGENTS.md` or the root `CLAUDE.md`: add the lines that are new in the template (path notes, locks through the plugin, writing down corrections in the same turn, must-follow, `Ruled out:`, NOTES in the finish list). Show the owner the diff.
- `ai/INDEX.md`: add rows for `ai/NOTES.md` and anything else new.

## 5. Finish

1. Add a `C-` entry to `ai/CHANGES.md` (new hub: C-0001 is already there; upgrade: the next number).
2. Tell the owner in their language: which files were created or changed, which must-follow rules are active, which locks are set, and that new sessions will see the hub on their own (the plugin's session-start hook).
3. Next step for the owner: start a new session in the project, or run `/agent-hub:start` here.
