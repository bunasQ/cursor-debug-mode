# debug-mode

A zero-dependency debug logging utility for AI coding agents. Gives agents a closed feedback loop: **instrument code -> user reproduces -> agent reads logs -> agent fixes**.

Instead of asking users to manually copy-paste console output, agents instrument code with one-liner `fetch()` calls that send structured logs to a local HTTP server. The server writes NDJSON to a file the agent can read directly.

## How It Works

```
 Browser / Node app                    Debug Server                  Agent
 ──────────────────                    ────────────                  ─────
 fetch('localhost:7799/log', {   -->   Appends to                   Reads
   tag, msg, data                      .debug/logs.ndjson    <--    .debug/logs.ndjson
 }).catch(()=>{})                      (NDJSON)                     and analyzes
```

1. Agent starts the debug server
2. Agent instruments code with inline `fetch()` log calls
3. User reproduces the bug
4. Agent reads `.debug/logs.ndjson` — structured runtime evidence
5. Agent fixes based on evidence, not guessing
6. User verifies, agent removes instrumentation

## Quick Start

```bash
# Start the server
bun src/server.ts &
# or
npx tsx src/server.ts &
```

```
Debug server listening on http://127.0.0.1:7799
Logs → .debug/logs.ndjson
```

### Add log points (no import needed)

Paste this one-liner anywhere in JS/TS code. It fails silently if the server isn't running:

```js
fetch('http://127.0.0.1:7799/log',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tag:'store',msg:'state updated',data:{userId,count:items.length},ts:Date.now()})}).catch(()=>{});
```

### Read logs

Each line in `.debug/logs.ndjson` is a JSON object:

```json
{"tag":"store","msg":"state updated","data":{"userId":"abc","count":0},"ts":1706900000000}
{"tag":"fetch","msg":"remote data loaded","data":{"items":3},"ts":1706900001000}
{"tag":"store","msg":"items populated","data":{"count":3},"ts":1706900001050}
```

### Manage logs

```bash
# Clear logs before a new run
curl -X DELETE http://127.0.0.1:7799/logs

# View logs in browser
open http://127.0.0.1:7799/logs

# Check server status
curl http://127.0.0.1:7799/health
```

## API

### Server Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/log` | Append a log entry (JSON body) |
| `GET` | `/logs` | Return all logs as JSON array |
| `DELETE` | `/logs` | Clear the log file |
| `GET` | `/health` | Server status: `{ok, entries, logPath}` |

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `7799` | Server port |
| `DEBUG_LOG_PATH` | `.debug/logs.ndjson` | Log file path |

### Log Entry Format

```typescript
{
  tag: string           // Category label (e.g. "store", "fetch", "effect")
  msg: string           // Human-readable message
  data?: object         // Arbitrary key-value data
  ts: number            // Unix timestamp in ms (auto-set by server if missing)
  loc?: string          // Source location (e.g. "app.ts:42")
}
```

## Files

### `src/server.ts`

Standalone HTTP server. Zero dependencies — uses only `node:http` and `node:fs`. Accepts POST requests with JSON bodies, appends each as a NDJSON line. Includes CORS headers for browser→localhost requests.

```bash
bun src/server.ts
# or
PORT=8888 DEBUG_LOG_PATH=/tmp/my-logs.ndjson bun src/server.ts
```

### `src/client.ts`

Browser-safe client with a `debugLog()` function and a `debugSnippet()` generator.

```typescript
import { debugLog } from "./src/client"

// Fire-and-forget, fails silently
debugLog("store", "state changed", { key: "value" })
```

Or generate inline snippets for code instrumentation:

```typescript
import { debugSnippet } from "./src/client"

// Returns a copy-pasteable one-liner string
const snippet = debugSnippet("store", "state changed", "{ count }")
```

### `src/reader.ts`

Node.js log parser for reading and analyzing NDJSON logs.

```typescript
import { readLogs, readLogsByTag, formatLogs, summarizeLogs } from "./src/reader"

// Read all logs
const logs = readLogs()

// Filter by tag
const storeLogs = readLogsByTag("store")

// Pretty-print
console.log(formatLogs(storeLogs))
// [14:30:00.123] [store] state updated {"userId":"abc"}
// [14:30:00.456] [store] items populated {"count":3}

// Group by tag with counts
console.log(summarizeLogs())
```

## Agent Instructions Template

Copy this into your `CLAUDE.md`, `.cursorrules`, or equivalent agent instructions file:

````markdown
## Debug Mode

When debugging runtime issues, use the structured debug logging system instead of asking the user to paste console output.

### Workflow
1. **Generate hypotheses** — list 3-5 possible causes
2. **Start server** — `bun <path-to>/src/server.ts &`
3. **Clear logs** — `curl -X DELETE http://127.0.0.1:7799/logs`
4. **Instrument code** — add 5-10 log points covering all hypotheses
5. **Ask user to reproduce** the bug
6. **Read logs** — read `.debug/logs.ndjson` (each line is JSON)
7. **Analyze** — evaluate each hypothesis: CONFIRMED / REJECTED / INCONCLUSIVE
8. **Fix** based on log evidence
9. **Verify** — clear logs, ask user to reproduce again
10. **Remove instrumentation** after confirmed fix

### Log Snippet (no import needed)
```js
fetch('http://127.0.0.1:7799/log',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tag:'TAG',msg:'MESSAGE',data:{},ts:Date.now()})}).catch(()=>{});
```

### Rules
- Never fix without log evidence — instrument first, then fix
- Tag logs by area (e.g. `"store"`, `"fetch"`, `"effect"`)
- Include relevant variable values in `data`
- Always remove debug logs after the fix is verified
- Never log secrets (tokens, passwords, API keys)
- Clear logs between runs
````

## Why Not Just console.log?

| | console.log | debug-mode |
|---|---|---|
| Agent can read output | No — needs user to paste | Yes — reads file directly |
| Structured | No — free text | Yes — JSON with tag/data |
| Filterable | No | Yes — filter by tag |
| Persistent | No — lost on reload | Yes — written to file |
| Hypothesis tracking | No | Yes — tag per hypothesis |
| Non-blocking | Yes | Yes — fire-and-forget fetch |
| Easy to remove | grep for console.log | grep for `127.0.0.1:7799` |

## Requirements

- Node.js >= 18 or Bun
- No npm dependencies
