// Provider-agnostic JSON generation for the Friday writer.
// Order: the local Claude CLI first (uses the Claude subscription, only when
// SOCIAL_USE_CLAUDE=1, which the Friday scheduled task sets), then the free tiers:
// Groq, then every GEMINI_API_KEY[_N] (same fallback as supabase/functions/_shared/llm.ts).
// SOCIAL_CLAUDE_MODEL picks the Claude model (alias like sonnet/opus/haiku or a full id).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';

export function discoverProviders(env = process.env) {
  const providers = [];
  if (env.GROQ_API_KEY) {
    providers.push({ name: 'groq', key: env.GROQ_API_KEY, url: 'https://api.groq.com/openai/v1/chat/completions', model: 'openai/gpt-oss-120b' });
  }
  const geminiKeys = Object.keys(env)
    .filter((k) => /^GEMINI_API_KEY(_\d+)?$/.test(k) && env[k])
    .sort((a, b) => (a === 'GEMINI_API_KEY' ? 0 : parseInt(a.split('_').pop(), 10)) - (b === 'GEMINI_API_KEY' ? 0 : parseInt(b.split('_').pop(), 10)));
  for (const k of geminiKeys) providers.push({ name: k.toLowerCase(), key: env[k], url: GEMINI_URL, model: 'gemini-3.6-flash' });
  return providers;
}

// Finds the claude binary: CLAUDE_BIN, else the Claude desktop app's bundled CLI, else PATH.
function findClaudeBin(env = process.env) {
  if (env.CLAUDE_BIN) return env.CLAUDE_BIN;
  const root = path.join(os.homedir(), 'Library/Application Support/Claude/claude-code');
  try {
    const versions = fs.readdirSync(root).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).reverse();
    for (const v of versions) {
      for (const h of fs.readdirSync(path.join(root, v))) {
        const bin = path.join(root, v, h, 'claude.app/Contents/MacOS/claude');
        if (fs.existsSync(bin)) return bin;
      }
    }
  } catch { /* no desktop app: fall back to PATH */ }
  return 'claude';
}

// Providers for generateJson: Claude CLI (opt-in) followed by the HTTP providers.
export function defaultProviders(env = process.env) {
  const providers = discoverProviders(env);
  if (env.SOCIAL_USE_CLAUDE === '1') {
    providers.unshift({ name: 'claude', cli: true, bin: findClaudeBin(env), model: env.SOCIAL_CLAUDE_MODEL || 'sonnet' });
  }
  return providers;
}

// One-shot, tool-less, session-less `claude -p` call. Runs from a temp dir so the
// project's CLAUDE.md/AGENTS.md are not loaded into the writing context.
function callClaudeCli(p, system, user) {
  return new Promise((resolve, reject) => {
    const args = ['-p', '--model', p.model, '--tools', '', '--no-session-persistence', '--output-format', 'json', '--system-prompt', system];
    const child = spawn(p.bin, args, { cwd: os.tmpdir(), stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '', err = '';
    const timer = setTimeout(() => { child.kill(); reject(new Error('claude CLI timed out after 240s')); }, 240000);
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (err += d));
    child.on('error', (e) => { clearTimeout(timer); reject(e); });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code !== 0) {
        let msg = (err || out).slice(0, 300);
        try { msg = JSON.parse(out).result || msg; } catch { /* keep raw */ }
        return reject(new Error(`claude CLI exit ${code}: ${msg}`));
      }
      try {
        const body = JSON.parse(out);
        if (body.is_error) throw new Error(String(body.result).slice(0, 300));
        resolve({ text: body.result, usage: body.usage });
      } catch (e) { reject(new Error(`claude CLI bad output: ${e.message}`)); }
    });
    child.stdin.end(`${user}\n\nReply with a single JSON object only, no markdown fences.`);
  });
}

function parseJson(text) {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  return JSON.parse(cleaned);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Returns parsed JSON. `validate` throws on bad output, which triggers a retry
// on the next provider rather than saving a broken post.
// `log(row)` receives one llm_call_logs-shaped row per request (ok or error) so the
// writer's usage shows up next to the edge functions' in AdminAlerts; it must not throw.
// A provider that answers 429 with a quota message is skipped for the rest of the run.
export async function generateJson({ system, user, validate = (x) => x, providers = defaultProviders(), functionName = 'social:writer', log = () => {} }) {
  if (!providers.length) throw new Error('No LLM provider configured (set GROQ_API_KEY and/or GEMINI_API_KEY).');
  const errors = [];
  let attempt = 0;
  for (let round = 0; round < 2; round++) {
    const live = providers.filter((p) => !exhausted.has(p.name));
    for (const p of live.length ? live : providers) {
      attempt++;
      const startedAt = Date.now();
      const row = { function_name: functionName, model: `${p.name}/${p.model}`, attempt, status: 'error' };
      try {
        if (p.cli) {
          const { text, usage } = await callClaudeCli(p, system, user);
          row.latency_ms = Date.now() - startedAt;
          row.prompt_tokens = usage?.input_tokens ?? null;
          row.completion_tokens = usage?.output_tokens ?? null;
          const out = validate(parseJson(text));
          log({ ...row, status: 'ok' });
          return out;
        }
        const res = await fetch(p.url, {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: `Bearer ${p.key}` },
          body: JSON.stringify({
            model: p.model,
            temperature: 0.8,
            response_format: { type: 'json_object' },
            messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
          }),
        });
        row.latency_ms = Date.now() - startedAt;
        row.rate_limit_remaining_tokens = num(res.headers.get('x-ratelimit-remaining-tokens'));
        row.rate_limit_remaining_requests = num(res.headers.get('x-ratelimit-remaining-requests'));
        if (!res.ok) {
          const text = (await res.text()).slice(0, 200);
          if (res.status === 429 && /quota|per day|daily/i.test(text)) exhausted.add(p.name);
          throw new Error(`${res.status} ${text}`);
        }
        const body = await res.json();
        row.prompt_tokens = body.usage?.prompt_tokens ?? null;
        row.completion_tokens = body.usage?.completion_tokens ?? null;
        const out = validate(parseJson(body.choices[0].message.content));
        log({ ...row, status: 'ok' });
        return out;
      } catch (err) {
        row.latency_ms ??= Date.now() - startedAt;
        log({ ...row, error_message: String(err.message).slice(0, 2000) });
        errors.push(`${p.name}: ${err.message}`);
      }
    }
    await sleep(15000); // per-minute rate limits reset; then one more pass
  }
  throw new Error(`All providers failed:\n${errors.join('\n')}`);
}

const exhausted = new Set();

function num(v) {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : null;
}
