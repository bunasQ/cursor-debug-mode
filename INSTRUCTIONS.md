# Debug Mode - Agent Instructions

Copy the section below into your project's `CLAUDE.md`, `.cursorrules`, or equivalent agent instructions file. Adjust the `<path-to-debug-mode>` placeholder to match where this repo lives relative to your project.

---

## Debug Mode

When debugging runtime issues, use the structured debug logging system instead of asking the user to paste console output. This gives you a closed feedback loop: instrument -> reproduce -> read logs -> fix -> verify.

### Quick Start

```bash
# Start the debug server (run in background)
bun <path-to-debug-mode>/src/server.ts &

# Or with custom port/path
PORT=8888 DEBUG_LOG_PATH=.debug/my-logs.ndjson bun <path-to-debug-mode>/src/server.ts &
```

### Instrumenting Code

Paste this one-liner wherever you need a log point. No imports needed, fails silently if server is down:

```js
fetch('http://127.0.0.1:7799/log',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tag:'TAG',msg:'MESSAGE',data:{},ts:Date.now()})}).catch(()=>{});
```

Replace:
- `TAG` - category label (e.g. `"store"`, `"fetch"`, `"effect"`)
- `MESSAGE` - what happened (e.g. `"state changed"`, `"data loaded"`)
- `data:{}` - relevant variables (e.g. `data:{id, count: items.length}`)

### Workflow

1. **Generate hypotheses** - List 3-5 possible causes for the bug
2. **Start the debug server** - `bun <path-to-debug-mode>/src/server.ts &`
3. **Clear previous logs** - `curl -X DELETE http://127.0.0.1:7799/logs`
4. **Instrument code** - Add 5-10 log points covering all hypotheses
5. **Ask user to reproduce** the bug
6. **Read logs** - Read the file `.debug/logs.ndjson` (each line is a JSON object)
7. **Analyze** - Evaluate each hypothesis as CONFIRMED / REJECTED / INCONCLUSIVE
8. **Fix** based on log evidence (not guessing)
9. **Clear logs** and ask user to verify the fix
10. **Remove all debug instrumentation** after confirmed fix

### Managing Logs

```bash
# Clear logs before a new run
curl -X DELETE http://127.0.0.1:7799/logs

# View logs in browser
open http://127.0.0.1:7799/logs

# Check server status
curl http://127.0.0.1:7799/health
```

To read logs programmatically, read `.debug/logs.ndjson` - each line is:
```json
{"ts":1706900000000,"tag":"store","msg":"state changed","data":{"id":"abc","count":0}}
```

### Rules

- **Never fix without log evidence** - instrument first, then fix
- **Tag logs by area** (e.g. `"store"`, `"fetch"`, `"effect"`, `"render"`)
- **Include variable values** in the `data` field
- **Keep instrumentation minimal** - 5-10 strategic log points per debugging session
- **Always remove debug logs** after the fix is verified
- **Never log secrets** (tokens, passwords, API keys)
- **Clear logs between runs** to avoid mixing data from different reproductions
