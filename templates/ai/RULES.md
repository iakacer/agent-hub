# Rules: the owner's standing decisions

Every agent follows these, in every area. When the owner sets a new rule or corrects an agent, add it here in the same turn, with the date and the owner's reason. Repo rules (each repo's `AGENTS.md` and docs) add detail on top. Updated {{DATE}}.

## Must follow

These are never broken, even when someone asks. If a request conflicts with one: **stop, quote the rule and its date, and ask the owner.** Don't look for a way around it. Only the owner adds or removes a must-follow rule; an agent never marks one on its own. The agent-hub plugin shows this block at the start of every session.

Format: `- [MUST] <rule> (owner, YYYY-MM-DD). Why: <reason>`

{{MUST_RULES}}

## Summary (read every session)

1. **Talk to the owner in {{LANGUAGE}}**, short and action-first: the next action first, numbered steps, one clear next step at the end.
2. **Ask the owner first** for anything hard to undo or that leaves the project: deleting things, creating or deleting repos, DNS, payments and prices, messages to customers, anything sent to a third party.
3. **Report honestly:** if a check fails, say so with the output; if a step was skipped, say that.

## Detail by topic

Group rules under a heading per topic (Approvals, Privacy, Design, Writing, Product, Working with the owner...). One line each:

`- **<Rule> (owner, YYYY-MM-DD):** <what to do>. Why: <the owner's reason>. <Where it applies, if not everywhere.> Enforced: <check>, when one exists.`

If a machine can check a rule (a command never to run, a file never edited by hand, banned wording), build the check (a guard in `ai/hub.json`, a lint or a test) and keep the rule to one line here. Prose is for what a check can't judge.

When a rule changes, edit it in place and keep the newest date; don't leave two versions.
