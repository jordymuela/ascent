// Builds data/completed.json from mission issues. Runs in GitHub Actions.
// An issue counts when it has the "mission" label, is not labeled spam/invalid,
// and was not closed as "not planned".
import { writeFileSync, readFileSync } from "node:fs";

const repo = process.env.GITHUB_REPOSITORY || "jordymuela/ascent";
const token = process.env.GITHUB_TOKEN;
const headers = { Accept: "application/vnd.github+json", "User-Agent": "ascent-build" };
if (token) headers.Authorization = `Bearer ${token}`;

const graph = JSON.parse(readFileSync("data/graph.json", "utf8"));
const missionIds = new Set(graph.missions.map((m) => m.id));
const BAD = new Set(["spam", "invalid"]);

function section(body, heading) {
  const re = new RegExp(`###\\s*${heading}\\s*\\n+([\\s\\S]*?)(?=\\n###\\s|$)`, "i");
  const m = (body || "").match(re);
  const v = m ? m[1].trim() : "";
  return v === "_No response_" ? "" : v;
}

const items = [];
for (let page = 1; page < 50; page++) {
  const r = await fetch(`https://api.github.com/repos/${repo}/issues?labels=mission&state=all&per_page=100&page=${page}`, { headers });
  if (!r.ok) throw new Error(`GitHub API ${r.status}: ${await r.text()}`);
  const batch = await r.json();
  for (const i of batch) {
    if (i.pull_request) continue;
    const labels = i.labels.map((l) => (typeof l === "string" ? l : l.name).toLowerCase());
    if (labels.some((l) => BAD.has(l))) continue;
    if (i.state === "closed" && i.state_reason === "not_planned") continue;
    const raw = section(i.body, "Mission") || i.title;
    const id = (raw.match(/\bm\d+\b/i) || i.title.match(/\bm\d+\b/i) || [""])[0].toLowerCase();
    if (!missionIds.has(id)) continue;
    let summary = section(i.body, "Your result").replace(/\s+\n/g, "\n");
    if (summary.length > 600) summary = summary.slice(0, 597) + "…";
    items.push({
      number: i.number,
      mission: id,
      login: i.user.login,
      avatar: i.user.avatar_url,
      url: i.html_url,
      created_at: i.created_at,
      verified: labels.includes("verified"),
      summary,
    });
  }
  if (batch.length < 100) break;
}
items.sort((a, b) => b.created_at.localeCompare(a.created_at));
const out = { updated: new Date().toISOString(), items };
let prev = null;
try { prev = JSON.parse(readFileSync("data/completed.json", "utf8")); } catch {}
if (prev && JSON.stringify(prev.items) === JSON.stringify(items)) {
  console.log(`No change (${items.length} results).`);
} else {
  writeFileSync("data/completed.json", JSON.stringify(out, null, 1) + "\n");
  console.log(`Wrote ${items.length} results.`);
}
