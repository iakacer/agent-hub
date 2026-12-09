---
name: audit
description: Audit the agent-facing text of a hub project (AGENTS.md, CLAUDE.md, ai/ files, docs, skills): what each costs, which sessions actually open it, what is over budget, which rules could be enforced by a check instead of prose. Proposes cuts and checks; archives old CHANGES; deletes nothing without the owner's yes. Use when the owner says /agent-hub:audit, when the session-start message says a file is over budget, or when the hub feels too long to read.
---

# Audit the hub's text

Every session pays for every line it reads, and a rule buried in a long file is easy to miss. The aim: text only for what a machine can't check, checks for everything else.

1. **Measure.** Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/audit.mjs" <project root>`. It lists every instruction file with its size and how many sessions opened it since usage counting began, the budgets, path notes that match no file, and the guards configured. Usage needs a week or two of sessions before "never opened" means much; say how long it has been counting.
2. **Archive.** If CHANGES is over budget, run the script again with `--archive`: older entries move to `ai/archive/CHANGES-YYYY-MM.md`, nothing is lost. Old STATUS Done lines can move to `ai/archive/` the same way, by hand. Moving is fine without asking; it is the hub's own rule.
3. **Classify the rules.** Go through `ai/RULES.md`, the root `AGENTS.md`/`CLAUDE.md`, repo instruction files and `ai/NOTES.md`. Put each rule in one of three groups:
   - **Restates code or config** (the code already says it, and the reason is obvious): propose deleting the line.
   - **A machine can check it:** propose the check, cheapest first:
     - a shell command never to run: a guard in `ai/hub.json` `"guards"` (`{ "match": "<regex>", "reason": "..." }`);
     - a file never edited by hand: `"generated"` (`{ "glob": "...", "by": "<command>" }`);
     - wording, banned words, values in code: a lint or test in that repo (the repo's own test runner, run by its check or CI);
     - a shape of data: a type or schema.
     Once the check exists, shrink the rule to one line ending `Enforced: <check>`, and keep its Why.
   - **A judgment call** (taste, when to ask, priorities, the owner's reasons): keep, in one or two lines.
   Never drop a Why, a date or a `Ruled out:` line: they are what a check can't carry.
4. **Unused text.** A doc no session opened in weeks: propose merging it, removing it from INDEX, or deleting it. A path note matching no file: propose deleting it (a wrong note is worse than none).
5. **Show the owner** in their language: the numbers (total size, the biggest files, what's never opened), the proposed checks, and the proposed cuts as a short list. **Delete or rewrite nothing until the owner says yes** (archiving in step 2 excepted). Then build the approved checks first, test that each one fires (and doesn't fire on a normal command), and only then cut the prose.
6. **Finish** with `/agent-hub:finish`; the CHANGES entry lists the checks added and the text removed, and `Ruled out:` the cuts the owner declined.

Not part of this: blinded A/B runs of whole tasks with and without the text. They need many replicate runs and a scorable task, and the hub's coordination value (claims, decisions, ruled-out ideas) doesn't show up in one task's score. Use the usage counts instead.
