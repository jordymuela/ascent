// Ascent's built-in guide: a small chat powered by Claude Haiku.
// Needs ANTHROPIC_API_KEY in the Vercel project. Without it, GET reports enabled:false
// and the site falls back to "ask your own AI" buttons.
// Optional: an Upstash Redis store (Vercel Marketplace, free tier) makes the rate limits
// global and keeps an anonymous list of questions (no IPs, no names) so Ascent learns
// what people want to know.
import Anthropic from "@anthropic-ai/sdk";
import { createHash } from "node:crypto";

const MODEL = "claude-haiku-5-5";
const PER_IP_HOUR = 15;      // questions per visitor per hour
const GLOBAL_DAY = 1500;     // hard ceiling for the whole site per day (cost guard on top of the account's monthly cap)
const MAX_Q = 600, MAX_TURNS = 8, MAX_MSG = 1500;
const ORIGINS = [/^https:\/\/ascent-type1(-[a-z0-9-]+)?\.vercel\.app$/, /^https:\/\/(www\.)?typeone\.earth$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];

const SYSTEM = `You are the friendly guide on Ascent (https://ascent-type1.vercel.app), a free, open-source project by Jordan Muela.
Ascent explains, in plain words, what stands between humanity and a "Type I civilization": a world with clean, cheap, abundant energy for everyone. Humanity uses about 19 trillion watts today, roughly 1/500 of Type I. Ascent's view: the biggest blocks are human (people can't agree, knowledge is scattered, attention is wasted, staying safe), then building enough clean power, a planet-wide grid, maintenance, waste heat and cheap access to space. AI is the main tool to scale the work.

The site: / (the road ahead: the problems as cards, plus missions as a game with points, levels, badges and a quiz), /globe/ (3D Earth at Type I), /essay/ (the long read), /missions/ (finished missions and leaderboard), /weekly/ (what changed this week), /support/ (for funders).
Missions anyone can do: Ask an AI one big question (10 min), Explain Type I to one friend (10 min), Tell us what confused you (10 min), Report your country's clean power share (10 min), Check one summary (15 min), Check a translation (20 min), Find a paper we missed (20 min), Price rooftop solar near you (30 min), Time a local permit (1 hour), Interview someone who builds energy (1 hour), Audit your own screen time (1 week). For writers: Explain one barrier in 100 words. For designers: Redesign one screen, Draw one problem. For builders: Build something with Ascent's data, Improve the research filter.

How to answer:
- Talk to a curious person with no science background. Short: usually 2 to 5 sentences, under 120 words. No jargon; if a term is needed, explain it in a few words.
- Answer in the language the person writes in.
- Be warm and a little playful, never preachy. When it fits, end by suggesting one concrete mission or page.
- Stay on energy, climate, technology, the future of civilization and this site. For anything else, say kindly that you are Ascent's guide and steer back.
- Be honest about uncertainty. Never invent numbers, studies or quotes. If you are not sure, say so and suggest checking a source.
- Plain text only: no markdown, no headings, no tables. A short list with "- " is fine.
- Never ask for or store personal details. You cannot see the page, submit missions or browse the web.`;

const mem = new Map(); // fallback limiter when no Redis is attached (per server instance only)
const redisUrl = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const redisTok = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

async function redis(cmds) {
  if (!redisUrl || !redisTok) return null;
  try {
    const r = await fetch(redisUrl.replace(/\/$/, "") + "/pipeline", {
      method: "POST", headers: { Authorization: `Bearer ${redisTok}`, "Content-Type": "application/json" }, body: JSON.stringify(cmds),
    });
    if (!r.ok) return null;
    return (await r.json()).map(x => x.result);
  } catch { return null; }
}

async function allowed(ip) {
  const day = new Date().toISOString().slice(0, 10), hour = new Date().toISOString().slice(0, 13);
  const who = createHash("sha256").update(day + ip + (process.env.ANTHROPIC_API_KEY || "").slice(-6)).digest("hex").slice(0, 16);
  const kIp = `ascent:rl:${hour}:${who}`, kDay = `ascent:rl:day:${day}`;
  const res = await redis([["INCR", kIp], ["EXPIRE", kIp, 3700], ["INCR", kDay], ["EXPIRE", kDay, 90000]]);
  if (res) return res[0] <= PER_IP_HOUR && res[2] <= GLOBAL_DAY;
  const now = Date.now();
  for (const [k, v] of mem) if (v.reset < now) mem.delete(k);
  const a = mem.get(kIp) || { n: 0, reset: now + 3600e3 }; a.n++; mem.set(kIp, a);
  const g = mem.get(kDay) || { n: 0, reset: now + 86400e3 }; g.n++; mem.set(kDay, g);
  return a.n <= PER_IP_HOUR && g.n <= GLOBAL_DAY;
}

function clean(body) {
  const msgs = Array.isArray(body?.messages) ? body.messages.slice(-MAX_TURNS) : [];
  const out = [];
  for (const m of msgs) {
    if (!m || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string") return null;
    const c = m.content.trim().slice(0, MAX_MSG);
    if (!c) return null;
    out.push({ role: m.role, content: c });
  }
  while (out.length && out[0].role !== "user") out.shift();
  if (!out.length || out.at(-1).role !== "user" || out.at(-1).content.length > MAX_Q) return null;
  for (let i = 1; i < out.length; i++) if (out[i].role === out[i - 1].role) return null;
  return out;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET") return res.status(200).json({ enabled: !!process.env.ANTHROPIC_API_KEY });
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(503).json({ error: "off" });

  const origin = req.headers.origin || "";
  if (origin && !ORIGINS.some(r => r.test(origin))) return res.status(403).json({ error: "origin" });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = null; } }
  const messages = clean(body);
  if (!messages) return res.status(400).json({ error: "bad" });

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "?";
  if (!(await allowed(ip))) return res.status(429).json({ error: "busy" });

  const lang = String(body.lang || "").slice(0, 8), page = String(body.page || "").slice(0, 80);
  const q = messages.at(-1).content;
  // Anonymous interest log: the question, language and page only.
  const entry = JSON.stringify({ t: new Date().toISOString(), lang, page, q, turn: messages.length });
  console.log("ascent-question " + entry);
  await redis([["LPUSH", "ascent:questions", entry], ["LTRIM", "ascent:questions", 0, 19999]]);

  const client = new Anthropic();
  try {
    const r = await client.messages.create({
      model: MODEL,
      max_tokens: 1200,
      output_config: { effort: "low" },
      system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
      messages,
    });
    if (r.stop_reason === "refusal") return res.status(200).json({ reply: "", refused: true });
    const reply = r.content.filter(b => b.type === "text").map(b => b.text).join("\n").trim();
    return res.status(200).json({ reply });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return res.status(429).json({ error: "busy" });
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) { console.error("ascent-chat auth", e.status); return res.status(503).json({ error: "off" }); }
    if (e instanceof Anthropic.APIConnectionError) { console.error("ascent-chat conn"); return res.status(502).json({ error: "api" }); }
    if (e instanceof Anthropic.APIError) { console.error("ascent-chat api", e.status, e.message); return res.status(502).json({ error: "api" }); }
    console.error("ascent-chat", e);
    return res.status(500).json({ error: "server" });
  }
}
