/**
 * Debug log client for browser/renderer environments.
 *
 * Usage (import):
 *   import { debugLog } from "./src/client"
 *   debugLog("my-tag", "something happened", { key: value })
 *
 * Usage (inline, no import needed):
 *   fetch('http://127.0.0.1:7799/log',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tag:'my-tag',msg:'something happened',data:{key:value},ts:Date.now()})}).catch(()=>{});
 */

const DEFAULT_ENDPOINT = "http://127.0.0.1:7799/log"

export function createDebugLog(endpoint = DEFAULT_ENDPOINT) {
  return function debugLog(
    tag: string,
    msg: string,
    data?: Record<string, unknown>,
  ) {
    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tag, msg, data, ts: Date.now() }),
    }).catch(() => {})
  }
}

export const debugLog = createDebugLog()

/**
 * Generate a copy-pasteable one-liner for inline instrumentation.
 * The agent can paste this directly into source code without needing an import.
 *
 * @param tag - Category label (e.g. "store", "fetch", "effect")
 * @param msg - Description (e.g. "state updated", "data loaded")
 * @param dataExpr - JS expression string for data object (e.g. "{ userId, count: items.length }")
 */
export function debugSnippet(
  tag: string,
  msg: string,
  dataExpr = "{}",
): string {
  return `fetch('${DEFAULT_ENDPOINT}',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tag:'${tag}',msg:'${msg}',data:${dataExpr},ts:Date.now()})}).catch(()=>{});`
}
