#!/usr/bin/env node
import { createServer, type IncomingMessage, type ServerResponse } from "node:http"
import { appendFileSync, mkdirSync, existsSync, readFileSync, unlinkSync } from "node:fs"
import { dirname } from "node:path"
import { resolve } from "node:path"

const PORT = parseInt(process.env.PORT || "7799", 10)
const HOST = "127.0.0.1"
const LOG_PATH = resolve(process.env.DEBUG_LOG_PATH || ".debug/logs.ndjson")

mkdirSync(dirname(LOG_PATH), { recursive: true })

function corsHeaders(): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  }
}

function countLines(): number {
  if (!existsSync(LOG_PATH)) return 0
  const content = readFileSync(LOG_PATH, "utf-8").trim()
  if (!content) return 0
  return content.split("\n").length
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = ""
    req.on("data", (chunk: Buffer) => (body += chunk.toString()))
    req.on("end", () => resolve(body))
    req.on("error", reject)
  })
}

const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
  const headers = corsHeaders()

  // CORS preflight
  if (req.method === "OPTIONS") {
    res.writeHead(204, headers)
    res.end()
    return
  }

  const url = req.url || "/"

  // POST /log - append a log entry
  if (req.method === "POST" && url === "/log") {
    try {
      const body = await readBody(req)
      const entry = JSON.parse(body)
      if (!entry.ts) entry.ts = Date.now()
      appendFileSync(LOG_PATH, JSON.stringify(entry) + "\n")
      res.writeHead(200, { ...headers, "Content-Type": "application/json" })
      res.end(JSON.stringify({ ok: true }))
    } catch {
      res.writeHead(400, { ...headers, "Content-Type": "application/json" })
      res.end(JSON.stringify({ error: "Invalid JSON" }))
    }
    return
  }

  // DELETE /logs - clear log file
  if (req.method === "DELETE" && url === "/logs") {
    if (existsSync(LOG_PATH)) unlinkSync(LOG_PATH)
    res.writeHead(200, { ...headers, "Content-Type": "application/json" })
    res.end(JSON.stringify({ ok: true }))
    return
  }

  // GET /logs - return all logs as JSON array
  if (req.method === "GET" && url === "/logs") {
    const entries: unknown[] = []
    if (existsSync(LOG_PATH)) {
      const lines = readFileSync(LOG_PATH, "utf-8").trim().split("\n")
      for (const line of lines) {
        if (line) {
          try {
            entries.push(JSON.parse(line))
          } catch {
            // skip malformed lines
          }
        }
      }
    }
    res.writeHead(200, { ...headers, "Content-Type": "application/json" })
    res.end(JSON.stringify(entries, null, 2))
    return
  }

  // GET /health
  if (req.method === "GET" && (url === "/health" || url === "/")) {
    res.writeHead(200, { ...headers, "Content-Type": "application/json" })
    res.end(JSON.stringify({ ok: true, entries: countLines(), logPath: LOG_PATH }))
    return
  }

  res.writeHead(404, { ...headers, "Content-Type": "application/json" })
  res.end(JSON.stringify({ error: "Not found" }))
})

server.listen(PORT, HOST, () => {
  console.log(`Debug server listening on http://${HOST}:${PORT}`)
  console.log(`Logs → ${LOG_PATH}`)
  console.log()
  console.log("Endpoints:")
  console.log(`  POST   http://${HOST}:${PORT}/log     - send a log entry`)
  console.log(`  GET    http://${HOST}:${PORT}/logs    - view all logs`)
  console.log(`  DELETE http://${HOST}:${PORT}/logs    - clear logs`)
  console.log(`  GET    http://${HOST}:${PORT}/health  - server status`)
})
