# How agent-hub works, and why

Each part exists because something went wrong without it. This is the reasoning, so you can adapt the system instead of copying it blindly.

## The problem

Parallel agent sessions don't share memory. Each starts from the instruction files and whatever it reads. Without a shared place:

- two sessions edit the same file, and one undoes the other;
- two builds write the same output folder and corrupt it;
- a session undoes a decision the owner made in another session yesterday;
- the owner corrects one session, and the next session makes the same mistake;
- an approach the owner rejected gets proposed again a week later;
- a change in one area (a renamed API field) breaks another area that never heard about it.

## The principles

1. **One shared memory, outside any one session.** `ai/` is it. A session's private memory is fine for how to work with the owner, but anything another session needs goes in `ai/`. If it's only in your memory, it doesn't exist for anyone else.
2. **Read little, at the right time.** Agents pay for every token they read. The hub is split so a session reads the small, always-relevant files (STATUS, the newest CHANGES, the Must follow block) and only its own area's docs (INDEX tells it which). Path notes go one step further: they arrive just before the edit they're about.
3. **Write as you go, in the same turn.** A rule written "later" is lost when the session ends or is compacted. The routine makes the CHANGES entry part of finishing a task, and `/agent-hub:rule` makes recording a correction part of the reply to it.
4. **Plain files, plain formats.** Markdown with fixed line formats (`- [~] name · task · paths: ... · since ...`). Any tool can read it, a person can edit it, and a hook can parse it.
5. **Check before prose.** A rule a machine can check (a command never to run, a file never edited by hand, banned wording) is a check, not a paragraph: a guard in `ai/hub.json`, a lint or a test. Agents skip and forget text; a check stops the mistake even in a session that never read the rule. Prose is for judgment: taste, priorities, when to ask, and the owner's reasons.
6. **Measure what is read.** The plugin counts which docs and skills sessions actually open. Text nobody opens is cut or merged; files every session reads stay inside a budget.
7. **Ask before anything hard to undo.** The defaults in RULES put deleting, repos, DNS, payments and messages to customers behind the owner's yes.

## The parts

### Claims (`ai/STATUS.md`)

Before changing anything, a session writes one line: its name, the task, the paths, the time. Another session that wants those paths sees the claim and asks the owner instead of colliding. Claims are removed at the end of the task. Session names are `<area>-<number>`, so the owner can tell at a glance who is doing what.

### The change log (`ai/CHANGES.md`)

One entry per finished task, newest first. A new session reads down to the last entry it knows (or the newest 10). Two lines do most of the work:

- **Adapt:** what other areas must do because of this change ("the brief API now returns `photos` as an array; the back office reads it at ..."). This is how a change in one area reaches the others.
- **Ruled out:** what was tried or proposed and dropped, and why. Without it, the next session repeats the experiment or proposes the idea the owner already rejected. Example from the project this came from: an agent replaced a template's hero layout to fix a photo overlay; the owner said the client chose the template for its look and the fix had to stay inside it. That line stops every later session from swapping layouts.

### Rules (`ai/RULES.md`)

The owner's standing decisions, each with a date and the reason. The reason matters: it lets an agent handle a case the rule didn't name. Rules change in place (newest date wins), so there is never a stale second version.

The **Must follow** block holds the few rules that are never broken, even when someone asks: an agent stops, quotes the rule and its date, and asks the owner. Only the owner adds or removes one, and the plugin shows them at the start of every session, so they're never more than a screen away.

### Path notes (`ai/NOTES.md`)

Rules about specific code ("this option is opt-in per site, keep the demo unchanged") are easy to miss in a long rules file. A note under `## <path glob>` reaches the agent at the moment it edits a matching file. Keep notes to one or two lines, and delete them when they stop being true: a wrong note is worse than none.

### Locks (`ai/locks/`)

Some commands write a shared folder (build output, caches, a deploy folder). A lock is a file holding who took it and when. The plugin takes and releases locks for the commands in `ai/hub.json`; a held lock stops another session's command with a message saying who holds it. Locks go stale after 30 minutes, so a crashed session can't block everyone. And a rule that goes with it: never stop a process you didn't start, even to free a lock or a port.

### Git in a shared working tree

Several sessions often share one checkout. Commands that act on the whole tree (`git add -A`, `git stash`, `git checkout -- .`, `git reset --hard`) take or destroy other sessions' uncommitted work. The routine stages by path, pulls with `--rebase --autostash`, and never force-pushes.

### Guards and generated files (`ai/hub.json`)

`"guards"` are regular expressions for shell commands that must never run in this project; the plugin stops a matching command and gives the reason. The template ships the shared-tree git rules as guards (`git add -A`, `git stash`, `git reset --hard`, restoring or cleaning the whole tree, force push). They match a git call in command position only, so a commit message that mentions one isn't stopped. `"generated"` lists files written by scripts; a hand edit to one is stopped with the script's name.

### Usage and budgets

The plugin counts, outside the project, how many sessions opened each Markdown file and used each skill. `"budgets"` caps the files every session reads (CHANGES entries, STATUS Done lines); the session start says when one is over. `/agent-hub:audit` shows sizes, use and budgets, archives old CHANGES entries, and walks the rules to propose checks and cuts. It deletes nothing without the owner.

Ruled out: blinded A/B runs of whole tasks with and without the text. They need many replicate runs and a scorable task, and the hub's coordination value (claims, decisions, ruled-out ideas) doesn't show in one task's score. Usage counts answer the cheaper question: is this text read at all.

### Map and index

`ai/MAP.md` answers "where is X and who owns it": repos, folders, areas, shared files (claim before editing), generated files (re-run the script, never hand-edit), commands, URLs. `ai/INDEX.md` answers "what should I read for this task", with sizes so the agent can judge the cost.

## Adapting it

- Keep `AGENTS.md` to about a page. Detail belongs in `ai/` docs linked from INDEX.
- Trim `ai/CHANGES.md` when it gets long: `/agent-hub:audit` moves entries past the budget to `ai/archive/CHANGES-YYYY-MM.md`. Agents read only the top.
- Keep Done in STATUS to the last 20.
- If an area grows its own conventions, give it a doc and list it in INDEX rather than growing RULES.
