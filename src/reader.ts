import { existsSync, readFileSync } from "node:fs"
import { resolve } from "node:path"

const DEFAULT_LOG_PATH = resolve(".debug/logs.ndjson")

export interface LogEntry {
  ts: number
  tag: string
  msg: string
  data?: Record<string, unknown>
  loc?: string
}

export function readLogs(logPath = DEFAULT_LOG_PATH): LogEntry[] {
  if (!existsSync(logPath)) return []
  const content = readFileSync(logPath, "utf-8").trim()
  if (!content) return []

  const entries: LogEntry[] = []
  for (const line of content.split("\n")) {
    if (!line) continue
    try {
      entries.push(JSON.parse(line) as LogEntry)
    } catch {
      // skip malformed lines
    }
  }
  return entries
}

export function readLogsByTag(tag: string, logPath = DEFAULT_LOG_PATH): LogEntry[] {
  return readLogs(logPath).filter((e) => e.tag === tag)
}

export function formatLogs(entries: LogEntry[]): string {
  if (entries.length === 0) return "(no logs)"

  return entries
    .map((e) => {
      const time = new Date(e.ts).toISOString().slice(11, 23)
      const loc = e.loc ? ` (${e.loc})` : ""
      const data = e.data ? ` ${JSON.stringify(e.data)}` : ""
      return `[${time}] [${e.tag}] ${e.msg}${loc}${data}`
    })
    .join("\n")
}

/**
 * Group logs by tag and return a summary.
 */
export function summarizeLogs(logPath = DEFAULT_LOG_PATH): string {
  const entries = readLogs(logPath)
  if (entries.length === 0) return "(no logs)"

  const byTag = new Map<string, LogEntry[]>()
  for (const e of entries) {
    const list = byTag.get(e.tag) || []
    list.push(e)
    byTag.set(e.tag, list)
  }

  const lines: string[] = [`Total: ${entries.length} log entries\n`]
  for (const [tag, tagEntries] of byTag) {
    lines.push(`--- ${tag} (${tagEntries.length}) ---`)
    lines.push(formatLogs(tagEntries))
    lines.push("")
  }

  return lines.join("\n")
}
