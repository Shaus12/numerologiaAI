// supabase/functions/ai-proxy/index.ts
// Proxy edge function with OpenAI primary and Gemini fallback.
// Contract is unchanged: POST { prompt } -> { text }.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

// ---------- Config (all from Supabase secrets) ----------
const AI_PROVIDER = (Deno.env.get("AI_PROVIDER") ?? "openai").toLowerCase()

const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY")
const OPENAI_MODEL = Deno.env.get("OPENAI_MODEL") ?? "gpt-6-luna"
const OPENAI_REASONING_EFFORT = Deno.env.get("OPENAI_REASONING_EFFORT") ?? "low"

const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY")
const GEMINI_MODEL = Deno.env.get("GEMINI_MODEL") ?? "gemini-2.5-flash"


// Current secret, plus the previous one while rotating
const APP_SECRETS = [
  Deno.env.get("APP_SECRET"),
  Deno.env.get("APP_SECRET_PREVIOUS"),
].filter((s): s is string => !!s)

// Global budget: keep total request time under ~34s so app never times out before fallback runs
const TOTAL_BUDGET_MS = 34_000

const CORS_HEADERS = { "Access-Control-Allow-Origin": "*" }
const JSON_HEADERS = { "Content-Type": "application/json", ...CORS_HEADERS }

// ---------- Helpers ----------
const delay = (ms: number) => new Promise((res) => setTimeout(res, ms))

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS })
}

/**
 * Parses Retry-After header which can be seconds (integer or float) or an HTTP-date.
 * Returns milliseconds to wait, or null if unparseable.
 */
function parseRetryAfter(headerVal: string | null): number | null {
  if (!headerVal) return null
  const trimmed = headerVal.trim()
  const sec = parseFloat(trimmed)
  if (!isNaN(sec) && sec >= 0) {
    return Math.round(sec * 1000)
  }
  const dateMs = Date.parse(trimmed)
  if (!isNaN(dateMs)) {
    const diff = dateMs - Date.now()
    return diff > 0 ? diff : 0
  }
  return null
}

type ProviderResult = { text?: string; blocked?: string }

