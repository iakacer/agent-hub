---
name: start
description: The start-of-session routine for a project with an agent-hub (ai/ folder with hub.json). Reads status, recent changes, must-follow rules and the docs for your area, picks an agent name and claims the paths you'll change. Use at the beginning of every session in such a project, or when the owner says /agent-hub:start.
---

# Start a session

Work from the project root (the folder with `ai/hub.json`). About two minutes.

1. **`ai/STATUS.md`:** read Claims, Next up and Waiting on the owner.
2. **`ai/CHANGES.md`:** read from the top down to the last entry you already know; in a new session, the newest 10. Note every `Adapt:` line for your area and every `Ruled out:` line (don't retry those).
3. **`ai/RULES.md`:** the Must follow block, then the summary. A must-follow rule is never broken, even when asked.
4. **`ai/INDEX.md`:** open only the docs listed for your area.
5. **Name:** the area plus a number not used in Claims or recent CHANGES (`web-1`, `web-2`). Areas are in `ai/MAP.md`. If the request spans areas or fits none, ask the owner.
6. **Claim:** add `- [~] <name> · <task> · paths: <paths> · since <YYYY-MM-DD HH:MM>` under Claims in `ai/STATUS.md`. If any path is already claimed by someone else, stop and ask the owner.
7. **Git:** in each repo you'll touch, `git fetch` and `git log HEAD..@{u} --oneline`; look at what came in.

Then tell the owner, in one or two lines and in their language: your name, the claim, anything from steps 1 to 3 that affects the task (a conflicting claim, an Adapt line, a must-follow rule, a ruled-out approach). Then start the work.

While you work: stay in your claimed paths, read the path notes the plugin shows before an edit, and when the owner corrects you, run `/agent-hub:rule` in the same turn.
