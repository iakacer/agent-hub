# Changes: what changed, and how other areas adapt

Newest first. Every agent adds one entry per finished task, before reporting to the owner. Read from the top down to the last entry you already know (a new session: the newest 10).

Format (copy it, number up from the newest entry):

```
## C-0000 · YYYY-MM-DD · <agent> · <area>
What: one or two lines.
Why: the owner's request or the reason.
Where: repo@commit, main paths. Live: URL, or "local only".
Affects: other areas or files, or "none".
Adapt: what another agent must do or know, or "none".
Ruled out: what was tried or proposed and dropped, and why, so nobody tries it again, or "none".
```

`Ruled out:` matters most when the owner rejected an approach ("the owner said no to X because Y"), or when an approach was tried and didn't work ("cropping the photo didn't change the speed score"). Without it the next agent tries the same thing.

---

## C-0001 · {{DATE}} · setup · hub
What: shared hub created: `AGENTS.md` (the routine), `ai/` (STATUS, CHANGES, RULES, MAP, INDEX, NOTES, locks, hub.json).
Why: several agent sessions work on this project; this is their shared memory.
Where: local only.
Affects: every area.
Adapt: follow `AGENTS.md` at the start and end of every session.
Ruled out: none.