// ---------- OpenAI (Responses API) ----------
async function callOpenAI(
  prompt: string,
  getRemainingMs: () => number,
  effort = "none"
): Promise<ProviderResult> {
  const maxAttempts = 2 // At most 2 attempts, but ONLY retry for server errors (5xx) or short 429 Retry-After, NEVER on timeout
  let lastError: unknown = null

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const remainingMs = getRemainingMs()
    // Reserve at least ~14s for Gemini fallback if OpenAI fails
    const timeForThisAttempt = Math.min(
      16_000,
      Math.max(3_000, remainingMs - 14_000)
    )

    if (remainingMs < 14_000 && attempt > 0) {
      console.warn(`[OpenAI] Insufficient time budget remaining (${remainingMs}ms). Skipping retry, falling back to Gemini.`)
      break
    }

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeForThisAttempt)

    try {
      console.log(`[OpenAI] Attempt ${attempt + 1} (timeout: ${timeForThisAttempt}ms, remaining budget: ${remainingMs}ms, effort: ${effort})`)

      const response = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: OPENAI_MODEL,
          input: prompt,
          reasoning: { effort },
        }),
        signal: controller.signal,
      })

      // Handle 429 Rate Limits / Quotas
      if (response.status === 429) {
        let errData: any = null
        try {
          errData = await response.json()
        } catch (_) {
          // Could not parse body
        }

        const errCode = (errData?.error?.code || errData?.error?.type || "").toLowerCase()
        const errMsg = (errData?.error?.message || "").toLowerCase()

        // 1. If "insufficient_quota", don't retry at all: go straight to Gemini fallback
        if (errCode === "insufficient_quota" || errMsg.includes("quota")) {
          console.warn("[OpenAI] 429 insufficient_quota detected: OpenAI account quota exhausted. Skipping retries, going straight to Gemini fallback.")
          throw new Error("OpenAI quota exhausted (insufficient_quota)")
        }

        // 2. For "rate_limit_exceeded" (or other 429s), retry at most once, respecting Retry-After header
        if (attempt === 0) {
          const retryAfterHeader = response.headers.get("retry-after") || response.headers.get("Retry-After")
          const retryAfterMs = parseRetryAfter(retryAfterHeader)
          const waitMs = retryAfterMs !== null ? retryAfterMs : 1000

          const availableBeforeGemini = getRemainingMs() - 14_000
          if (waitMs > 3_500 || waitMs > availableBeforeGemini) {
            console.warn(`[OpenAI] 429 rate_limit_exceeded: Retry-After (${waitMs}ms) exceeds safe budget window. Skipping retry, falling back to Gemini immediately.`)
            throw new Error(`OpenAI rate limit exceeded (Retry-After ${waitMs}ms too long)`)
          }

          console.warn(`[OpenAI] 429 rate_limit_exceeded (code: ${errCode || 'rate_limit'}). Waiting ${waitMs}ms (respecting Retry-After: ${retryAfterHeader ?? 'none'}) before single retry...`)
          await delay(waitMs)
          continue
        } else {
          console.warn("[OpenAI] 429 rate limit exceeded on retry attempt. Falling back to Gemini.")
          throw new Error("OpenAI rate limit exceeded after retry")
        }
      }

      // Handle 5xx Server Errors (retry at most once if time permits)
      if (response.status >= 500) {
        const errData = await response.json().catch(() => ({}))
        console.warn(`[OpenAI] Server error HTTP ${response.status}:`, JSON.stringify(errData?.error ?? errData))
        if (attempt === 0 && getRemainingMs() > 16_000) {
          const backoff = 1000
          console.warn(`[OpenAI] Retrying after server error in ${backoff}ms...`)
          await delay(backoff)
          continue
        }
        throw new Error(`OpenAI API returned HTTP ${response.status}`)
      }

      // Other 4xx client errors (e.g. 400, 401, 403) - do not retry
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}))
        console.error("[OpenAI API Error]", response.status, JSON.stringify(errData?.error ?? errData))
        throw new Error(`OpenAI API returned ${response.status}`)
      }

      const data = await response.json()

      if (data.status === "incomplete") {
        console.warn("[OpenAI] Incomplete response:", JSON.stringify(data.incomplete_details))
      }

      // Collect text parts from message items in output array
      let text = ""
      let refusal = ""
      for (const item of data.output ?? []) {
        if (item.type !== "message") continue
        for (const part of item.content ?? []) {
          if (part.type === "output_text") text += part.text ?? ""
          else if (part.type === "refusal") refusal += part.refusal ?? ""
        }
      }

      if (text) return { text }
      if (refusal) return { blocked: "REFUSAL" }
      return {}

    } catch (err: any) {
      lastError = err
      if (err.name === "AbortError") {
        console.warn(`[OpenAI] Attempt timed out after ${timeForThisAttempt}ms. Falling back to Gemini immediately.`)
        // Do NOT retry OpenAI after a timeout! Go straight to Gemini fallback.
        throw new Error(`OpenAI timed out after ${timeForThisAttempt}ms`)
      }
      // If error was intentional quota or rate limit fallback abort, stop immediately
      if (err.message?.includes("insufficient_quota") || err.message?.includes("too long")) {
        throw err
      }
      // If we've exhausted attempts, rethrow to trigger fallback
      if (attempt >= maxAttempts - 1) {
        throw err
      }
    } finally {
      clearTimeout(timer)
    }
  }

  throw lastError instanceof Error ? lastError : new Error(String(lastError))
}

