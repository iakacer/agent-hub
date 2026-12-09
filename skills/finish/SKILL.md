---
name: finish
description: The end-of-task routine for a project with an agent-hub: writes the CHANGES entry (with Adapt and Ruled out), updates STATUS, MAP, RULES, NOTES and INDEX, releases locks and the claim. Use before reporting a finished task to the owner, or when the owner says /agent-hub:finish.
---

# Finish a task

Do this before you report to the owner. Keep every entry short: all agents read them, every session.

1. **Locks:** if you hold any in `ai/locks/` (a background command, or one taken by hand), release them: `rm ai/locks/<name>.lock`.
2. **`ai/CHANGES.md`:** one entry at the top, numbered up from the newest:
   ```
   ## C-NNNN · YYYY-MM-DD · <agent> · <area>
   What: one or two lines.
   Why: the owner's request or the reason.
   Where: repo@commit, main paths. Live: URL, or "local only".
   Affects: other areas or files, or "none".
   Adapt: what another agent must do or know, or "none".
   Ruled out: what was tried or proposed and dropped, and why, or "none".
   ```
   `Ruled out:` is required. Count: approaches the owner rejected (with their reason), fixes that didn't work, options you weighed and dropped. "none" only if there really were none.
3. **`ai/STATUS.md`:** remove your claim; add a Done line (`- [x] YYYY-MM-DD <agent> · <what> (C-NNNN)`); add TODOs you found (`[ ]`) and anything waiting on the owner (`[?]`), such as a push or a decision.
4. **`ai/MAP.md`:** if you added or moved a folder, route, script, repo, URL, shared or generated file.
5. **`ai/RULES.md`:** any rule or decision the owner gave during the task that isn't there yet (dated, with their reason). Mark `[MUST]` only if the owner said so.
6. **`ai/NOTES.md`:** a watch-out under the path it belongs to, for anything that would trip the next agent working there (a trap, an opt-in, a rejected approach tied to that code).
7. **`ai/INDEX.md`:** a row for any new doc.
8. **A mistake that happened twice** (yours or one a Ruled out line already named): propose a check for it (a guard, lint or test) rather than another line of prose.

Then report to the owner in their language: what now works (concrete), what was skipped or failed (with the output), what waits on them, and one next step.
