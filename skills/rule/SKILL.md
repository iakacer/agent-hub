---
name: rule
description: Record the owner's correction or new standing rule in the shared hub in the same turn, so every other session follows it too: ai/RULES.md (dated, with the reason), a path note in ai/NOTES.md when it is about specific code, must-follow only when the owner says so. Use whenever the owner corrects the agent ("don't do X", "you should have...", "always...", "never..."), sets a decision, or says /agent-hub:rule.
---

# Record a rule or correction

A correction kept only in this session's memory is lost to every other session. Write it to the hub now, before you continue the work.

1. **Say it in one line, in the owner's terms.** What to do (or not do), not what went wrong. Keep the owner's reason: quote their words if they gave them. If the reason isn't clear, write what you understood and check it with the owner at the end of your reply.
2. **Check before prose.** If a machine could catch it, make it a check and keep the written rule to one line ending `Enforced: <check>`: a command never to run is a guard in `ai/hub.json` `"guards"` (`{ "match": "<regex>", "reason": "..." }`), a file never edited by hand goes under `"generated"`, wording or values in code are a lint or test in that repo. Test that the guard fires. Judgment calls (taste, when to ask, priorities) stay prose. If you can't build the check now, write the rule and add a `[ ]` TODO for the check.
3. **Decide the scope.**
   - Everywhere, or a topic (design, writing, approvals, privacy...): `ai/RULES.md`, under the matching topic heading (create the heading if it's missing). Format: `- **<Rule> (owner, YYYY-MM-DD):** <what to do>. Why: <reason>. <Where it applies, if not everywhere.>` If it changes an existing rule, edit that line in place with the new date; don't leave two versions.
   - Tied to specific code or a folder: also a note in `ai/NOTES.md` under `## <path glob>`: `- YYYY-MM-DD · <the note> (owner)`.
   - It overturns an approach you or another agent took: add it as `Ruled out:` in your CHANGES entry for this task.
4. **Must follow** only when the owner says it must never be broken ("never", "always, no exceptions", "不管怎样都不要") or confirms when you ask. Put it in the `## Must follow` block as `- [MUST] <rule> (owner, YYYY-MM-DD). Why: <reason>`. Never mark one on your own. If unsure, write it as a normal rule and ask in one line.
5. **Update the summary** at the top of RULES.md only if the rule is one every session must know before doing anything.
6. **Private memory (optional):** if it is about how to work with the owner personally (tone, format), it can also go in your own memory; the hub copy is the one other sessions see.
7. **Tell the owner** in one line, in their language: what you recorded and where. Then continue the work, following the rule.
