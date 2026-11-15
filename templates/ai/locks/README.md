# Build locks

Some commands write a folder that other agents' commands also write (a build output, a cache, a deploy folder). Two at once corrupt it. A lock is a file in this folder: `ai/locks/<name>.lock`, one line: who, when, what.

## With the agent-hub plugin

List the commands in `ai/hub.json` under `locks`:

```json
{ "name": "web-build", "match": "npm run (build|check|preview)", "dir": "web" }
```

- `match` is a regular expression tested against the command.
- `dir` (optional) limits it to commands run in that folder (relative to the project root) or that mention it.

Before a matching command runs, the plugin takes the lock. If another session holds it and it is younger than `staleLockMinutes` (default 30), the command is stopped with who holds it and since when: wait, or work on something else. When the command finishes the plugin releases the lock. A command run in the background keeps its lock until you release it yourself.

## By hand (other tools, or a command the list doesn't cover)

Take it:

```bash
f=ai/locks/web-build.lock
if [ -f "$f" ] && [ $(( $(date +%s) - $(stat -c %Y "$f") )) -lt 1800 ]; then cat "$f"; echo "held, wait"; else echo "web-1 $(date -Iseconds) npm run build" > "$f"; fi
```

Release it as soon as the command finishes, also when it fails: `rm ai/locks/web-build.lock`.

A lock older than 30 minutes is stale. Delete it and say so in your CHANGES entry.

Never stop another agent's process to free a lock or a port.
