# agent-hub

**English** | [简体中文](README.zh-CN.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![Node 18+](https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg)
![Claude Code plugin](https://img.shields.io/badge/Claude%20Code-plugin-blueviolet.svg)

Shared memory and coordination for several AI coding sessions working on one project at the same time.

When you run three or four agent sessions in parallel (one on the website, one on the back office, one on content), each has its own private memory. They overwrite each other's files, run builds into the same folder, forget what the owner decided yesterday, and retry ideas the owner already turned down. agent-hub gives them one place to look and a short routine to follow.

I built it over several weeks of running a small business's three repos with parallel Claude Code sessions, and each part was added after something went wrong without it.

## What you get

A folder of plain Markdown at the project root, readable by any tool:

| File | Purpose |
| --- | --- |
| `AGENTS.md` | The routine: what to read at the start, how to claim work, git rules for a shared working tree, what to write at the end |
| `ai/STATUS.md` | Claims (who is changing which paths right now), next up, to do, waiting on the owner, done |
| `ai/CHANGES.md` | One entry per finished task: what, why, where, affects, Adapt (what other areas must do) and Ruled out (what was tried or rejected, so nobody retries it) |
| `ai/RULES.md` | The owner's standing decisions, dated, with reasons, and a Must follow block for rules that hold even when someone asks to break them |
| `ai/MAP.md` | Repos, folders, areas, shared files, generated files, commands, URLs |
| `ai/INDEX.md` | Which docs to read for which area, with rough sizes |
| `ai/NOTES.md` | Watch-outs tied to paths (`## web/src/Header/**`) |
| `ai/locks/` | Build locks, so two sessions never write the same build folder |
| `ai/hub.json` | Settings for the plugin: locks, guards, generated files, budgets |

For Claude Code there is also a plugin that runs the routine for you:

- Every new or compacted session is told the hub exists and shown the must-follow rules and the open claims. It is also told when `ai/CHANGES.md` or the Done list in `ai/STATUS.md` has grown past its budget.
- Just before the agent edits a file, it sees the notes in `ai/NOTES.md` whose path matches that file, once per session.
- Commands listed under `"locks"` in `ai/hub.json` take their lock before they run and release it after. If another session holds the lock, the command is stopped and the agent is told who holds it and since when.
- Shell commands that match a `"guards"` entry are stopped with the reason. The template ships guards for the git commands that take or destroy other sessions' uncommitted work in a shared checkout (`git add -A`, `git stash`, `git reset --hard`, force push and a few more). Files listed under `"generated"` can't be edited by hand; the agent is told which command writes them.
- The plugin counts which docs and skills sessions actually open. `/agent-hub:audit` shows each file's size and use against the budgets, archives old CHANGES entries, and proposes checks that could replace written rules and lines that could go. It deletes nothing without the owner's yes.
- Skills: `/agent-hub:init` sets up or upgrades a hub, `/agent-hub:start` and `/agent-hub:finish` run the start and end of a task, `/agent-hub:rule` writes the owner's correction into the shared rules in the same turn, and `/agent-hub:audit` is described above.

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

The hub is Markdown and the routine is in `AGENTS.md`, which Cursor, Codex, Gemini CLI and others read on their own. Without the plugin, agents still follow the routine by reading the files. You lose the automatic parts: the session-start reminder, path notes, locks and guards. `ai/locks/README.md` shows how to take a lock by hand.

## How it works

[docs/concepts.md](docs/concepts.md) covers the problem each part solves and the rules that made it work.

## Develop

```
node scripts/selftest.mjs      # runs every hook against a throwaway project
claude plugin validate .        # checks the manifests
```

## Privacy

Everything stays on your machine. The hooks read `ai/` files and write lock files, a small per-session list of shown notes, and counts of which docs and skills sessions open. The last two live in the plugin's data folder, never in the project. No network, no telemetry.

## Limitations

- Agents follow the routine because the files and hooks tell them to. A session that ignores its instructions can still skip it.
- Path notes match by path pattern, not by symbol.
- A lock is released when the command's tool call ends. A background command keeps its lock until the agent releases it, and a lock left behind by a crash is taken over once it is older than `staleLockMinutes` (30 by default).
- No hook enforces claims, because a session can't tell its own claim from another's. The routine and the session-start reminder carry them.
- Guards match command text. A command built in a way the pattern doesn't expect (an alias, a script that runs git) gets through.

## License

[MIT](LICENSE)