// ---------- Gemini (fallback) ----------
async function callGemini(
  prompt: string,
  getRemainingMs: () => number
): Promise<ProviderResult> {
  const remainingMs = getRemainingMs()
  // Use remaining time budget, keeping a small 400ms margin
  const timeoutMs = Math.max(2_000, remainingMs - 400)
  console.log(`[Gemini] Starting request (timeout: ${timeoutMs}ms, remaining budget: ${remainingMs}ms)`)

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        safetySettings: [
          { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_ONLY_HIGH" },
          { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_ONLY_HIGH" },
          { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_ONLY_HIGH" },
          { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_ONLY_HIGH" },
        ],
      }),
      signal: controller.signal,
    })

    const data = await response.json()
    if (!response.ok) {
      console.error("[Gemini API Error]", response.status, JSON.stringify(data?.error ?? data))
      throw new Error(`Gemini API returned ${response.status}`)
    }

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text
    if (text) return { text }
    if (data.promptFeedback?.blockReason) return { blocked: data.promptFeedback.blockReason }
    return {}
  } finally {
    clearTimeout(timer)
  }
}

// ---------- Handler ----------
serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS })
  }

  const requestStartTime = Date.now()
  const getRemainingMs = () => Math.max(0, TOTAL_BUDGET_MS - (Date.now() - requestStartTime))

  try {
    if (APP_SECRETS.length === 0) {
      console.error("[Config] APP_SECRET is not set")
      return jsonResponse({ error: "Server misconfigured" }, 500)
    }

    const requestSecret = req.headers.get("X-App-Secret")
    if (!requestSecret || !APP_SECRETS.includes(requestSecret)) {
      console.error("[Auth] Invalid X-App-Secret")
      return jsonResponse({ error: "Unauthorized" }, 401)
    }

    const body = await req.json()
    const prompt = body?.prompt
    const effort = body?.effort
    if (typeof prompt !== "string" || !prompt.trim()) {
      return jsonResponse({ text: "Error", details: "Missing prompt" })
    }

    const reasoningEffort = (typeof effort === "string" && effort.trim()) ? effort.trim() : "none"

    // Prompts contain users' personal check-ins, so log length only, never content.
    console.log(`[Proxy] Prompt received (${prompt.length} chars, effort: ${reasoningEffort})`)

    const order = AI_PROVIDER === "gemini" ? ["gemini", "openai"] : ["openai", "gemini"]
    let lastError = "No AI provider configured"

    for (const provider of order) {
      if (provider === "openai" && !OPENAI_API_KEY) {
        console.warn("[Proxy] OPENAI_API_KEY not configured, skipping")
        continue
      }
      if (provider === "gemini" && !GEMINI_API_KEY) {
        console.warn("[Proxy] GEMINI_API_KEY not configured, skipping")
        continue
      }

      const remaining = getRemainingMs()
      if (remaining < 1_500) {
        console.warn(`[Proxy] Global timeout approaching (${remaining}ms remaining). Skipping ${provider}.`)
        break
      }

      try {
        const result =
          provider === "openai"
            ? await callOpenAI(prompt, getRemainingMs, reasoningEffort)
            : await callGemini(prompt, getRemainingMs)

        if (result.text) {
          const elapsed = Date.now() - requestStartTime
          console.log(`[Proxy] Success via ${provider} (${result.text.length} chars, total elapsed: ${elapsed}ms)`)
          return jsonResponse({ text: result.text })
        }

        // A refusal is an answer, not an outage: don't route it to another provider.
        if (result.blocked) {
          console.warn(`[Proxy] Blocked by ${provider}: ${result.blocked}`)
          return jsonResponse({ text: `[Blocked: ${result.blocked}]` })
        }

        lastError = `${provider} returned an empty response`
        console.warn(`[Proxy] ${lastError}, trying next provider`)
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err)
        console.error(`[Proxy] ${provider} failed: ${lastError}, falling back to next provider`)
      }
    }

    throw new Error(lastError)
  } catch (error) {
    const elapsed = Date.now() - requestStartTime
    const message = error instanceof Error ? error.message : String(error)
    console.error(`[Proxy Error] (elapsed: ${elapsed}ms)`, message)
    // Same shape and status as before, so the app's existing fallbacks keep working.
    return jsonResponse({ text: "Error", details: message })
  }
})
