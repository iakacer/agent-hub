# Notes: watch-outs by path

Short notes tied to code paths: decisions, things that were tried and ruled out, traps. The agent-hub plugin shows the notes whose path matches a file just before an agent edits it (once per session per heading), so put them where the next agent will be working, not only in a long doc.

Format:

- A heading per path pattern: `## <glob>`, several patterns separated by commas. Paths are relative to the project root and use forward slashes. `*` matches within one folder, `**` across folders, `?` one character.
- One bullet per note: `- YYYY-MM-DD · <the note> (<change number or "owner">)`. Newest first. Keep each to one or two lines; link to a doc for detail.
- Edit or delete a note when it stops being true. A wrong note is worse than none.

Example:

```
## web/src/components/Header/**
- 2026-01-15 · The logo size option is opt-in per site; the default stays 36px so the demo doesn't change (C-0012).

## scripts/build-*.ts, package.json
- 2026-01-10 · Don't add a postinstall step: the CI image has no network after install (owner).
```

---
