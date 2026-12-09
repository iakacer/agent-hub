# agent-hub

**English** | [简体中文](README.zh-CN.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![Node 18+](https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg)
![Claude Code plugin](https://img.shields.io/badge/Claude%20Code-plugin-blueviolet.svg)

Shared memory and coordination for several AI coding sessions working on one project at the same time.

When you run three or four agent sessions in parallel (one on the website, one on the back office, one on content), each has its own private memory. They overwrite each other's files, run builds into the same folder, forget what the owner decided yesterday, and retry ideas the owner already turned down. agent-hub gives them one place to look and a short routine to follow.

It came out of running a small business's three repos with parallel Claude Code sessions for several weeks. Everything in it fixed a real failure.

## What you get

A folder of plain Markdown at the project root, readable by any tool:

| File | Purpose |
| --- | --- |
| `AGENTS.md` | The routine: what to read at the start, how to claim work, git rules for a shared working tree, what to write at the end |
| `ai/STATUS.md` | Claims (who is changing which paths right now), next up, to do, waiting on the owner, done |
| `ai/CHANGES.md` | One entry per finished task: what, why, where, affects, **Adapt** (what other areas must do) and **Ruled out** (what was tried or rejected, so nobody retries it) |
| `ai/RULES.md` | The owner's standing decisions, dated, with reasons. A **Must follow** block for rules never broken, even when asked |
| `ai/MAP.md` | Repos, folders, areas, shared files, generated files, commands, URLs |
| `ai/INDEX.md` | Which docs to read for which area, with rough sizes |
| `ai/NOTES.md` | Watch-outs tied to paths (`## web/src/Header/**`) |
| `ai/locks/` | Build locks, so two sessions never write the same build folder |
| `ai/hub.json` | Settings for the plugin: which commands take which lock |

And, for Claude Code, a plugin that does the routine for you:

- **Session start:** every new or compacted session is told the hub exists, shown the must-follow rules and the open claims.
- **Before an edit:** the notes in `ai/NOTES.md` whose path matches the file appear just before the agent changes it, once per session.
- **Locks:** commands listed in `ai/hub.json` take their lock before they run and release it after. If another session holds it, the command is stopped with who holds it and since when.
- **Skills:** `/agent-hub:init` (set up or upgrade a hub), `/agent-hub:start`, `/agent-hub:finish`, `/agent-hub:rule` (record the owner's correction in the shared rules, in the same turn), `/agent-hub:audit` (sizes, use and budgets of the agent-facing text; proposes checks and cuts).

## Install

In Claude Code:

```
/plugin marketplace add iakacer/agent-hub
/plugin install agent-hub@agent-hub
```

Or from a local clone: `/plugin marketplace add /path/to/agent-hub`.

Then in a project: `/agent-hub:init`. It proposes names, areas and rules from what it sees, asks you once, and writes the files. It never overwrites an existing file; on a project that already has an `ai/` folder it upgrades it in place.

The hooks only act in a project that has `ai/hub.json`. Everywhere else they exit at once and change nothing.

Requires Node 18 or newer (the hooks are plain Node scripts with no dependencies).

## Other tools

The hub is Markdown and the routine is in `AGENTS.md`, which Cursor, Codex, Gemini CLI and others read on their own. Without the plugin you lose the automatic parts (session-start reminder, path notes, automatic locks), not the system: agents follow the same routine by reading the files, and `ai/locks/README.md` shows how to take a lock by hand.

## How it works

See [docs/concepts.md](docs/concepts.md): the problems each part solves, and the rules that made it work.

## Develop

```
node scripts/selftest.mjs      # runs every hook against a throwaway project
claude plugin validate .        # checks the manifests
```

## Privacy

Everything stays in your project folder. The hooks read `ai/` files and write lock files, a small per-session list of shown notes and counts of which docs and skills sessions open (the last two in the plugin's data folder, never in the project). No network, no telemetry.

## Limitations

- Agents follow the routine because the files and hooks tell them to. A session that ignores its instructions can still skip it.
- Path notes match by path pattern, not by symbol.
- A lock is released when the command's tool call ends. A background command keeps its lock until the agent releases it, and a lock left behind by a crash is taken over once it is older than `staleLockMinutes` (30 by default).
- Claims are not enforced by a hook: a session can't tell its own claim from another's. The routine and the session-start reminder carry them.

## Checks over prose

Rules a machine can check are checked: `ai/hub.json` `"guards"` stop shell commands that must never run (the template ships the shared-tree git rules), and `"generated"` stops hand edits to files written by scripts. The plugin also counts which docs and skills sessions actually open, and `"budgets"` keep the files every session reads small. `/agent-hub:audit` shows the sizes, use and budgets, archives old CHANGES entries and proposes checks and cuts; it deletes nothing without the owner.

## License

[MIT](LICENSE)
